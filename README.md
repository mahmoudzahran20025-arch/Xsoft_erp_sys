# Inventory ERP System

نظام إدارة المخزون والعمليات - Restaurant Branch Management System

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (Strict Mode)
- **Styling**: Tailwind CSS + Shadcn/ui
- **Database**: Cloudflare D1 (SQLite at Edge)
- **ORM**: Drizzle ORM
- **Authentication**: Clerk
- **State Management**: Zustand
- **Forms**: React Hook Form + Zod
- **Tables**: Tanstack Table
- **Charts**: Recharts
- **Testing**: Vitest + Playwright + fast-check
- **Deployment**: Cloudflare Pages

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm
- Cloudflare account
- Clerk account

### Installation

1. Install dependencies:

```bash
pnpm install
```

2. Copy environment variables:

```bash
cp .env.example .env.local
```

3. Configure your environment variables in `.env.local`

4. Run the development server:

```bash
pnpm dev
```

5. Open [http://localhost:3000](http://localhost:3000)

### Database Setup

1. Create a D1 database:

```bash
wrangler d1 create inventory-erp
```

2. Update `wrangler.toml` with your database ID

3. Generate migrations:

```bash
pnpm db:generate
```

4. Apply migrations:

```bash
pnpm db:migrate
```

## Available Scripts

- `pnpm dev` - Start development server
- `pnpm build` - Build for production
- `pnpm start` - Start production server
- `pnpm lint` - Run ESLint
- `pnpm format` - Format code with Prettier
- `pnpm test` - Run unit tests
- `pnpm test:watch` - Run tests in watch mode
- `pnpm test:e2e` - Run E2E tests
- `pnpm db:generate` - Generate database migrations
- `pnpm db:migrate` - Apply database migrations
- `pnpm db:studio` - Open Drizzle Studio

## Project Structure

```
├── app/                    # Next.js App Router
├── components/             # React components
│   ├── ui/                # Shadcn/ui components
│   └── ...
├── db/                    # Database
│   ├── schema.ts         # Drizzle schema
│   └── migrations/       # Database migrations
├── lib/                   # Utility functions
├── tests/                 # Tests
│   ├── unit/             # Unit tests
│   └── e2e/              # E2E tests
└── ...
```

## Features

- ✅ Multi-branch management
- ✅ Product catalog
- ✅ Inventory tracking (Single Source of Truth)
- ✅ Daily inventory snapshots
- ✅ Document management (transfers, returns, waste)
- ✅ Point of Sale (POS)
- ✅ Cash shift management
- ✅ Employee attendance
- ✅ Task management
- ✅ Notifications system
- ✅ Audit trail
- ✅ Reports and analytics
- ✅ Role-based access control

## License

Private - All rights reserved
