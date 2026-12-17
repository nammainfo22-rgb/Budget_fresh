import { getCurrentCustomer } from '@/lib/auth/helpers';
import { createClient } from '@/lib/supabase/server';
import Bill from '@/components/Bill';

// Customer bill page: /account/orders/<order id> — one order, one bill.
// Shows the auto-generated Bill No. and the customer's own details.
export default async function CustomerBillPage({ params }: { params: { id: string } }) {
  const customer = await getCurrentCustomer();
  if (!customer) return <p>Please <a className="font-semibold text-fresh-700" href="/auth/login">log in</a>.</p>;
  const supabase = createClient();
  const { data: order } = await supabase.from('orders')
    .select('*, order_items(*), addresses(*)')
    .eq('id', params.id).eq('customer_id', customer.id).single();
  if (!order) return <p>Order not found.</p>;
  return (
    <div>
      <p className="mb-4 print:hidden"><a className="font-semibold text-fresh-700" href="/account/orders">← Back to My Orders</a></p>
      <Bill order={order} customer={customer} address={order.addresses} />
    </div>
  );
}
