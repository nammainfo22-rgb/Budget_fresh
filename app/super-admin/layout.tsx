// Separate super-admin portal layout — 2026-12-08 decision (Kishor).
// This portal is NOT part of the customer store: it is not linked from any
// customer page, and it has its own login at /super-admin/login. Navigation
// here links only to other super-admin pages. Every page under this layout
// (except /login) is gated by requireSuperAdmin() — super_admin role + MFA.
export default function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <header className="rounded-xl bg-gray-900 px-4 py-3 text-white">
        <p className="font-bold">Budget Fresh — Super-Admin Portal</p>
        <nav className="mt-2 flex flex-wrap gap-4 text-sm">
          <a href="/super-admin">Dashboard</a>
          <a href="/super-admin/products">Products &amp; Prices</a>
          <a href="/super-admin/orders">Orders</a>
          <a href="/super-admin/referrals">Referrals</a>
          <a href="/super-admin/reports">Reports</a>
          <a href="/super-admin/settings">Delivery Settings</a>
        </nav>
        <p className="mt-2 text-xs text-gray-400">Separate portal — not linked from the customer store. Super admin only, MFA required.</p>
      </header>
      <div className="mt-6">{children}</div>
    </div>
  );
}
