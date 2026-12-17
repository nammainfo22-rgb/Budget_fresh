import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';
import { z } from 'zod';

/** POST /api/super-admin/settings — update the singleton delivery_settings row (id=1). */
export async function POST(request: Request) {
  let admin;
  try { admin = await requireSuperAdmin(); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 403 }); }
  const form = await request.formData();
  const parsed = z.object({
    base_charge: z.coerce.number().positive(),
    additional_km_charge: z.coerce.number().positive(),
    min_order_amount: z.coerce.number().min(0),
    free_delivery_threshold: z.coerce.number().positive().optional().nullable(),
    store_address: z.string().min(2),
    store_latitude: z.coerce.number().min(-90).max(90),
    store_longitude: z.coerce.number().min(-180).max(180),
  }).safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const db = createServiceClient();
  const { error } = await db.from('delivery_settings').update({ ...parsed.data, free_delivery_threshold: parsed.data.free_delivery_threshold || null }).eq('id', 1);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  await db.from('audit_logs').insert({ actor_type: 'admin', actor_id: admin.id, action: 'delivery_settings.update', table_name: 'delivery_settings', record_id: null, new_values: parsed.data });
  return NextResponse.json({ ok: true });
}
