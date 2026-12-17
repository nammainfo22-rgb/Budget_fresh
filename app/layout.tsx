import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Budget Fresh — Save More. Live Fresh. | Online Grocery Sri Lanka',
  description: 'Fresh vegetables, fruits, rice and groceries at prices lower than the market, delivered across Sri Lanka. Cash on Delivery and PayHere. Save More. Live Fresh.',
  openGraph: { title: 'Budget Fresh', description: 'Save More. Live Fresh.', url: 'https://bfresh.lk', siteName: 'Budget Fresh', type: 'website' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="sticky top-0 z-40 bg-fresh-600 text-white shadow">
          <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
            <a href="/" className="text-xl font-bold">🥬 Budget Fresh <span className="hidden text-sm font-normal text-accent sm:inline">Save More. Live Fresh.</span></a>
            <div className="flex gap-4 text-sm font-medium">
              <a href="/shop">Shop</a><a href="/cart">Cart</a><a href="/referrals">Refer &amp; Earn</a>
              <a href="/account">Account</a><a href="/auth/login">Login</a>
            </div>
          </nav>
        </header>
        <main className="mx-auto min-h-screen max-w-7xl px-4 py-6">{children}</main>
        <footer className="border-t bg-gray-50 py-8 text-center text-sm text-gray-600">
          <p>Budget Fresh · bfresh.lk · Prices in LKR · Delivery charge is added on your bill</p>
          <p className="mt-1">Colombo delivery within 24 hours · Outside Colombo 3 working days · Cash on Delivery &amp; PayHere</p>
        </footer>
      </body>
    </html>
  );
}
