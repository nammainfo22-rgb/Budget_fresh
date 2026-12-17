import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { z } from 'zod';

/** POST /api/auth/forgot-password — Supabase Auth sends the reset link/OTP.
 * Always returns ok (even for unknown emails) so account existence is not leaked. */
export async function POST(request: Request) {
  const form = await request.formData();
  const parsed = z.object({ email: z.string().email() }).safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return NextResponse.json({ ok: true });
  const supabase = createClient();
  await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bfresh.lk'}/auth/reset-password`,
  });
  return NextResponse.json({ ok: true, message: 'If an account exists for that email, a reset link has been sent.' });
}
