# Boldstone Coffee

The e-commerce platform for **www.boldstoneinvestments.com**: Boldstone's coffee from Fort Portal, Western Uganda.

| Business line | Where it lives |
|---|---|
| **B2C**: roasted beans & ground coffee, one-off or subscription | `/shop`, `/subscriptions`, `/checkout` |
| **B2B**: green coffee lots for roasters & importers | `/green-coffee` |
| **Later**: Boldstone Data — verification & reporting for coffee, cocoa… | built on the same farm/lot data |

Every bag is linked to its farm through the traceability chain **Farm → Green lot → Roast batch → Bag** (`/trace/<code>`).

## Repository

```
apps/
  web/        Next.js 16 (React 19, Tailwind 4) — the website, mobile-first
  api/        NestJS 12 + Prisma 7 + Postgres — catalog, stock ledger, orders,
              payments, subscriptions, lots, inquiries (see apps/api/README.md)
packages/
  shared/     Types, pricing & billing rules, sample data — used by web + api
docs/         Content taken from the reference site, decisions
```

## Run it locally

Requirements: Node 22+, Postgres 16 and Redis (Homebrew, or `docker compose up -d`).

```bash
npm install                 # installs all workspaces and builds packages/shared
npm run dev:web             # http://localhost:3000
npm run dev:api             # http://localhost:4000/api/v1
```

The website runs on its own with built-in sample data. To use the real API, set
`API_URL=http://localhost:4000/api/v1` in `apps/web/.env.local`.

## Going live

The live site runs on one AWS Lightsail server in Sydney, with Lightsail's managed Postgres and
Cloudflare in front. Step-by-step guide: [deploy/README.md](deploy/README.md). Every push to
`main` is built and tested by GitHub Actions, and can deploy automatically once switched on.

## Sample content

The coffee range, farm profiles and green lots are **placeholders** until the team
confirms them. They are flagged `isSample` and show a small "Sample" badge
(`NEXT_PUBLIC_SHOW_SAMPLE_BADGES=false` hides it). Replace them in the back office —
no code changes needed.

## Key business rules

- **Money** is stored as integers with a currency (`UGX` has no minor unit, `USD` uses cents).
- **Stock** is a ledger of movements (received, reserved, sold, adjusted), never a single overwritten number.
- **Subscriptions** are charged **2 days before month end**, with a reminder 3 days before that; coffee ships at the start of the next month.
- **Prices** are always recalculated on the server; the browser's totals are display-only.
- **Payments** sit behind a provider interface: manual mobile money / pay-on-delivery now, a gateway (e.g. Flutterwave or Pesapal) once company registration is complete.
