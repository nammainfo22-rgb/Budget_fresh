import { getCurrentCustomer } from '@/lib/auth/helpers';
import { createClient } from '@/lib/supabase/server';
import { formatLKR } from '@/lib/constants';
import { priceOrder } from '@/lib/pricing';
import { getRoadDistanceKm } from '@/lib/delivery';

// Checkout page: address + payment-method selection only.
// Totals are NEVER computed in the browser — POST /api/orders recalculates
// subtotal and total server-side. Delivery IS charged (corrected 2026-12-08):
// the fee is added to the bill total, but delivery rates are NOT shown in
// this frontend summary — only the subtotal and the final total are shown
// here (no delivery line, no per-km prices). The full bill breakdown,
// including the delivery-charge line, is on the bill in My Orders.
export default async function CheckoutPage() {
  const customer = await getCurrentCustomer();
  if (!customer) return <p>Please <a className="font-semibold text-fresh-700" href="/auth/login">log in</a> first — registration is compulsory before checkout.</p>;
  const supabase = createClient();
  const { data: addresses } = await supabase.from('addresses').select('*').eq('customer_id', customer.id).order('is_default', { ascending: false });
  const { data: cart } = await supabase.from('carts').select('id').eq('customer_id', customer.id).single();
  const { data: cartItems } = cart
    ? await supabase.from('cart_items').select('*, products(*)').eq('cart_id', cart.id)
    : { data: [] as any[] };
  const { data: settingsRow } = await supabase.from('delivery_settings').select('*').eq('id', 1).single();

  // Final total for the default address, computed server-side. No delivery
  // line or rate is shown — only subtotal and total.
  let totals: { subtotal: number; total: number } | null = null;
  const defaultAddress = (addresses ?? []).find((a: any) => a.is_default) ?? (addresses ?? [])[0];
  try {
    if ((cartItems ?? []).length > 0 && defaultAddress?.latitude != null && defaultAddress?.longitude != null) {
      const route = await getRoadDistanceKm(
        Number(settingsRow?.store_latitude ?? 6.9271), Number(settingsRow?.store_longitude ?? 79.8612),
        defaultAddress.latitude, defaultAddress.longitude,
      );
      totals = priceOrder(
        (cartItems ?? []).map((i: any) => ({ product: i.products, quantity: i.quantity })),
        route.distanceKm, settingsRow ?? { min_order_amount: 500 }, null,
      );
    } else if ((cartItems ?? []).length > 0) {
      const subtotal = (cartItems ?? []).reduce((s: number, i: any) => s + i.products.selling_price * i.quantity, 0);
      totals = { subtotal, total: subtotal }; // distance not yet known; final total is fixed on the bill
    }
  } catch {
    totals = null; // distance lookup failed — POST /api/orders will price it and report the error
  }

  return (
    <div>
      <h1 className="text-3xl font-bold">Checkout</h1>
      <form method="post" action="/api/orders" className="mt-6 max-w-xl space-y-4">
        <fieldset>
          <legend className="font-semibold">Delivery address</legend>
          {(addresses ?? []).map((a: any) => (
            <label key={a.id} className="mt-2 flex gap-2 rounded-lg border p-3">
              <input type="radio" name="address_id" value={a.id} defaultChecked={a.is_default} required />
              <span>{a.label}: {a.address_line1}, {a.city}, {a.district}</span>
            </label>
          ))}
          {(addresses ?? []).length === 0 && <p className="text-sm text-gray-500">No saved address yet — add one in <a className="text-fresh-700" href="/account">your account</a> first.</p>}
        </fieldset>
        <fieldset>
          <legend className="font-semibold">Payment method</legend>
          <label className="mt-2 flex gap-2 rounded-lg border p-3"><input type="radio" name="payment_method" value="cod" defaultChecked /> Cash on Delivery</label>
          <label className="mt-2 flex gap-2 rounded-lg border p-3"><input type="radio" name="payment_method" value="payhere" /> PayHere — online card payment</label>
          <label className="mt-2 flex gap-2 rounded-lg border p-3"><input type="radio" name="payment_method" value="bank_transfer" /> Bank Transfer</label>
        </fieldset>
        <label className="block">Discount coupon (optional)<input name="coupon_code" className="mt-1 w-full rounded-lg border px-3 py-2" placeholder="e.g. FRESH10" /></label>
        {totals && (
          <div className="rounded-xl border p-4">
            <p className="flex justify-between"><span>Subtotal</span><span>{formatLKR(totals.subtotal)}</span></p>
            <p className="mt-1 flex justify-between text-xl font-bold"><span>Total to pay</span><span>{formatLKR(totals.total)}</span></p>
            <p className="mt-1 text-sm text-gray-500">Before any coupon discount. The delivery charge is included in the total and shown on your bill in My Orders.</p>
          </div>
        )}
        <p className="text-sm text-gray-600">Minimum order Rs 500.</p>
        <button className="rounded-lg bg-fresh-600 px-5 py-3 font-semibold text-white">Confirm Order</button>
      </form>
      <p className="mt-4 text-sm">After confirming: COD orders go straight to preparation; PayHere orders redirect to PayHere&apos;s secure checkout and return here. Your order number, status and tracking appear in <a className="text-fresh-700" href="/account/orders">My Orders</a>.</p>
    </div>
  );
}
