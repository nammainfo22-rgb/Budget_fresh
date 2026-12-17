'use client';

// Print Bill — uses the browser's own Print dialog only (window.print()).
// No third-party software, no PDF library, no extra app. The dialog lets
// you pick ANY printer connected to this computer/phone — inkjet, laser,
// thermal receipt printer — and prints just the bill (print CSS in
// app/globals.css hides the header, footer, nav and buttons).
export default function PrintBillButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-lg bg-fresh-600 px-4 py-2 text-sm font-semibold text-white print:hidden"
    >
      🖨️ Print Bill
    </button>
  );
}
