'use client';
import { useState } from 'react';
import type { Product } from '@/lib/types';
import { formatLKR } from '@/lib/constants';
import { savingsFor, savingsPercent } from '@/lib/pricing';

/** Adds to cart via POST /api/cart (server-validated). No price is ever sent from the browser. */
export default function ProductCard({ product }: { product: Product }) {
  const [state, setState] = useState<'idle' | 'adding' | 'added' | 'error'>('idle');
  const savings = savingsFor(product);
  const inStock = product.stock_quantity > 0;
  async function add() {
    setState('adding');
    const res = await fetch('/api/cart', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ product_id: product.id, quantity: 1 }),
    });
    setState(res.ok ? 'added' : 'error');
    if (res.ok) setTimeout(() => setState('idle'), 1500);
  }
  return (
    <article className="flex flex-col rounded-xl border bg-white p-4 shadow-sm">
      {product.image_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.image_url} alt={product.name_en} className="h-36 w-full rounded-lg object-cover" loading="lazy" />
      ) : (
        <div className="flex h-36 items-center justify-center rounded-lg bg-fresh-50 text-4xl" aria-label={product.name_en}>🥬</div>
      )}
      {product.is_special_offer && <span className="mt-2 w-fit rounded-full bg-accent px-2 py-0.5 text-xs font-bold">Special Offer</span>}
      <h3 className="mt-2 font-semibold">{product.name_en}</h3>
      <p className="text-xs text-gray-500">{product.unit}{product.name_ta ? ` · ${product.name_ta}` : ''}</p>
      <p className="mt-2">
        <span className="text-lg font-bold text-fresh-700">{formatLKR(product.selling_price)}</span>{' '}
        {product.market_price && <s className="text-sm text-gray-400">{formatLKR(product.market_price)}</s>}
      </p>
      {savings > 0 && <p className="text-xs font-medium text-fresh-600">You save {formatLKR(savings)} ({savingsPercent(product)}%)</p>}
      <p className="mt-1 text-xs">{inStock ? `In stock: ${product.stock_quantity}` : 'Out of stock'}</p>
      <button disabled={!inStock || state === 'adding'} onClick={add}
        className="mt-3 rounded-lg bg-fresh-600 px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-gray-300">
        {state === 'added' ? 'Added ✓' : state === 'error' ? 'Login to add — try again' : inStock ? 'Add to Cart' : 'Out of Stock'}
      </button>
    </article>
  );
}
