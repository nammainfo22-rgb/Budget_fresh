import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { formatLKR } from '@/lib/constants';

// Sales & expense reports, computed server-side. Export: GET /api/super-admin/reports/export?format=csv
export default async function AdminReportsPage() {
  try { await requireSuperAdmin(); }
  catch (e: any) { return <p className="text-red-700">Access denied: {e.message}</p>; }
  const db = createServiceClient();
  const { data: orders } = await db.from('orders').select('total, delivery_fee, status, created_at').neq('status', 'cancelled');
  const { data: items } = await db.from('order_items').select('product_name_en, quantity, line_total');
  const revenue = (orders ?? []).reduce((s: number, o: any) => s + Number(o.total), 0);
  const deliveryRevenue = (orders ?? []).reduce((s: number, o: any) => s + Number(o.delivery_fee), 0);
  const byProduct = new Map<string, { qty: number; total: number }>();
  for (const i of items ?? []) {
    const cur = byProduct.get(i.product_name_en) ?? { qty: 0, total: 0 };
    byProduct.set(i.product_name_en, { qty: cur.qty + i.quantity, total: cur.total + Number(i.line_total) });
  }
  const best = [...byProduct.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 10);
  return (
    <div>
      <h1 className="text-3xl font-bold">Sales &amp; Expense Reports</h1>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
        <div className="rounded-xl border p-4"><p className="text-2xl font-bold">{formatLKR(revenue)}</p><p className="text-sm text-gray-500">Total revenue (non-cancelled orders)</p></div>
        <div className="rounded-xl border p-4"><p className="text-2xl font-bold">{formatLKR(deliveryRevenue)}</p><p className="text-sm text-gray-500">Delivery revenue (delivery charges added on bills)</p></div>
        <div className="rounded-xl border p-4"><p className="text-2xl font-bold">{orders?.length ?? 0}</p><p className="text-sm text-gray-500">Orders counted</p></div>
      </div>
      <h2 className="mt-8 text-xl font-bold">Best-selling products</h2>
      <ol className="mt-3 list-decimal space-y-1 pl-5">{best.map(([name, v]) => <li key={name} className="text-sm">{name} — {v.qty} sold — {formatLKR(v.total)}</li>)}</ol>
      <p className="mt-6 text-sm"><a className="font-semibold text-fresh-700" href="/api/super-admin/reports/export?format=csv">Download CSV export →</a> (orders, revenue, delivery revenue, referral gift expenses are in the export; gift expense = count of distributed rewards × bag cost, recorded by admin at distribution.)</p>
    </div>
  );
}
