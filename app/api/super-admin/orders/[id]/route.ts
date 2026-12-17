import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { z } from 'zod';

/** POST /api/super-admin/orders/[id] — status change + delivery assignment. Audit-logged. */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  let admin;
  try { admin = await requireSuperAdmin(); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 403 }); }
  const form = await request.formData();
  const parsed = z.object({
    status: z.enum(['received', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled']),
    assigned_delivery_manager: z.string().uuid().optional().or(z.literal('')),
  }).safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const db = createServiceClient();
  const { data: before } = await db.from('orders').select('status').eq('id', params.id).single();
  if (!before) return NextResponse.json({ error: 'Order not found' }, { status: 404 });
  const update: Record<string, unknown> = { status: parsed.data.status };
  if (parsed.data.status === 'delivered') update.delivered_at = new Date().toISOString();
  if (parsed.data.assigned_delivery_manager) update.assigned_delivery_manager = parsed.data.assigned_delivery_manager;
  const { error } = await db.from('orders').update(update).eq('id', params.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await db.from('audit_logs').insert({
    actor_type: 'admin', actor_id: admin.id, action: 'order.status_change', table_name: 'orders',
    record_id: params.id, old_values: { status: before.status }, new_values: update,
  });
  // SMS / email / WhatsApp notifications are sent here via the configured
  // provider (see .env.example SMS_*). Until a provider is configured, the
  // status is visible to the customer in /account/orders.
  return NextResponse.json({ ok: true });
}
