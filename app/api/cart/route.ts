import { NextResponse } from 'next/server';
import { getCurrentCustomer } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { cartItemSchema } from '@/lib/validation';

/** POST /api/cart — add/update a cart line. Prices are never stored in the cart; they are read live at checkout. */
export async function POST(request: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const body = await request.json();
  const parsed = cartItemSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const db = createServiceClient();
  const { data: product } = await db.from('products').select('*').eq('id', parsed.data.product_id).eq('is_active', true).single();
  if (!product) return NextResponse.json({ error: 'Product unavailable' }, { status: 404 });
  if (product.stock_quantity < parsed.data.quantity) return NextResponse.json({ error: 'Not enough stock' }, { status: 409 });
  let { data: cart } = await db.from('carts').select('id').eq('customer_id', customer.id).single();
  if (!cart) ({ data: cart } = await db.from('carts').insert({ customer_id: customer.id }).select().single());
  const { error } = await db.from('cart_items').upsert(
    { cart_id: cart!.id, product_id: product.id, quantity: parsed.data.quantity },
    { onConflict: 'cart_id,product_id' },
  );
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}

/** DELETE /api/cart?product_id=… — remove a line. */
export async function DELETE(request: Request) {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: 'Login required' }, { status: 401 });
  const productId = new URL(request.url).searchParams.get('product_id');
  const db = createServiceClient();
  const { data: cart } = await db.from('carts').select('id').eq('customer_id', customer.id).single();
  if (cart && productId) await db.from('cart_items').delete().eq('cart_id', cart.id).eq('product_id', productId);
  return NextResponse.json({ ok: true });
}
