# LipaPoint ERP - Enterprise Business Management System

Premium, multi-tenant Point of Sale system built for retail stores, restaurants, and bars.

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19
- **Styling:** Tailwind CSS v4, Shadcn-style components
- **Database:** Neon Serverless PostgreSQL
- **ORM:** Prisma
- **State:** Zustand
- **Charts:** Recharts

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL (Neon recommended)

### Setup

```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your Neon database URL

# Generate Prisma client
npx prisma generate

# Create the schema by applying the migrations
npx prisma migrate deploy

# Seed demo data (tenants, products, employees, payroll, assets, GL)
npm run db:seed

# Start development server
npm run dev
```

`prisma migrate deploy` is the only supported way to build the database.
`prisma db push` skips the migration history and leaves the database recorded as
"in sync" while `prisma/migrations` and a fresh environment disagree — the state
that previously made `migrate deploy` fail on an empty database.

Re-seeding is not idempotent: `npm run db:seed` truncates the tables first and
takes a while (it approves payroll runs per tenant). To add ERP sample data to a
tenant that already has employees without wiping anything, use
`npm run db:seed:erp` instead.

Open [http://localhost:3000](http://localhost:3000)

### Tests

```bash
npm test        # unit tests; the database-backed ones skip
npm run test:db # everything, against TEST_DATABASE_URL
```

`src/lib/db.ts` uses a plain `PrismaClient`, which reads `DATABASE_URL` — so the
database tests refuse to run from `TEST_DATABASE_URL` unless it differs from
`DATABASE_URL`. `npm run test:db` enforces that, applies the migrations to the
test database first (`DATABASE_URL=<test> npx prisma migrate deploy`), and runs
the files one at a time, because Neon's pooler refuses the connections that a
parallel run opens.

### Demo Access

Book a walkthrough at `/demo-request`.

Seeded demo tenants sign in at `/login`:

- Email: `owner+<slug>@lipapoint.co.ke` — e.g. `owner+demo-clinic@lipapoint.co.ke`
- Password: `password123`

`npx tsx prisma/seed.demo-tenants.ts` creates them for the `demo-*` slugs and
asserts their feature sets; see that file for the current slug list. Pass a slug
to seed just one, e.g. `npx tsx prisma/seed.demo-tenants.ts demo-clinic`.

`demo-clinic` is the healthcare vertical (a clinic, not a medical store): the
`HEALTHCARE` tenant type, a service catalogue for consultations/lab/procedures,
a dispensary with stock, patient records, today's appointments across every
status with six weeks of past visits behind them, and six weeks of dispensary
sales so the reports show trends instead of one flat afternoon. It bills at 0%
VAT, since a clinic's consultation fees are exempt and a 16% default would
inflate every receipt. Clinics get booking (`appointments`, `service-catalog`,
`queue-management`) on every `HEALTHCARE_PHARMACY` tier, the same entitlement
salons have. Staff logins:
`doctor+demo-clinic@lipapoint.co.ke` (MANAGER) and
`reception+demo-clinic@lipapoint.co.ke` (CASHIER).

## Project Structure

```
src/
├── app/
│   ├── [tenant]/          # Multi-tenant routes
│   │   ├── dashboard/     # Analytics & overview
│   │   ├── pos/           # Point of Sale register
│   │   ├── orders/        # Order management
│   │   ├── inventory/     # Product & stock management
│   │   ├── kitchen/       # Kitchen Display System (KDS)
│   │   └── settings/      # Subscription & config
│   ├── api/               # API routes
│   │   ├── auth/          # Authentication
│   │   ├── orders/        # Order CRUD + SSE stream
│   │   └── products/      # Product CRUD
│   └── login/             # Authentication page
├── components/
│   ├── ui/                # Reusable UI primitives
│   ├── pos/               # POS-specific components
│   └── dashboard/         # Dashboard charts & widgets
├── lib/                   # Utilities & database
├── store/                 # Zustand state stores
└── middleware.ts          # Auth & routing middleware
```

## Subscription Tiers

| Feature | Lite ($29/mo) | Pro ($79/mo) | Enterprise ($199/mo) |
|---------|:---:|:---:|:---:|
| Locations | 1 | 5 | Unlimited |
| Users | 3 | Unlimited | Unlimited |
| Analytics | Basic | Advanced | Custom |
| API Access | - | - | Full |
| Support | Email | Priority | Dedicated |

## Key Features

- **Multi-tenant architecture** with row-level data isolation
- **Offline-first POS** with IndexedDB persistence and background sync — free on every plan, with an offline write queue, automatic exactly-once replay and a built-in queue inspector
- **Real-time updates** via Server-Sent Events
- **Kitchen Display System** for restaurant order management
- **Advanced analytics** with revenue, category, and hourly breakdowns
- **M-Pesa integration** hooks for mobile payments
- **Atomic transactions** to prevent double inventory deductions
