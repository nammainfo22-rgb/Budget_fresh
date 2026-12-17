import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { formatLKR } from '@/lib/constants';

// Separate super-admin portal (2026-12-08): NOT shown in or linked from the
// customer portal. Guarded by requireSuperAdmin (super_admin role + MFA).
// Stats are computed server-side from orders/products/customers/referrals.
export default async function AdminDashboard() {
  let admin;
  try { admin = await requireSuperAdmin(); }
  catch (e: any) { return <p className="text-red-700">Super-admin access denied: {e.message}. <a className="underline" href="/super-admin/login">Log in as super admin</a> (MFA required).</p>; }
  const db = createServiceClient();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const [{ count: totalCustomers }, { count: totalOrders }, { data: orders }, { data: lowStock }, { count: pendingReferrals }] = await Promise.all([
    db.from('customers').select('*', { count: 'exact', head: true }),
    db.from('orders').select('*', { count: 'exact', head: true }),
    db.from('orders').select('total, status, created_at').neq('status', 'cancelled'),
    db.from('products').select('name_en, stock_quantity').lte('stock_quantity', 10).order('stock_quantity'),
    db.from('referrals').select('*', { count: 'exact', head: true }).eq('status', 'pending'),
  ]);
  const revenue = (orders ?? []).reduce((s: number, o: any) => s + Number(o.total), 0);
  const dailySales = (orders ?? []).filter((o: any) => new Date(o.created_at) >= today).reduce((s: number, o: any) => s + Number(o.total), 0);
  const pendingOrders = (orders ?? []).filter((o: any) => o.status === 'received' || o.status === 'confirmed').length;
  const deliveredOrders = (orders ?? []).filter((o: any) => o.status === 'delivered').length;

  const stat = (label: string, value: string) => (
    <div className="rounded-xl border p-4"><p className="text-2xl font-bold">{value}</p><p className="text-sm text-gray-500">{label}</p></div>
  );
  return (
    <div>
      <h1 className="text-3xl font-bold">Super-Admin Dashboard</h1>
      <p className="mt-1 text-sm text-gray-500">Signed in as {admin.email} ({admin.role})</p>
      <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {stat('Total customers', String(totalCustomers ?? 0))}
        {stat('Total orders', String(totalOrders ?? 0))}
        {stat('Total revenue', formatLKR(revenue))}
        {stat('Daily sales', formatLKR(dailySales))}
        {stat('Pending orders', String(pendingOrders))}
        {stat('Delivered orders', String(deliveredOrders))}
        {stat('Low-stock products', String((lowStock ?? []).length))}
        {stat('Pending referrals', String(pendingReferrals ?? 0))}
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <a href="/super-admin/products" className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Products &amp; Prices</a>
        <a href="/super-admin/orders" className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Orders</a>
        <a href="/super-admin/referrals" className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Referrals</a>
        <a href="/super-admin/reports" className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Reports</a>
        <a href="/super-admin/settings" className="rounded-lg bg-fresh-600 px-4 py-2 font-semibold text-white">Delivery Settings (internal reference)</a>
      </div>
      <h2 className="mt-8 text-xl font-bold">Low stock</h2>
      <ul className="mt-3 space-y-1">{(lowStock ?? []).map((p: any) => <li key={p.name_en} className="text-sm">{p.name_en} — {p.stock_quantity} left</li>)}</ul>
    </div>
  );
}
