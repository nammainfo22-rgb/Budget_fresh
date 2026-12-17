import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { formatLKR } from '@/lib/constants';

// Order management: status changes + delivery assignment post to
// POST /api/super-admin/orders/[id] (role-checked, audit-logged).
export default async function AdminOrdersPage() {
  try { await requireSuperAdmin(); }
  catch (e: any) { return <p className="text-red-700">Access denied: {e.message}</p>; }
  const db = createServiceClient();
  const { data: orders } = await db.from('orders').select('*, customers(full_name, phone), order_items(*)').order('created_at', { ascending: false }).limit(100);
  return (
    <div>
      <h1 className="text-3xl font-bold">Orders</h1>
      <ul className="mt-6 space-y-4">{(orders ?? []).map((o: any) => (
        <li key={o.id} className="rounded-xl border p-4">
          <div className="flex justify-between"><strong>{o.order_number}</strong><span className="font-semibold capitalize">{o.status.replaceAll('_', ' ')}</span></div>
          <p className="text-sm text-gray-500">{o.customers?.full_name} · {o.customers?.phone} · {new Date(o.created_at).toLocaleString('en-LK')}</p>
          <p className="mt-1 text-sm">Total {formatLKR(o.total)} · {o.payment_method.toUpperCase()} / {o.payment_status} · Delivery {formatLKR(o.delivery_fee)}{o.delivery_billable_km ? ` (${o.delivery_billable_km} km)` : ''}</p>
          <p className="mt-2 text-sm"><a className="font-semibold text-fresh-700" href={`/super-admin/orders/${o.id}`}>View / Print Bill →</a></p>
          <form method="post" action={`/api/super-admin/orders/${o.id}`} className="mt-3 flex gap-2">
            <select name="status" defaultValue={o.status} className="rounded-lg border px-2 py-1 text-sm">
              {['received', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <button className="rounded-lg bg-fresh-600 px-3 py-1 text-sm font-semibold text-white">Update status</button>
          </form>
        </li>
      ))}</ul>
    </div>
  );
}
