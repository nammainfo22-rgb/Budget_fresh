// Login posts to POST /api/auth/login (rate-limited: 5 failed attempts / 15 min
// per email+IP, see lib/auth/rate-limit.ts). Sessions are Supabase Auth JWTs
// in httpOnly cookies; inactivity logout is enforced client-side at 30 min.
export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Log in</h1>
      <form method="post" action="/api/auth/login" className="mt-6 space-y-4">
        <label className="block">Email address<input name="email" type="email" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Password<input name="password" type="password" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <button className="w-full rounded-lg bg-fresh-600 px-5 py-3 font-semibold text-white">Log in</button>
      </form>
      <p className="mt-4 text-sm"><a className="font-semibold text-fresh-700" href="/auth/forgot-password">Forgot password?</a> · <a className="font-semibold text-fresh-700" href="/auth/register">Create an account</a></p>
    </div>
  );
}
