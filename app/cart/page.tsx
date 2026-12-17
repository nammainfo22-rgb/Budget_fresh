import { createClient } from '@/lib/supabase/server';
import { getCurrentCustomer } from '@/lib/auth/helpers';
import { formatLKR } from '@/lib/constants';

// Cart is read server-side from carts/cart_items joined to live product prices.
// Quantity changes go through POST/PATCH/DELETE /api/cart (see app/api/cart/route.ts).
export default async function CartPage() {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return <p>Please <a className="font-semibold text-fresh-700" href="/auth/login">log in</a> to view your cart. Registration is required before checkout.</p>;
  }
  const supabase = createClient();
  const { data: cart } = await supabase.from('carts').select('id').eq('customer_id', customer.id).single();
  const { data: items } = cart
    ? await supabase.from('cart_items').select('*, products(*)').eq('cart_id', cart.id)
    : { data: [] as any[] };
  const subtotal = (items ?? []).reduce((s: number, i: any) => s + i.products.selling_price * i.quantity, 0);

  return (
    <div>
      <h1 className="text-3xl font-bold">Your Cart</h1>
      {(items ?? []).length === 0 ? (
        <p className="mt-4">Your cart is empty. <a className="font-semibold text-fresh-700" href="/shop">Browse products →</a></p>
      ) : (
        <>
          <ul className="mt-6 space-y-3">
            {(items ?? []).map((i: any) => (
              <li key={i.id} className="flex items-center justify-between rounded-xl border p-4">
                <div><p className="font-semibold">{i.products.name_en}</p><p className="text-sm text-gray-500">{i.products.unit} · {formatLKR(i.products.selling_price)} each</p></div>
                <p className="font-bold">{formatLKR(i.products.selling_price * i.quantity)} <span className="text-sm font-normal text-gray-500">× {i.quantity}</span></p>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xl font-bold">Subtotal: {formatLKR(subtotal)}</p>
          <p className="text-sm text-gray-500">Proceed to checkout to see your final total. The delivery charge is added on your bill.</p>
          <a href="/checkout" className="mt-4 inline-block rounded-lg bg-fresh-600 px-5 py-3 font-semibold text-white">Proceed to Checkout</a>
        </>
      )}
    </div>
  );
}
