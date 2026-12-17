import { NextResponse } from 'next/server';
import { getCurrentCustomer } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { checkoutSchema } from '@/lib/validation';
import { priceOrder } from '@/lib/pricing';
import { getRoadDistanceKm, geocodeAddress } from '@/lib/delivery';
import { buildCheckoutPayload, payhereEnabled } from '@/lib/payhere';

/**
 * POST /api/orders — create an order. SECURITY-CRITICAL:
 *  - Totals are recalculated server-side from DB prices (priceOrder).
 *  - Delivery IS charged (corrected 2026-12-08, superseding free delivery):
 *    the road distance from the store to the delivery address is looked up
 *    server-side (Google Maps, haversine fallback flagged estimated) and
 *    the fee = 60 + (ceil(km)−1)×35 is added to the bill total. The fee is
 *    shown on the bill/invoice (My Orders), but delivery rates are NOT
 *    shown in the frontend shop/cart/checkout summary.
 *  - Stock is decremented transactionally via decrement_stock_for_order.
 *  - Any delivery_fee / total sent by the browser is ignored (not even read).
 */
export async function POST(request: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: 'Login required' }, { status: 401 });

  const form = await request.formData();
  const parsed = checkoutSchema.safeParse({
    address_id: form.get('address_id'), payment_method: form.get('payment_method'), coupon_code: form.get('coupon_code') || undefined,
  });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const { address_id, payment_method, coupon_code } = parsed.data;
  if (payment_method === 'payhere' && !payhereEnabled()) {
    return NextResponse.json({ error: 'Online payment is not configured yet — please choose Cash on Delivery.' }, { status: 400 });
  }

  const db = createServiceClient();
  const { data: address } = await db.from('addresses').select('*').eq('id', address_id).eq('customer_id', customer.id).single();
  if (!address) return NextResponse.json({ error: 'Address not found' }, { status: 400 });
  const { data: cart } = await db.from('carts').select('id').eq('customer_id', customer.id).single();
  if (!cart) return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
  const { data: cartItems } = await db.from('cart_items').select('*, products(*)').eq('cart_id', cart.id);
  if (!cartItems?.length) return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });

  const { data: settingsRow } = await db.from('delivery_settings').select('*').eq('id', 1).single();
  let coupon = null;
  if (coupon_code) {
    const { data } = await db.from('coupons').select('*').eq('code', coupon_code).eq('is_active', true).single();
    coupon = data;
  }
  // Delivery IS charged (corrected 2026-12-08): look up the road distance
  // server-side and price the fee from it. Never trust a browser-sent fee.
  const settings = (settingsRow ?? { min_order_amount: 500 }) as any;
  let destLat = address.latitude as number | null;
  let destLng = address.longitude as number | null;
  if (destLat == null || destLng == null) {
    try {
      const g = await geocodeAddress(`${address.address_line1}, ${address.city}, ${address.district}, Sri Lanka`);
      destLat = g.latitude; destLng = g.longitude;
    } catch {
      return NextResponse.json({ error: 'Delivery address could not be mapped — please check the address and try again.' }, { status: 422 });
    }
  }
  let distanceKm: number;
  try {
    const route = await getRoadDistanceKm(
      Number(settings.store_latitude ?? 6.9271), Number(settings.store_longitude ?? 79.8612),
      destLat as number, destLng as number,
    );
    distanceKm = route.distanceKm;
  } catch {
    return NextResponse.json({ error: 'Delivery distance could not be calculated — please try again.' }, { status: 422 });
  }
  const totals = priceOrder(
    cartItems.map((i: any) => ({ product: i.products, quantity: i.quantity })),
    distanceKm, settings, coupon,
  );

  // Bill number: auto-generated, sequential per day, e.g. BF-20261217-0001,
  // BF-20261217-0002 … The number is unique in the DB; on the rare chance
  // two orders land at the same moment, retry with the next number.
  const day = new Date().toISOString().slice(0, 10).replaceAll('-', '');
  let order: any = null;
  let lastError: any = null;
  for (let attempt = 0; attempt < 5 && !order; attempt++) {
    const { count } = await db.from('orders').select('*', { count: 'exact', head: true })
      .gte('created_at', `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}T00:00:00.000Z`)
      .lt('created_at', `${day.slice(0, 4)}-${day.slice(4, 6)}-${day.slice(6, 8)}T23:59:59.999Z`);
    const seq = (count ?? 0) + 1 + attempt;
    const orderNumber = `BF-${day}-${String(seq).padStart(4, '0')}`;
    const res = await db.from('orders').insert({
      order_number: orderNumber, customer_id: customer.id, address_id,
      status: 'received', subtotal: totals.subtotal, delivery_fee: totals.deliveryFee,
      discount: totals.discount, total: totals.total, delivery_distance_km: totals.distanceKm,
      delivery_billable_km: totals.billableKm, payment_method, payment_status: 'pending',
      coupon_id: coupon?.id ?? null,
    }).select().single();
    if (!res.error && res.data) { order = res.data; }
    else { lastError = res.error; }
  }
  if (!order) return NextResponse.json({ error: 'Could not create order' }, { status: 500 });
  const orderNumber = order.order_number;

  // Lock prices + decrement stock transactionally (one RPC per line; each locks its product row).
  for (const line of totals.lines) {
    await db.rpc('decrement_stock_for_order', { p_product_id: line.product_id, p_quantity: line.quantity });
    await db.from('order_items').insert({
      order_id: order.id, product_id: line.product_id, product_name_en: line.product_name_en,
      unit_price: line.unit_price, quantity: line.quantity, line_total: line.line_total,
    });
  }
  await db.from('carts').delete().eq('id', cart.id); // cart cleared only after the order exists

  if (payment_method === 'payhere') {
    const [firstName, ...rest] = customer.full_name.split(' ');
    const payload = buildCheckoutPayload({
      orderId: order.id, orderNumber, amount: totals.total,
      firstName, lastName: rest.join(' ') || '-', email: customer.email, phone: customer.phone,
      address: address.address_line1, city: address.city,
    });
    return NextResponse.json({ order_number: orderNumber, total: totals.total, payhere: payload });
  }
  return NextResponse.json({ order_number: orderNumber, total: totals.total, status: 'received' }, { status: 201 });
}
