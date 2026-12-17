/**
 * Budget Fresh — delivery charge calculator.
 *
 * CORRECTED RULE — 2026-12-08 (Kishor), superseding the free-delivery
 * change made earlier the same day: delivery charges ARE charged again.
 *
 *   fee = 60 + (ceil(distanceKm) - 1) * 35        for distanceKm > 0
 *
 * LKR 60 for the first kilometre, LKR 35 for every additional kilometre.
 * Partial kilometres are ROUNDED UP (ceil).
 *
 * Examples:
 *   1 km -> 60 | 2 km -> 95 | 3 km -> 130 | 4 km -> 165 | 5 km -> 200
 *   1.2 km -> ceil = 2 -> 95 | 0.4 km -> ceil = 1 -> 60
 *
 * DISPLAY RULE: the charge is added to the bill total and shown as a
 * delivery-charge line on the order bill / invoice / My Orders receipt
 * ONLY. Delivery prices/rates are NOT shown in the frontend shop: no
 * delivery calculator card, no per-km price examples, no delivery fee
 * line in the shop/cart/checkout summary — only the final total there.
 * Super-admin settings may show the rates internally.
 *
 * SECURITY: never trust a delivery fee sent by the browser. Order totals
 * are computed server-side in lib/pricing.ts.
 */
import { DELIVERY_BASE_CHARGE, DELIVERY_PER_ADDITIONAL_KM } from './constants';

export interface DeliverySettingsInput {
  base_charge: number;
  first_km: number;
  additional_km_charge: number;
  min_order_amount: number;
  free_delivery_threshold: number | null;
}

export const DEFAULT_DELIVERY_SETTINGS: DeliverySettingsInput = {
  base_charge: DELIVERY_BASE_CHARGE,
  first_km: 1,
  additional_km_charge: DELIVERY_PER_ADDITIONAL_KM,
  min_order_amount: 500,
  free_delivery_threshold: null,
};

/** What a CUSTOMER pays for delivery: the live formula fee for the
 *  road distance (60 + (ceil(km)−1)×35). Corrected 2026-12-08: delivery
 *  IS charged, added to the bill total, and shown on the bill/invoice —
 *  but the rates are not displayed in the frontend shop. */
export function customerDeliveryFee(
  distanceKm: number,
  settings: DeliverySettingsInput = DEFAULT_DELIVERY_SETTINGS,
  subtotal = 0,
): { fee: number; billableKm: number; freeDelivery: boolean } {
  return calculateDeliveryFee(distanceKm, settings, subtotal);
}

/** Pure fee calculation — LIVE customer pricing (corrected 2026-12-08).
 *  Throws on invalid distance so bad input can never silently become free delivery. */
export function calculateDeliveryFee(
  distanceKm: number,
  settings: DeliverySettingsInput = DEFAULT_DELIVERY_SETTINGS,
  subtotal = 0,
): { fee: number; billableKm: number; freeDelivery: boolean } {
  if (!Number.isFinite(distanceKm) || distanceKm < 0) {
    throw new Error('Invalid delivery distance');
  }
  if (settings.free_delivery_threshold !== null && subtotal >= settings.free_delivery_threshold) {
    return { fee: 0, billableKm: Math.max(1, Math.ceil(distanceKm)), freeDelivery: true };
  }
  const billableKm = Math.max(settings.first_km, Math.ceil(distanceKm));
  const additionalKm = Math.max(0, billableKm - settings.first_km);
  const fee = settings.base_charge + additionalKm * settings.additional_km_charge;
  return { fee, billableKm, freeDelivery: false };
}

/** Haversine straight-line distance (km) — fallback only when Google Maps
 *  is unavailable; the result is flagged estimated so checkout can hold
 *  the order for manual confirmation instead of charging a wrong fee. */
export function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export interface RouteResult { distanceKm: number; durationMinutes: number | null; origin: string; destination: string }

/**
 * Road distance via Google Maps Distance Matrix API (server-side only —
 * GOOGLE_MAPS_API_KEY must never reach the browser). Falls back to haversine
 * only when the API is unavailable, and flags the result so checkout can
 * hold the order for manual confirmation instead of charging a wrong fee.
 */
export async function getRoadDistanceKm(
  originLat: number, originLng: number, destLat: number, destLng: number,
): Promise<RouteResult & { estimated: boolean }> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    return {
      distanceKm: haversineKm(originLat, originLng, destLat, destLng),
      durationMinutes: null, origin: `${originLat},${originLng}`,
      destination: `${destLat},${destLng}`, estimated: true,
    };
  }
  const url =
    `https://maps.googleapis.com/maps/api/distancematrix/json?origins=${originLat},${originLng}` +
    `&destinations=${destLat},${destLng}&mode=driving&units=metric&key=${apiKey}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Google Maps Distance Matrix failed: ${res.status}`);
  const data = await res.json();
  const element = data?.rows?.[0]?.elements?.[0];
  if (!element || element.status !== 'OK') throw new Error(`No route found: ${element?.status ?? 'unknown'}`);
  return {
    distanceKm: element.distance.value / 1000,
    durationMinutes: element.duration ? Math.round(element.duration.value / 60) : null,
    origin: data.origin_addresses?.[0] ?? `${originLat},${originLng}`,
    destination: data.destination_addresses?.[0] ?? `${destLat},${destLng}`,
    estimated: false,
  };
}

/** Geocode a free-text address to lat/lng (server-side only). */
export async function geocodeAddress(address: string): Promise<{ latitude: number; longitude: number; formatted: string }> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) throw new Error('GOOGLE_MAPS_API_KEY is not configured');
  const url = `https://maps.googleapis.com/maps/api/geocode/json?address=${encodeURIComponent(address)}&key=${apiKey}`;
  const res = await fetch(url, { cache: 'no-store' });
  if (!res.ok) throw new Error(`Geocoding failed: ${res.status}`);
  const data = await res.json();
  const result = data?.results?.[0];
  if (!result) throw new Error('Address could not be geocoded');
  return { latitude: result.geometry.location.lat, longitude: result.geometry.location.lng, formatted: result.formatted_address };
}
