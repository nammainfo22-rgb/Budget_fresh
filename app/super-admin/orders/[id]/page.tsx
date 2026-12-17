import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import Bill from '@/components/Bill';

// Super-admin bill page: /super-admin/orders/<order id> — one order, one bill.
// The owner opens this from Orders and prints it on any printer.
export default async function AdminBillPage({ params }: { params: { id: string } }) {
  try { await requireSuperAdmin(); }
  catch (e: any) { return <p className="text-red-700">Access denied: {e.message}</p>; }
  const db = createServiceClient();
  const { data: order } = await db.from('orders')
    .select('*, order_items(*), customers(*), addresses(*)')
    .eq('id', params.id).single();
  if (!order) return <p>Order not found.</p>;
  return (
    <div>
      <p className="mb-4 print:hidden"><a className="font-semibold text-fresh-700" href="/super-admin/orders">← Back to Orders</a></p>
      <Bill order={order} customer={order.customers} address={order.addresses} />
    </div>
  );
}
