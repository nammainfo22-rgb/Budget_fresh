// Super-admin login — SEPARATE from customer login (/auth/login).
// Only accounts with role `super_admin` in admin_users (and MFA enabled) may
// enter the portal. Posts to POST /api/super-admin/login (rate-limited).
// This page is NOT linked from the customer store — go to it directly:
// https://bfresh.lk/super-admin/login
export default function SuperAdminLoginPage() {
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-3xl font-bold">Super-Admin Login</h1>
      <p className="mt-2 text-sm text-gray-600">Separate portal for the Budget Fresh super admin. Customer accounts cannot log in here.</p>
      <form method="post" action="/api/super-admin/login" className="mt-6 space-y-4">
        <label className="block">Email address<input name="email" type="email" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <label className="block">Password<input name="password" type="password" required className="mt-1 w-full rounded-lg border px-3 py-2" /></label>
        <button className="w-full rounded-lg bg-gray-900 px-5 py-3 font-semibold text-white">Log in as Super Admin</button>
      </form>
      <p className="mt-4 text-sm text-gray-500">MFA (TOTP) is required. 5 failed attempts in 15 minutes locks the login.</p>
    </div>
  );
}
