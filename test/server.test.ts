import { test } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { createServer } from "../src/server.ts";

async function withServer<T>(environment: string, fn: (base: string) => Promise<T>): Promise<T> {
  const server = createServer({ environment, debugErrors: false, now: () => new Date("2026-06-15T00:00:00Z") });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  try {
    return await fn(base);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(r));
  }
}

test("health, products and total answer", async () => {
  await withServer("test_site", async (base) => {
    assert.equal((await fetch(`${base}/health`)).status, 200);
    const products = (await (await fetch(`${base}/products`)).json()) as unknown[];
    assert.ok(products.length >= 3);
    const res = await fetch(`${base}/cart/total`, {
      method: "POST",
      body: JSON.stringify({ lines: [{ productId: "p-100", quantity: 1 }], code: "WELCOME10" }),
    });
    assert.equal(res.status, 200);
    const total = (await res.json()) as { totalCents: number; discountExpiresOn: string | null };
    assert.equal(total.totalCents, 4499);
    assert.equal(total.discountExpiresOn, "2099-12-31");
  });
});

test("expired code gives 422 with message", async () => {
  await withServer("test_site", async (base) => {
    const res = await fetch(`${base}/cart/total`, {
      method: "POST",
      body: JSON.stringify({ lines: [{ productId: "p-100", quantity: 1 }], code: "SPRING20" }),
    });
    assert.equal(res.status, 422);
    assert.match(((await res.json()) as { message: string }).message, /expired/);
  });
});

test("production pages say they are a demonstration", async () => {
  await withServer("production", async (base) => {
    assert.match(await (await fetch(`${base}/`)).text(), /Demonstration production/);
  });
  await withServer("test_site", async (base) => {
    assert.doesNotMatch(await (await fetch(`${base}/`)).text(), /Demonstration production/);
  });
});
