import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { loginSchema } from '@/lib/validation';
import { checkRateLimit, recordFailure, resetRateLimit } from '@/lib/auth/rate-limit';

/** POST /api/auth/login — rate-limited (5 failed attempts / 15 min per email+IP). */
export async function POST(request: Request) {
  const form = await request.formData();
  const parsed = loginSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return NextResponse.json({ error: 'Invalid credentials' }, { status: 400 });
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0] ?? 'unknown';
  const key = `login:${parsed.data.email}:${ip}`;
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
  resetRateLimit(key);
  return NextResponse.json({ ok: true });
}
