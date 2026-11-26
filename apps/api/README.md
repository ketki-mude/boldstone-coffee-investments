# @boldstone/api

The Boldstone backend: roasted-coffee shop (B2C), green-coffee lots (B2B), traceability, checkout,
subscriptions and inquiries.

**Stack:** NestJS 12 (ESM) on Fastify · Prisma 7.10 + PostgreSQL (`@prisma/adapter-pg`) · BullMQ + Redis · class-validator · OpenAPI.

## Run it locally

Postgres and Redis must be running. You can use Homebrew services, or `docker compose up -d` from the repo root.

```bash
# from the repo root
npm install
cp apps/api/.env.example apps/api/.env        # then edit DATABASE_URL
createdb boldstone                             # if the database doesn't exist yet

npm run prisma:migrate -w @boldstone/api       # create tables
npm run db:seed -w @boldstone/api              # load the placeholder coffees, lots, farms, trace records
npm run dev:api                                # http://localhost:4000/api/v1  ·  docs: http://localhost:4000/api/docs
```

| Script | What it does |
|---|---|
| `start:dev` | Watch mode (`nest start --watch`) |
| `build` / `start` | `prisma generate && nest build`, then `node dist/main.js` |
| `test` | Unit tests (Vitest): subscription dates, checkout rules and pricing, inquiry rules |
| `smoke` | Hits every endpoint of a running API, places a real order and checks the stock ledger |
| `prisma:migrate` / `prisma:deploy` | Create a new migration in development / apply migrations in production |
| `db:seed` | Load the sample data. Safe to re-run; opening stock is only added once |
| `db:reset` | Drop everything, re-migrate, re-seed (local only) |
| `jobs:subscriptions -- --date 2026-12-29` | Run the daily subscription job by hand, optionally "as of" a date |
| `payments:confirm -- PAY-BS-2611-0001` | Staff tool: mark a manual payment as received (until the back office exists) |

## Environment

| Variable | Example | Notes |
|---|---|---|
| `DATABASE_URL` | `postgresql://you@localhost:5432/boldstone?schema=public` | Required (not needed for `prisma generate`) |
| `REDIS_URL` | `redis://localhost:6379` | Optional. Without it the app still boots and the daily job is disabled; run it with `jobs:subscriptions`. |
| `PORT` | `4000` | |
| `WEB_ORIGIN` | `http://localhost:3000` | Comma-separated CORS allow-list |
| `PAYMENT_PROVIDER` | `manual` | Only `manual` for now. Flutterwave and Pesapal stubs are in `src/payments/gateway-stubs.ts`. |

## Endpoints (`/api/v1`)

Response bodies use the shared types in `packages/shared/src/types.ts`.

| Method | Path | Returns |
|---|---|---|
| GET | `/health` | `{ status, db, jobs, paymentProvider, time }` |
| GET | `/products` | `Product[]`, with `stock` taken from the inventory ledger |
| GET | `/products/:slug` | `Product` (404 if unknown) |
| GET | `/lots?species=&process=&status=` | `GreenLot[]`, sorted available → sold out |
| GET | `/lots/:code` | `GreenLot` |
| GET | `/regions` | `Region[]` |
| GET | `/farms`, `/farms/:id` | `Farm[]`, `Farm` |
| GET | `/trace/:code` | `TraceRecord` (QR "trace your bag") |
| POST | `/checkout` | body `CheckoutRequest` → 201 `OrderConfirmation`; 400 invalid cart; 409 not enough stock |
| POST | `/inquiries` | body `InquiryRequest` → 201 `InquiryConfirmation`; 409 if the lot is sold out or contracted |
| POST | `/payments/webhooks/:provider` | Gateway callbacks (the manual provider rejects them) |

The OpenAPI spec is at `/api/docs` (UI) and `/api/docs-json`.

## How it works

**Stock is a ledger.** Each change is a row in `InventoryMovement`, and available stock is `SUM(delta)`.

| Reason | Delta | When |
|---|---|---|
| `RECEIVED` | + | Stock added (seed or new roast) |
| `RESERVED` | − | Order placed |
| `RELEASED` + `SOLD` | net 0 | Paid: the hold becomes a sale |
| `RELEASED` | + | Order cancelled |
| `ADJUSTED` | ± | Stock counts |

Checkout locks the variant rows (`SELECT … FOR UPDATE`), so two people can't buy the last bag.

**Checkout** (`src/orders`):
1. Validates the input.
2. Re-prices on the server with the shared `priceCart`. Prices from the browser are never trusted.
3. In one transaction: upserts the customer, creates the order and its lines, reserves stock, creates the subscriptions, and writes the audit log.
4. Starts the payment *after* the commit, so a slow gateway never holds locks. If the provider fails, the order is cancelled and the stock released.

**Payments** (`src/payments`): everything goes through the `PaymentProvider` interface. An order becomes `paid` only through `PaymentsService.confirm()`, which is reached from a verified gateway webhook or a staff confirmation.

**Subscriptions** (`src/subscriptions`):
- Renewals are charged 2 days before the end of the month, and a reminder goes out 3 days before that.
- The date rules are pure functions in `schedule.ts` and are unit-tested.
- A BullMQ job runs daily at 06:00 Africa/Kampala. It is idempotent: each `(subscription, chargeOn)` cycle is processed once, and missed days are caught up.

**Audit** (`AuditLog`): every write records who made it: `HUMAN` (customer, buyer, staff), `AGENT` or `SYSTEM`.

**Agent-ready:** business rules live in plain services and pure functions (`checkout.rules.ts`, `inquiry.rules.ts`, `schedule.ts`). Future AI agents can call them as tools under an `AGENT` actor.

## Layout

```
src/
  main.ts, app.module.ts
  prisma/         PrismaService (pg driver adapter)
  common/         dates (East Africa Time), enum mapping, numbering (BS-2611-0001), actors
  audit/          AuditService
  notifications/  stub sender (logs) — email/SMS/WhatsApp later
  inventory/      stock ledger
  catalog/        products + mapper
  origins/        regions, farms
  lots/           green coffee lots
  trace/          QR trace records
  orders/         checkout (dto, pure rules, service)
  payments/       provider interface, manual provider, gateway stubs, webhook
  subscriptions/  schedule rules, daily job, BullMQ worker
  inquiries/      B2B sample/quote requests
  health/
prisma/   schema.prisma, migrations/, seed.ts
scripts/  smoke.sh, run-subscriptions.ts, confirm-payment.ts
```
