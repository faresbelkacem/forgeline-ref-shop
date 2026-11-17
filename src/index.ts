import { createServer } from "./server.ts";
import { captureError, flushMonitor, initMonitor, monitorConfigFromEnv } from "./monitor.ts";

const config = monitorConfigFromEnv(process.env);
const monitorOn = initMonitor(config);
const port = Number(process.env["PORT"] ?? 3000);
const host = process.env["HOST"] ?? "0.0.0.0";

const server = createServer({
  environment: config.environment,
  release: config.release,
  debugErrors: process.env["ENABLE_DEBUG_ERRORS"] === "1",
  now: () => new Date(),
});

process.on("uncaughtException", (e) => {
  captureError(e);
  void flushMonitor(2000).finally(() => process.exit(1));
});

server.listen(port, host, () => {
  console.log(`shop listening on ${host}:${port} environment=${config.environment} monitor=${monitorOn ? "on" : "off"}`);
});

const stop = () => {
  server.close(() => process.exit(0));
  server.closeAllConnections();
};
process.on("SIGTERM", stop);
process.on("SIGINT", stop);
