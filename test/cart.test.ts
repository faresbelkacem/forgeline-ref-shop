import { test } from "node:test";
import assert from "node:assert/strict";
import { priceCart, CartError } from "../src/cart.ts";

const now = new Date("2026-06-15T10:00:00Z");

test("total sums lines", () => {
  const t = priceCart([{ productId: "p-100", quantity: 2 }, { productId: "p-300", quantity: 1 }], undefined, now);
  assert.equal(t.subtotalCents, 4999 * 2 + 1200);
  assert.equal(t.totalCents, t.subtotalCents);
});

test("valid code takes a percentage off", () => {
  const t = priceCart([{ productId: "p-200", quantity: 2 }], "welcome10", now);
  assert.equal(t.discountCents, 370);
  assert.equal(t.totalCents, 3330);
  assert.equal(t.discountCode, "WELCOME10");
  assert.equal(t.discountExpiresOn, "2099-12-31");
});

test("no code shows no last valid day", () => {
  const t = priceCart([{ productId: "p-200", quantity: 1 }], undefined, now);
  assert.equal(t.discountExpiresOn, null);
});

test("expired code is refused with a clear message naming the code and last valid day", () => {
  assert.throws(
    () => priceCart([{ productId: "p-200", quantity: 1 }], "SPRING20", now),
    (e: unknown) =>
      e instanceof CartError &&
      e.reason === "expired" &&
      e.message === "The discount code SPRING20 has expired. Last valid day: 2026-05-31.",
  );
});

test("code works on its last day", () => {
  const t = priceCart([{ productId: "p-200", quantity: 1 }], "SPRING20", new Date("2026-05-31T23:59:59Z"));
  assert.equal(t.discountCents, 370);
  assert.equal(t.discountExpiresOn, "2026-05-31");
});

test("unknown code, unknown product and bad quantity are refused", () => {
  assert.throws(
    () => priceCart([{ productId: "p-200", quantity: 1 }], "NOPE", now),
    (e: unknown) => e instanceof CartError && e.reason === "unknown" && e.message === "The code NOPE does not exist.",
  );
  assert.throws(() => priceCart([{ productId: "zzz", quantity: 1 }], undefined, now), /Unknown product/);
  assert.throws(() => priceCart([{ productId: "p-200", quantity: 0 }], undefined, now), /whole number/);
});
