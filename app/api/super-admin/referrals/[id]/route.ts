import { NextResponse } from 'next/server';
import { requireSuperAdmin } from '@/lib/auth/helpers';
import { createServiceClient } from '@/lib/supabase/server';

/** POST /api/super-admin/referrals/[id] — approve / reject a referral (fraud review). */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  let admin;
  try { admin = await requireSuperAdmin(); }
  catch (e: any) { return NextResponse.json({ error: e.message }, { status: 403 }); }
  const form = await request.formData();
  const action = form.get('action');
  if (action !== 'approve' && action !== 'reject') return NextResponse.json({ error: 'action must be approve or reject' }, { status: 400 });
  const db = createServiceClient();
  const { data: referral } = await db.from('referrals').select('*').eq('id', params.id).single();
  if (!referral) return NextResponse.json({ error: 'Referral not found' }, { status: 404 });
  const status = action === 'approve' ? 'qualified' : 'rejected';
  await db.from('referrals').update({ status }).eq('id', params.id);
  await db.from('audit_logs').insert({
    actor_type: 'admin', actor_id: admin.id, action: `referral.${action}`, table_name: 'referrals',
    record_id: params.id, old_values: { status: referral.status }, new_values: { status },
  });
  return NextResponse.json({ ok: true, status });
}
