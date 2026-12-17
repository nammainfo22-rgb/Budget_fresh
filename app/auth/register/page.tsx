// Registration: full name, mobile, email, delivery address, password.
// Supabase Auth sends the email OTP / confirmation link and (via the SMS
// provider configured in .env) the mobile OTP. The form posts to
// POST /api/auth/register, which validates with registerSchema, creates the
// Auth user, inserts the customers row (referral_code generated server-side),
// and records referrals.referred_by immutably when ?ref= is present.
export default function RegisterPage({ searchParams }: { searchParams: { ref?: string } }) {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-2 text-sm text-gray-600">Registration is required before checkout. We verify your mobile and email with OTP codes.</p>
      <form method="post" action="/api/auth/register" className="mt-6 space-y-4">
        <input type="hidden" name="referral_code" value={searchParams.ref ?? ''} />
        <label className="block">Full name<input name="full_name" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Mobile number<input name="phone" required placeholder="0771234567" className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Email address<input name="email" type="email" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Delivery address<textarea name="delivery_address" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block">City<input name="city" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
          <label className="block">District<input name="district" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        </div>
        <label className="block">Password (min 8 characters, 1 upper-case, 1 number)<input name="password" type="password" required minLength={8} className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        {searchParams.ref && <p className="rounded-lg bg-fresh-50 p-3 text-sm">You were referred with code <strong>{searchParams.ref}</strong> — your friend gets closer to a free grocery bag when you complete a purchase.</p>}
        <button className="w-full rounded-lg bg-fresh-600 px-5 py-3 font-semibold text-white">Register &amp; Send OTP</button>
      </form>
      <p className="mt-4 text-sm">Already have an account? <a className="font-semibold text-fresh-700" href="/auth/login">Log in</a></p>
    </div>
  );
}
