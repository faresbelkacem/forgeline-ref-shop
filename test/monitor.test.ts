import { test } from "node:test";
import assert from "node:assert/strict";
import * as Sentry from "@sentry/node";
import { initMonitor, monitorConfigFromEnv, captureError, flushMonitor } from "../src/monitor.ts";

const SHA = "a41e9d7c0b3f58126d4e7a90b1c2d3e4f5a6b7c8";

test("config reads environment and rejects a short SHA", () => {
  const c = monitorConfigFromEnv({ SENTRY_DSN: "https://k@o0.ingest.example/1", APP_ENVIRONMENT: "test_site", GIT_SHA: SHA });
  assert.equal(c.environment, "test_site");
  assert.equal(c.release, SHA);
  assert.throws(() => monitorConfigFromEnv({ GIT_SHA: "a41e9d7" }), /40-character/);
  assert.equal(initMonitor(monitorConfigFromEnv({})), false);
});

test("an error event carries environment and the full commit SHA as release", async () => {
  const events: unknown[] = [];
  const transport = () => ({
    send: async (envelope: unknown) => {
      events.push(envelope);
      return {};
    },
    flush: async () => true,
  });
  const on = initMonitor(
    monitorConfigFromEnv({ SENTRY_DSN: "https://k@o0.ingest.example/1", APP_ENVIRONMENT: "test_site", GIT_SHA: SHA }),
    transport as never,
  );
  assert.equal(on, true);
  captureError(new Error("boom"));
  await flushMonitor(1000);
  const json = JSON.stringify(events);
  assert.match(json, /"environment":"test_site"/);
  assert.match(json, new RegExp(`"release":"${SHA}"`));
  await Sentry.close(1000);
});
