# forgeline-ref-shop

Forgeline reference repository: a small shop (Node 26.13.1, TypeScript 7.0.2). Product list, cart with a total, discount codes with an expiry date. Seed for the GitHub repository `forgeline-ref-shop` (published in E0.S12).

Stored commands are in `forgeline.json`: `["npm","ci"]`, `["npm","test"]`, `["npm","run","lint"]`, `["npm","start"]` (port 3000, `GET /health`).

## Routes

`GET /`, `GET /health`, `GET /products`, `POST /cart/total` with `{"lines":[{"productId":"p-100","quantity":1}],"code":"WELCOME10"}`. `GET /debug/boom` throws on purpose, only when `ENABLE_DEBUG_ERRORS=1` (test site only).

## Configuration (environment)

`PORT`, `HOST`, `APP_ENVIRONMENT` (`test_site` or `production`), `GIT_SHA` (full 40-character SHA, becomes the error-monitor `release`), `SENTRY_DSN` (never in the repository: an environment secret of `test_site` and `production`; monitor stays off without it).

## Section 11.8 checklist

- [x] Stored commands work in a clean copy: `scripts/e2e-clean-container.sh` (runs all four in a fresh `node:26.13.1` container, asserts exit codes; `npm start` must answer and stop on SIGTERM).
- [x] Pipeline for `forgeline/*` branches written: `.github/workflows/ci.yml`, `runs-on: [self-hosted, forgeline-guest]`, `permissions: contents: read`, no secrets, test and lint. Running it: pending E0.S8/E0.S12.
- [x] Test-site deploy written: `deploy-test-site.yml` (push to `main`, job in environment `test_site`, `compose.test-site.yml`). GitHub deployment record: pending E0.S8/E0.S12.
- [x] Production deploy written: `deploy-production.yml` (tags `forgeline-release-*`, job in environment `production`, refuses a commit not on `main`, `compose.production.yml`, pages say "Demonstration production"). Environment protection with deployment policy excluding `forgeline/*`, and tag run: pending E0.S8/E0.S12.
- [x] Error monitor: `@sentry/node`, `environment` from `APP_ENVIRONMENT`, `release` from `GIT_SHA`; tested offline with a fake transport (`test/monitor.test.ts`). Event from the real test site at a real commit: pending E0.S8/E0.S12.
- [ ] Branch protection on `main` (pull request and green checks, App cannot bypass): pending E0.S8/E0.S12 (GitHub setting).
- [ ] Runner registration with label `forgeline-guest`, environment secrets (`SENTRY_DSN`) and environment branch policies: pending E0.S8/E0.S12.

## Local checks

`npm ci && npm test && npm run lint`, then `scripts/e2e-clean-container.sh`. Compose stacks (ports on 127.0.0.1 only): `docker compose -p <name> -f compose.test-site.yml up -d --build --wait` (default port 8081), production on 8082.
