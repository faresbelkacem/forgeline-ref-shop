import http from "node:http";
import { products } from "./products.ts";
import { CartError, priceCart, type CartLine } from "./cart.ts";
import { captureError } from "./monitor.ts";

export interface ServerOptions {
  environment: string;
  release?: string | undefined;
  debugErrors: boolean;
  now: () => Date;
}

const money = (c: number) => `${(c / 100).toFixed(2)} EUR`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

function send(res: http.ServerResponse, status: number, body: unknown, type = "application/json"): void {
  res.writeHead(status, { "content-type": type });
  res.end(type === "application/json" ? JSON.stringify(body) : String(body));
}

async function readJson(req: http.IncomingMessage): Promise<unknown> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += (chunk as Buffer).length;
    if (size > 64_000) throw new CartError("too_large", "Request body too large.");
    chunks.push(chunk as Buffer);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new CartError("bad_json", "Body must be JSON.");
  }
}

export function createServer(opts: ServerOptions): http.Server {
  const isProduction = opts.environment === "production";
  const banner = isProduction
    ? `<p style="background:#fde68a;padding:8px"><strong>Demonstration production.</strong> This is not a real shop.</p>`
    : "";

  return http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "GET" && url.pathname === "/health") {
        return send(res, 200, { status: "ok", environment: opts.environment, release: opts.release ?? null });
      }
      if (req.method === "GET" && url.pathname === "/") {
        const items = products.map((p) => `<li>${esc(p.name)}: ${money(p.priceCents)}</li>`).join("");
        return send(
          res,
          200,
          `<!doctype html><html><head><meta charset="utf-8"><title>Forgeline shop</title></head><body>${banner}<h1>Forgeline shop</h1><p>Free delivery over 50 EUR</p><p>Environment: ${esc(opts.environment)}</p><ul>${items}</ul></body></html>`,
          "text/html; charset=utf-8",
        );
      }
      if (req.method === "GET" && url.pathname === "/products") return send(res, 200, products);
      if (req.method === "POST" && url.pathname === "/cart/total") {
        const body = (await readJson(req)) as { lines?: CartLine[]; code?: string };
        if (!Array.isArray(body.lines)) throw new CartError("bad_request", "lines must be a list.");
        return send(res, 200, priceCart(body.lines, body.code, opts.now()));
      }
      if (opts.debugErrors && url.pathname === "/debug/boom") {
        throw new Error("Deliberate test error from /debug/boom");
      }
      return send(res, 404, { error: "not_found" });
    } catch (e) {
      if (e instanceof CartError) return send(res, 422, { error: e.reason, message: e.message });
      captureError(e);
      return send(res, 500, { error: "internal" });
    }
  });
}
