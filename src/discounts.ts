export interface DiscountCode {
  code: string;
  percent: number;
  /** Last day the code works, inclusive, as YYYY-MM-DD (UTC). */
  expiresOn: string;
}

export const discountCodes: readonly DiscountCode[] = [
  { code: "WELCOME10", percent: 10, expiresOn: "2099-12-31" },
  { code: "SPRING20", percent: 20, expiresOn: "2026-05-31" },
];

export type DiscountResult =
  | { ok: true; code: DiscountCode }
  | { ok: false; reason: "unknown" | "expired"; message: string };

export function lookupDiscount(
  raw: string,
  now: Date,
  codes: readonly DiscountCode[] = discountCodes,
): DiscountResult {
  const code = raw.trim().toUpperCase();
  const found = codes.find((c) => c.code === code);
  if (!found) {
    return { ok: false, reason: "unknown", message: `The code ${code} does not exist.` };
  }
  const today = now.toISOString().slice(0, 10);
  if (today > found.expiresOn) {
    return { ok: false, reason: "expired", message: `The discount code ${code} has expired. Last valid day: ${found.expiresOn}.` };
  }
  return { ok: true, code: found };
}
