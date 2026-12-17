// Forgot password: Supabase Auth sends a reset link / OTP to the verified
// email (or mobile OTP via the SMS provider). The reset itself happens on
// Supabase's secure page — this app never sees or stores the new password.
export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Reset your password</h1>
      <p className="mt-2 text-sm text-gray-600">Enter the email on your account. We&apos;ll send a secure reset link / OTP. The link expires after one use.</p>
      <form method="post" action="/api/auth/forgot-password" className="mt-6 space-y-4">
        <label className="block">Email address<input name="email" type="email" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <button className="w-full rounded-lg bg-fresh-600 px-5 py-3 font-semibold text-white">Send reset link</button>
      </form>
    </div>
  );
}
