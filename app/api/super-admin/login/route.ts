import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validation';
import { checkRateLimit, recordFailure, resetRateLimit } from '@/lib/auth/rate-limit';

/**
 * POST /api/super-admin/login — separate super-admin login (not the customer
 * /api/auth/login). Rate-limited (5 failed attempts / 15 min per email+IP).
 * Only an `admin_users` row with role `super_admin`, is_active, and
 * mfa_enabled=true is admitted; everyone else gets 403 and no session is
 * usable in the portal (pages re-check requireSuperAdmin()).
 */
export async function POST(request: Request) {
  const form = await request.formData();
  const parsed = loginSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid credentials' }, { status: 400 });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
  const key = `super-admin-login:${parsed.data.email}:${ip}`;
  const limit = checkRateLimit(key);
  if (!limit.allowed) {
    return NextResponse.json({ error: `Too many failed attempts. Try again in ${limit.retryAfterSeconds} seconds.` }, { status: 429 });
  }
  const supabase = createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    recordFailure(key);
    return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 });
  }
  const db = createServiceClient();
  const { data: admin } = await db.from('admin_users')
    .select('role, mfa_enabled').eq('email', parsed.data.email).eq('is_active', true).single();
  if (!admin || admin.role !== 'super_admin' || !admin.mfa_enabled) {
    recordFailure(key);
    return NextResponse.json({ error: 'Super-admin access denied (super_admin role and MFA required)' }, { status: 403 });
  }
  resetRateLimit(key);
  return NextResponse.json({ ok: true, redirect: '/super-admin' });
}
