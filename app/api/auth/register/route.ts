import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/supabase/server';
import { registerSchema } from '@/lib/validation';
import { generateReferralCode, fraudFlags } from '@/lib/referral';

/** POST /api/auth/register — creates the Supabase Auth user + customers row.
 * Passwords are hashed by Supabase Auth only. Referral attribution is written
 * once, here, and is immutable afterwards (DB trigger enforces it). */
export async function POST(request: Request) {
  const form = await request.formData();
  const parsed = registerSchema.safeParse(Object.fromEntries(form.entries()));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const db = createServiceClient();
  const { data: existing } = await db.from('customers').select('referral_code').limit(1000);
  const referralCode = generateReferralCode(new Set((existing ?? []).map((c: any) => c.referral_code)));

  const { data: auth, error: authError } = await db.auth.admin.createUser({
    email: parsed.data.email, password: parsed.data.password, email_confirm: false,
    phone: parsed.data.phone, user_metadata: { full_name: parsed.data.full_name },
  });
  if (authError || !auth.user) return NextResponse.json({ error: authError?.message ?? 'Registration failed' }, { status: 400 });

  let referredBy: string | null = null;
  if (parsed.data.referral_code) {
    const { data: referrer } = await db.from('customers').select('id, phone, email').eq('referral_code', parsed.data.referral_code).single();
    if (referrer) {
      referredBy = referrer.id;
      const flags = fraudFlags({
        samePhoneAsReferrer: referrer.phone === parsed.data.phone,
        sameEmailAsReferrer: referrer.email === parsed.data.email,
        sameDeviceAsReferrer: false, // device fingerprint is compared in the client registration step; see docs/SECURITY.md
        referrerAlreadyReferredByThisCustomer: false,
      });
      if (flags.length) {
        await db.from('audit_logs').insert({ actor_type: 'system', action: 'referral.fraud_flagged', new_values: { flags, referral_code: parsed.data.referral_code } });
      }
    }
  }
  const { data: customer, error } = await db.from('customers').insert({
    auth_user_id: auth.user.id, full_name: parsed.data.full_name, email: parsed.data.email,
    phone: parsed.data.phone, referral_code: referralCode, referred_by: referredBy,
  }).select().single();
  if (error || !customer) return NextResponse.json({ error: 'Could not create customer profile' }, { status: 500 });

  await db.from('addresses').insert({
    customer_id: customer.id, label: 'Home', address_line1: parsed.data.delivery_address,
    city: parsed.data.city, district: parsed.data.district, is_default: true,
  });
  if (referredBy) {
    await db.from('referrals').insert({ referrer_id: referredBy, referred_id: customer.id, referral_code: parsed.data.referral_code!, status: 'pending' });
  }
  // Supabase Auth sends the email OTP / confirmation link; mobile OTP is sent
  // by the configured SMS provider (see .env.example SMS_*). The customer
  // must verify before first checkout — enforced by RLS + the checkout route.
  return NextResponse.json({ ok: true, referral_code: referralCode, message: 'Account created. Please verify your email and mobile OTP.' }, { status: 201 });
}
