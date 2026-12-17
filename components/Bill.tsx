import { formatLKR } from '@/lib/constants';
import PrintBillButton from '@/components/PrintBillButton';

// One printable bill / invoice. Used by the customer bill page and the
// super-admin bill page. Shows, in order:
//  - Bill No. — auto-generated at order time, BF-YYYYMMDD-0001, sequential
//  - Customer details — name, phone, email
//  - Delivery address — full address, city, district, postal code
//  - Items, Subtotal, Delivery charge, Discount, Total (all in LKR)
//  - Payment method / status and order date
export default function Bill({ order, customer, address }: {
  order: any; customer: any; address: any;
}) {
  return (
    <div className="bill mx-auto max-w-2xl rounded-xl border bg-white p-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Budget Fresh</h1>
          <p className="text-sm text-gray-600">Save More. Live Fresh. · bfresh.lk · Colombo, Sri Lanka</p>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-600">Bill No.</p>
          <p className="text-xl font-bold">{order.order_number}</p>
          <p className="text-sm text-gray-600">{new Date(order.created_at).toLocaleString('en-LK')}</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 border-t pt-4 text-sm">
        <div>
          <h2 className="font-bold">Customer</h2>
          <p className="mt-1">{customer?.full_name}</p>
          <p>Phone: {customer?.phone}</p>
          <p>Email: {customer?.email}</p>
        </div>
        <div>
          <h2 className="font-bold">Delivery Address</h2>
          {address ? (
            <>
              <p className="mt-1">{address.address_line1}</p>
              <p>{address.city}, {address.district} {address.postal_code ?? ''}</p>
              {address.label && <p>({address.label})</p>}
            </>
          ) : (
            <p className="mt-1">No delivery address on file</p>
          )}
        </div>
      </div>

      <table className="mt-6 w-full text-sm">
        <thead>
          <tr className="border-b text-left"><th className="py-2">Item</th><th className="py-2 text-right">Qty</th><th className="py-2 text-right">Price</th><th className="py-2 text-right">Total</th></tr>
        </thead>
        <tbody>
          {(order.order_items ?? []).map((i: any) => (
            <tr key={i.id} className="border-b">
              <td className="py-2">{i.product_name_en}</td>
              <td className="py-2 text-right">{i.quantity}</td>
              <td className="py-2 text-right">{formatLKR(i.unit_price)}</td>
              <td className="py-2 text-right">{formatLKR(i.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 space-y-1 text-sm">
        <p className="flex justify-between"><span>Subtotal</span><span>{formatLKR(order.subtotal)}</span></p>
        <p className="flex justify-between"><span>Delivery charge</span><span>{formatLKR(order.delivery_fee)}</span></p>
        {Number(order.discount) > 0 && <p className="flex justify-between"><span>Discount</span><span>− {formatLKR(order.discount)}</span></p>}
        <p className="flex justify-between border-t pt-2 text-lg font-bold"><span>Total</span><span>{formatLKR(order.total)}</span></p>
        <p className="flex justify-between text-gray-600"><span>Payment</span><span>{order.payment_method.toUpperCase()} · {order.payment_status}</span></p>
        <p className="flex justify-between text-gray-600"><span>Status</span><span className="capitalize">{String(order.status).replaceAll('_', ' ')}</span></p>
      </div>

      <div className="mt-6 flex gap-2 print:hidden">
        <PrintBillButton />
      </div>
      <p className="mt-4 text-center text-xs text-gray-500">Thank you for shopping with Budget Fresh!</p>
    </div>
  );
}
