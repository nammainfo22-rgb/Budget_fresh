import { getCurrentCustomer } from '@/lib/auth/helpers';
import { createClient } from '@/lib/supabase/server';
import { formatLKR } from '@/lib/constants';

const STATUS_LABELS: Record<string, string> = {
  received: 'Order Received', confirmed: 'Order Confirmed', preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery', delivered: 'Delivered', cancelled: 'Cancelled',
};

export default async function OrdersPage() {
  const customer = await getCurrentCustomer();
  if (!customer) return <p>Please <a className="font-semibold text-fresh-700" href="/auth/login">log in</a>.</p>;
  const supabase = createClient();
  const { data: orders } = await supabase.from('orders').select('*, order_items(*)').eq('customer_id', customer.id).order('created_at', { ascending: false });
  return (
    <div>
      <h1 className="text-3xl font-bold">My Orders</h1>
      {(orders ?? []).length === 0 && <p className="mt-4">No orders yet. <a className="font-semibold text-fresh-700" href="/shop">Start shopping →</a></p>}
      <ul className="mt-6 space-y-4">{(orders ?? []).map((o: any) => (
        <li key={o.id} className="rounded-xl border p-4">
          <div className="flex justify-between"><strong>{o.order_number}</strong><span className="rounded-full bg-fresh-50 px-3 py-1 text-sm font-semibold text-fresh-700">{STATUS_LABELS[o.status]}</span></div>
          <p className="mt-1 text-sm text-gray-500">{new Date(o.created_at).toLocaleString('en-LK')} · {o.payment_method.toUpperCase()} · {o.payment_status}</p>
          <ul className="mt-2 text-sm">{(o.order_items ?? []).map((i: any) => <li key={i.id}>{i.product_name_en} × {i.quantity} — {formatLKR(i.line_total)}</li>)}</ul>
          <div className="mt-2 border-t pt-2 text-sm">
            <p className="flex justify-between"><span>Subtotal</span><span>{formatLKR(o.subtotal)}</span></p>
            <p className="flex justify-between"><span>Delivery charge</span><span>{formatLKR(o.delivery_fee)}</span></p>
            {Number(o.discount) > 0 && <p className="flex justify-between"><span>Discount</span><span>− {formatLKR(o.discount)}</span></p>}
            <p className="mt-1 flex justify-between font-bold"><span>Total</span><span>{formatLKR(o.total)}</span></p>
          </div>
          <p className="mt-3 text-sm"><a className="font-semibold text-fresh-700" href={`/account/orders/${o.id}`}>View / Print Bill →</a></p>
        </li>
      ))}</ul>
    </div>
  );
}
