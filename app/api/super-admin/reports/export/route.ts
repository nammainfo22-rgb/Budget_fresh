import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';

/** GET /api/super-admin/reports/export?format=csv — orders/revenue/delivery CSV for the super admin. */
export async function GET() {
  try { await requireSuperAdmin(); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 403 }); }
  const db = createServiceClient();
  const { data: orders } = await db.from('orders').select('order_number, status, payment_method, payment_status, subtotal, delivery_fee, discount, total, created_at').order('created_at', { ascending: false });
  const header = 'order_number,status,payment_method,payment_status,subtotal,delivery_fee,discount,total,created_at\n';
  const rows = (orders ?? []).map((o: any) => [o.order_number, o.status, o.payment_method, o.payment_status, o.subtotal, o.delivery_fee, o.discount, o.total, o.created_at].join(',')).join('\n');
  return new NextResponse(header + rows, { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="budget-fresh-orders.csv"' } });
}
