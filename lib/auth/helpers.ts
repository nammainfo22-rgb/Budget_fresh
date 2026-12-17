/**
 * Budget Fresh — auth helpers (server-side).
 * Passwords are NEVER stored by this app: Supabase Auth hashes them
 * (bcrypt) and owns login / OTP / password reset. This module only checks
 * sessions and admin roles. Admin MFA is enforced via Supabase Auth TOTP
 * (see docs/SECURITY.md); admin_users.mfa_enabled must be true for login.
 */
import { createClient, createServiceClient, isSupabaseConfigured } from '../supabase/server';
import type { AdminRole } from '../types';

export interface SessionCustomer { id: string; auth_user_id: string; full_name: string; email: string; phone: string; referral_code: string }

/** Return the logged-in customer row, or null. */
export async function getCurrentCustomer(): Promise<SessionCustomer | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from('customers').select('*').eq('auth_user_id', user.id).single();
  return data as SessionCustomer | null;
}

/** Return the admin row for the logged-in user, or null if not an admin. */
export async function getCurrentAdmin(): Promise<{ id: string; email: string; role: AdminRole; mfa_enabled: boolean } | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return null;
  const service = createServiceClient();
  const { data } = await service.from('admin_users').select('*').eq('email', user.email).eq('is_active', true).single();
  if (!data) return null;
  return data as { id: string; email: string; role: AdminRole; mfa_enabled: boolean };
}

/** Role guard for admin pages / actions. Throws (caller returns 403) when not allowed. */
export async function requireAdminRole(allowed: AdminRole[]): Promise<{ id: string; email: string; role: AdminRole }> {
  const admin = await getCurrentAdmin();
  if (!admin) throw new Error('Not authenticated as an admin');
  if (!admin.mfa_enabled) throw new Error('Admin MFA is required — enable TOTP before accessing the admin portal');
  if (!allowed.includes(admin.role) && admin.role !== 'super_admin') {
    throw new Error(`Role ${admin.role} may not perform this action`);
  }
  return admin;
}

/**
 * Super-admin portal guard — 2026-12-08 decision (Kishor): the admin site is
 * a SEPARATE portal at /super-admin, not shown in or linked from the customer
 * portal. Only role `super_admin` may enter it, and MFA (TOTP) is required.
 * Other staff roles (product_manager / order_manager / delivery_manager) still
 * exist in `admin_users` for record-keeping, but they do not get portal access
 * under this decision; grant them `super_admin` in `admin_users` to admit them.
 */
export async function requireSuperAdmin(): Promise<{ id: string; email: string; role: AdminRole }> {
  const admin = await getCurrentAdmin();
  if (!admin) throw new Error('Not authenticated as a super admin — log in at /super-admin/login');
  if (!admin.mfa_enabled) throw new Error('Super-admin MFA is required — enable TOTP before accessing the super-admin portal');
  if (admin.role !== 'super_admin') {
    throw new Error(`Role ${admin.role} may not access the super-admin portal (super_admin only)`);
  }
  return admin;
}

/** CSRF: Next.js Server Actions already validate the Origin header; Route Handlers must check it explicitly. */
export function isAllowedOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://bfresh.lk';
  if (!origin) return false;
  try { return new URL(origin).origin === new URL(site).origin; } catch { return false; }
}
