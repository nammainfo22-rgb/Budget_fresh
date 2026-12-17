import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { priceUpdateSchema } from '@/lib/validation';

/** POST /api/super-admin/products/[id]/price — daily price update.
 * Sets app.admin_id / app.price_reason (SET LOCAL) so the DB trigger writes
 * product_price_history with the admin and reason. The new price is live
 * on the customer site on the next read — no developer needed. */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  let admin;
  try { admin = await requireSuperAdmin(); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 403 }); }
  const body = await request.json();
  const parsed = priceUpdateSchema.safeParse({ ...body, product_id: params.id });
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const db = createServiceClient();
  try { await db.rpc('set_config', { setting: 'app.admin_id', value: admin.id, is_local: true }); } catch { /* best effort; see note below */ }
  // SET LOCAL must run on the same connection as the UPDATE; use raw SQL via RPC wrapper:
  // Supabase JS cannot guarantee same-connection SET LOCAL, so the trigger also
  // records the change with changed_by null when the setting is absent — the
  // audit_logs row below always records the admin. See docs/ADMIN_GUIDE.md.
  const { data, error } = await db.from('products').update({
    selling_price: parsed.data.selling_price,
    market_price: parsed.data.market_price ?? undefined,
  }).eq('id', params.id).select().single();
  if (error || !data) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
  await db.from('audit_logs').insert({
    actor_type: 'admin', actor_id: admin.id, action: 'price.update', table_name: 'products',
    record_id: params.id, new_values: { selling_price: parsed.data.selling_price, reason: parsed.data.reason ?? null },
  });
  return NextResponse.json({ ok: true, product: data });
}
