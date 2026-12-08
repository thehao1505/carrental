// Checks shared by the booking wizard and /api/booking, so the browser and the
// server agree on what a usable contact is.

/** A Vietnamese or international phone number: 9–15 digits, optional +. */
export function isPhone(value: string): boolean {
  const v = value.trim();
  if (!/^\+?[\d\s.\-()]+$/.test(v)) return false;
  const digits = v.replace(/\D/g, "").length;
  return digits >= 9 && digits <= 15;
}

export function isEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim());
}

/** The visitor must leave at least one way to be reached, and it must look real. */
export function contactProblem(phone: string, email: string): "missing" | "phone" | "email" | null {
  const p = phone.trim();
  const e = email.trim();
  if (!p && !e) return "missing";
  if (p && !isPhone(p)) return "phone";
  if (e && !isEmail(e)) return "email";
  return null;
}

/** Roughly Vietnam plus its neighbours: rejects nonsense coordinates. */
export function isServiceCoordinate(lat: unknown, lng: unknown): boolean {
  return (
    typeof lat === "number" &&
    typeof lng === "number" &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 8 &&
    lat <= 24 &&
    lng >= 102 &&
    lng <= 110
  );
}

export const MAX_POINTS = 10;

export const isIsoDate = (v: unknown): v is string =>
  typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));

export const isTime = (v: unknown): v is string =>
  typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
