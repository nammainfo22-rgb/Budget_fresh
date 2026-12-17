import { cookies } from 'next/headers';
import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { createClient as createSupabaseClient } from '@supabase/supabase-js';

/**
 * True only when the Supabase env vars are set. Before Supabase is set up
 * (e.g. a first Vercel deploy), public pages must still load instead of
 * crashing with a 500 — they render with no products and login prompts,
 * and start working as soon as the real keys are added in Vercel.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

/** Server Supabase client (user session, via cookies) for Server Components / Route Handlers. */
export function createClient() {
  const cookieStore = cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (all: { name: string; value: string; options: CookieOptions }[]) => { try { all.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch { /* read-only context */ } },
      },
    },
  );
}

/**
 * Service-role client — SERVER ONLY, bypasses RLS. Use only in trusted
 * Route Handlers / admin Server Actions after an explicit role check.
 * Never import this file from a Client Component.
 */
export function createServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  if (!key) throw new Error('SUPABASE_SERVICE_ROLE_KEY is not configured');
  return createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}
