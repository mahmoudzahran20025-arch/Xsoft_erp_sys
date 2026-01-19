# 🚀 دليل التطبيق الكامل

## نظام إدارة المخزون والعمليات - Cloudflare Stack

---

## 📑 جدول المحتويات

1. [نظرة عامة على المشروع](#overview)
2. [Technology Stack](#tech-stack)
3. [Project Structure](#project-structure)
4. [Database Setup (Cloudflare D1)](#database-setup)
5. [Authentication Setup](#auth-setup)
6. [Development Workflow](#dev-workflow)
7. [Code Standards](#code-standards)
8. [AI Agent Context Prompt](#ai-prompt)
9. [Quick Start Commands](#quick-start)

---

<a name="overview"></a>

## 🎯 نظرة عامة على المشروع

### المشكلة التي نحلها

إدارة المخزون والعمليات اليومية للفروع تعتمد على Excel Sheets غير مترابطة مع:

- ❌ إدخال يدوي متكرر وعرضة للأخطاء
- ❌ غياب الرقابة الفورية على الانحرافات
- ❌ صعوبة تتبع المسؤوليات

### الحل

نظام ERP مصغر بفلسفة **Google Sheets في السهولة، Database في القوة**:

- ✅ Grid-based UI مألوفة للمستخدمين
- ✅ حسابات تلقائية وتنبيهات فورية
- ✅ Approval workflows محكمة
- ✅ Audit trail كامل لكل عملية

### Core Principles

```yaml
Single Source of Truth:
  - Current Balance = SUM(inventory_movements)
  - لا نخزن الأرقام المحسوبة إلا كـ immutable snapshots

Approval-Based Changes:
  - Draft → Review → Approve → Post → Lock
  - لا تعديل بعد Approve، لا حذف بعد Post

Audit Everything:
  - Who? What? When? Why? Reference?
  - كل حركة مسجلة ومؤرخة

Google Sheets UX:
  - Grid layout، Auto-calculations، Conditional formatting
  - Frozen headers، Dropdowns، Read-only computed cells
```

---

<a name="tech-stack"></a>

## 🛠️ Technology Stack

### Frontend

```yaml
Framework: Next.js 14 (App Router)
Language: TypeScript (strict mode)
Styling: Tailwind CSS
UI Components: Shadcn/ui
Data Tables: Tanstack Table (virtual scrolling)
Forms: React Hook Form + Zod validation
State: Zustand
Charts: Recharts
Icons: Lucide React
```

### Backend & Infrastructure

```yaml
Database: Cloudflare D1 (SQLite at edge)
API: Next.js API Routes + Server Actions
Authentication: Clerk
File Storage: Cloudflare R2
Deployment: Cloudflare Pages
Edge Runtime: Cloudflare Workers
```

### Developer Tools

```yaml
Package Manager: pnpm
Linting: ESLint + Prettier
Type Checking: TypeScript strict
Database Migrations: Drizzle ORM
Testing: Vitest + Playwright
```

---

<a name="project-structure"></a>

## 📁 Project Structure

```
inventory-erp/
├── src/
│   ├── app/                          # Next.js App Router
│   │   ├── (auth)/                   # Auth routes (login, register)
│   │   │   ├── login/
│   │   │   └── layout.tsx
│   │   │
│   │   ├── (dashboard)/              # Protected dashboard routes
│   │   │   ├── layout.tsx            # Dashboard layout (sidebar, header)
│   │   │   ├── page.tsx              # Dashboard home
│   │   │   │
│   │   │   ├── inventory/            # Inventory module
│   │   │   │   ├── daily/            # Daily counting
│   │   │   │   ├── movements/        # Movement history
│   │   │   │   └── products/         # Product management
│   │   │   │
│   │   │   ├── sales/                # Sales module
│   │   │   │   ├── pos/              # Point of sale
│   │   │   │   └── reports/          # Sales reports
│   │   │   │
│   │   │   ├── cash/                 # Cash management
│   │   │   │   ├── shifts/           # Shift opening/closing
│   │   │   │   └── closure/          # Daily closure
│   │   │   │
│   │   │   ├── documents/            # Documents (transfers, returns)
│   │   │   │   ├── transfer/
│   │   │   │   ├── return/
│   │   │   │   └── waste/
│   │   │   │
│   │   │   ├── attendance/           # Employee attendance
│   │   │   ├── tasks/                # Task management
│   │   │   │
│   │   │   ├── reports/              # Analytics & Reports
│   │   │   │   ├── inventory/
│   │   │   │   ├── financial/
│   │   │   │   └── performance/
│   │   │   │
│   │   │   └── settings/             # System settings
│   │   │       ├── users/
│   │   │       ├── branches/
│   │   │       └── products/
│   │   │
│   │   └── api/                      # API routes
│   │       ├── inventory/
│   │       ├── sales/
│   │       └── auth/
│   │
│   ├── components/                   # React components
│   │   ├── ui/                       # Shadcn base components
│   │   │   ├── button.tsx
│   │   │   ├── input.tsx
│   │   │   ├── table.tsx
│   │   │   └── ...
│   │   │
│   │   ├── sheets/                   # Grid/Sheet components
│   │   │   ├── inventory-grid.tsx
│   │   │   ├── editable-cell.tsx
│   │   │   ├── auto-cell.tsx
│   │   │   └── grid-header.tsx
│   │   │
│   │   ├── forms/                    # Form components
│   │   │   ├── document-wizard.tsx
│   │   │   ├── product-form.tsx
│   │   │   └── shift-closure-form.tsx
│   │   │
│   │   ├── charts/                   # Chart components
│   │   │   ├── sales-chart.tsx
│   │   │   ├── variance-chart.tsx
│   │   │   └── kpi-card.tsx
│   │   │
│   │   └── layout/                   # Layout components
│   │       ├── sidebar.tsx
│   │       ├── header.tsx
│   │       └── breadcrumbs.tsx
│   │
│   ├── lib/                          # Utilities & configurations
│   │   ├── db/                       # Database client & queries
│   │   │   ├── client.ts             # D1 client setup
│   │   │   ├── schema.ts             # Drizzle schema
│   │   │   └── queries/              # Reusable queries
│   │   │       ├── inventory.ts
│   │   │       ├── sales.ts
│   │   │       └── users.ts
│   │   │
│   │   ├── validations/              # Zod schemas
│   │   │   ├── inventory.ts
│   │   │   ├── sales.ts
│   │   │   └── auth.ts
│   │   │
│   │   ├── utils/                    # Helper functions
│   │   │   ├── calculations.ts       # Business calculations
│   │   │   ├── formatters.ts         # Date/number formatting
│   │   │   └── validators.ts         # Custom validators
│   │   │
│   │   ├── hooks/                    # Custom React hooks
│   │   │   ├── use-inventory.ts
│   │   │   ├── use-permissions.ts
│   │   │   └── use-current-user.ts
│   │   │
│   │   └── constants/                # Constants & enums
│   │       ├── roles.ts
│   │       ├── statuses.ts
│   │       └── thresholds.ts
│   │
│   ├── types/                        # TypeScript types
│   │   ├── database.ts               # DB types (generated)
│   │   ├── api.ts                    # API types
│   │   └── components.ts             # Component prop types
│   │
│   └── styles/                       # Global styles
│       └── globals.css
│
├── public/                           # Static assets
├── drizzle/                          # Drizzle migrations
│   └── migrations/
│
├── scripts/                          # Utility scripts
│   ├── seed.ts                       # Seed database
│   └── migrate.ts                    # Run migrations
│
├── .env.local                        # Local environment variables
├── .env.example                      # Example env file
├── wrangler.toml                     # Cloudflare config
├── drizzle.config.ts                 # Drizzle config
├── next.config.js                    # Next.js config
├── tailwind.config.ts                # Tailwind config
├── tsconfig.json                     # TypeScript config
└── package.json
```

---

<a name="database-setup"></a>

## 🗄️ Database Setup (Cloudflare D1)

### Schema Overview

```typescript
// Core Tables (40+ total)

// Authentication & Access
;-branches - // الفروع
  roles - // الأدوار (Admin, Manager, Cashier, Staff)
  users - // المستخدمين
  // Products
  categories - // الفئات
  products - // المنتجات
  product_metadata - // بيانات إضافية للمنتجات
  // Inventory (Single Source of Truth)
  inventory_movements - // كل حركة مخزون
  inventory_daily_snapshots - // الجرد اليومي (immutable)
  current_inventory_balances - // VIEW محسوبة
  // Documents
  documents - // الأذونات (transfer, return, waste)
  document_items - // أصناف الأذونات
  // Sales & Cash
  sales - // المبيعات
  cash_shifts - // الشيفتات
  shift_expenses - // مصروفات الشيفت
  // People Management
  attendance - // الحضور والانصراف
  tasks - // المهام
  employee_points - // نقاط الأداء
  // System
  notifications - // الإشعارات
  audit_logs - // سجل التدقيق
  system_settings // إعدادات النظام
```

### D1 Database Creation

```bash
# 1. Create D1 database
wrangler d1 create inventory-erp-db

# Output will give you database ID
# Add to wrangler.toml:
[[d1_databases]]
binding = "DB"
database_name = "inventory-erp-db"
database_id = "YOUR_DATABASE_ID"

# 2. Setup Drizzle
pnpm add drizzle-orm
pnpm add -D drizzle-kit

# 3. Create schema file
# src/lib/db/schema.ts (see full schema below)

# 4. Generate migrations
pnpm drizzle-kit generate:sqlite

# 5. Apply migrations to D1
wrangler d1 execute inventory-erp-db --local --file=./drizzle/migrations/0000_initial.sql
wrangler d1 execute inventory-erp-db --remote --file=./drizzle/migrations/0000_initial.sql
```

### Drizzle Schema Example

```typescript
// src/lib/db/schema.ts
import { sql } from 'drizzle-orm'
import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core'

// Branches
export const branches = sqliteTable('branches', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  status: text('status').notNull().default('active'),
  created_at: integer('created_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
  updated_at: integer('updated_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
})

// Products
export const products = sqliteTable('products', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  code: text('code').notNull().unique(),
  name: text('name').notNull(),
  category_id: text('category_id').references(() => categories.id),
  product_type: text('product_type').notNull().default('physical'),
  unit: text('unit').notNull(),
  cost_price: real('cost_price').notNull().default(0),
  selling_price: real('selling_price').notNull().default(0),
  reorder_point: real('reorder_point').default(0),
  tracking_method: text('tracking_method').notNull().default('perpetual'),
  active: integer('active', { mode: 'boolean' }).notNull().default(true),
  created_at: integer('created_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
  updated_at: integer('updated_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
})

// Inventory Movements (Single Source of Truth)
export const inventoryMovements = sqliteTable('inventory_movements', {
  id: text('id')
    .primaryKey()
    .$defaultFn(() => crypto.randomUUID()),
  product_id: text('product_id')
    .notNull()
    .references(() => products.id),
  branch_id: text('branch_id')
    .notNull()
    .references(() => branches.id),
  movement_type: text('movement_type').notNull(),
  quantity: real('quantity').notNull(),
  reference_type: text('reference_type'),
  reference_id: text('reference_id'),
  created_by: text('created_by')
    .notNull()
    .references(() => users.id),
  notes: text('notes'),
  created_at: integer('created_at', { mode: 'timestamp' }).$defaultFn(
    () => new Date()
  ),
})

// ... (rest of schema - see full PRD document)
```

---

<a name="auth-setup"></a>

## 🔐 Authentication Setup (Clerk)

### Installation

```bash
pnpm add @clerk/nextjs
```

### Environment Variables

```bash
# .env.local
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

NEXT_PUBLIC_CLERK_SIGN_IN_URL=/login
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/register
NEXT_PUBLIC_CLERK_AFTER_SIGN_IN_URL=/dashboard
NEXT_PUBLIC_CLERK_AFTER_SIGN_UP_URL=/dashboard
```

### Middleware Setup

```typescript
// middleware.ts
import { authMiddleware } from '@clerk/nextjs'

export default authMiddleware({
  publicRoutes: ['/', '/login', '/register'],
  ignoredRoutes: ['/api/webhook'],
})

export const config = {
  matcher: ['/((?!.+\\.[\\w]+$|_next).*)', '/', '/(api|trpc)(.*)'],
}
```

### User Sync with Database

```typescript
// app/api/webhooks/clerk/route.ts
import { Webhook } from 'svix'
import { headers } from 'next/headers'
import { db } from '@/lib/db/client'
import { users } from '@/lib/db/schema'

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET
  const headerPayload = headers()
  const svix_id = headerPayload.get('svix-id')
  const svix_timestamp = headerPayload.get('svix-timestamp')
  const svix_signature = headerPayload.get('svix-signature')

  const body = await req.json()

  const wh = new Webhook(WEBHOOK_SECRET)
  const evt = wh.verify(body, {
    'svix-id': svix_id!,
    'svix-timestamp': svix_timestamp!,
    'svix-signature': svix_signature!,
  })

  const { id, email_addresses, first_name, last_name } = evt.data

  // Sync user to database
  await db.insert(users).values({
    id,
    email: email_addresses[0].email_address,
    full_name: `${first_name} ${last_name}`,
    // ... other fields
  })

  return new Response('', { status: 200 })
}
```

---

<a name="dev-workflow"></a>

## 💻 Development Workflow

### Initial Setup

```bash
# 1. Clone & Install
git clone <repo-url>
cd inventory-erp
pnpm install

# 2. Setup environment
cp .env.example .env.local
# Fill in your credentials

# 3. Setup database
pnpm db:generate     # Generate migrations
pnpm db:migrate:local  # Apply to local D1
pnpm db:seed         # Seed initial data

# 4. Run development server
pnpm dev
```

### Daily Development

```bash
# Start dev server with local D1
pnpm dev

# Run type checking
pnpm type-check

# Run linting
pnpm lint

# Format code
pnpm format

# Build for production
pnpm build
```

### Database Commands

```bash
# Generate migration
pnpm db:generate

# Apply migration locally
pnpm db:migrate:local

# Apply migration to production
pnpm db:migrate:prod

# Seed database
pnpm db:seed

# Studio (view data)
pnpm drizzle-kit studio
```

---

<a name="code-standards"></a>

## 📏 Code Standards

### TypeScript Conventions

```typescript
// ✅ Good: Strict typing
interface InventorySnapshot {
  id: string;
  product_id: string;
  morning_count: number;
  evening_count: number;
  variance: number;
  status: 'draft' | 'approved' | 'locked';
}

// ❌ Bad: Using 'any'
function processSnapshot(data: any) { ... }

// ✅ Good: Type guards
function isApproved(snapshot: InventorySnapshot): boolean {
  return snapshot.status === 'approved';
}
```

### Component Structure

```typescript
// ✅ Good: Props interface + default export
interface InventoryGridProps {
  date: Date;
  branch_id: string;
  onApprove?: (snapshot_id: string) => void;
}

export default function InventoryGrid({
  date,
  branch_id,
  onApprove
}: InventoryGridProps) {
  // Component logic
}

// ❌ Bad: No props interface
export default function InventoryGrid(props) { ... }
```

### Server Actions

```typescript
// src/app/actions/inventory.ts
'use server'

import { auth } from '@clerk/nextjs'
import { db } from '@/lib/db/client'
import { inventorySnapshots } from '@/lib/db/schema'
import { revalidatePath } from 'next/cache'

export async function approveSnapshot(snapshot_id: string) {
  const { userId } = auth()

  if (!userId) {
    return { success: false, error: 'Unauthorized' }
  }

  try {
    await db
      .update(inventorySnapshots)
      .set({
        status: 'approved',
        approved_by: userId,
        approved_at: new Date(),
      })
      .where(eq(inventorySnapshots.id, snapshot_id))

    revalidatePath('/dashboard/inventory')

    return { success: true }
  } catch (error) {
    return { success: false, error: 'Failed to approve' }
  }
}
```

### Validation with Zod

```typescript
// src/lib/validations/inventory.ts
import { z } from 'zod'

export const dailySnapshotSchema = z
  .object({
    product_id: z.string().uuid(),
    branch_id: z.string().uuid(),
    snapshot_date: z.date(),
    morning_count: z.number().min(0),
    evening_count: z.number().min(0),
    notes: z.string().optional(),
  })
  .refine(
    (data) => {
      const variance = Math.abs(data.evening_count - data.morning_count)
      if (variance > 2) {
        return !!data.notes // Notes required for high variance
      }
      return true
    },
    {
      message: 'ملاحظات إلزامية عند وجود انحراف > 2',
      path: ['notes'],
    }
  )
```

---

<a name="ai-prompt"></a>

## 🤖 AI Agent Context Prompt

````markdown
# System Context للـ AI Development Agent

أنت مطور خبير متخصص في بناء نظام ERP لإدارة المخزون والعمليات باستخدام:

- **Next.js 14** (App Router)
- **TypeScript** (strict mode)
- **Cloudflare D1** (SQLite at edge)
- **Clerk** (Authentication)
- **Tailwind + Shadcn/ui**

## المشروع

نظام ERP مصغر لإدارة فروع مطاعم بفلسفة "Google Sheets في السهولة، Database في القوة".

## القواعد الصارمة (NON-NEGOTIABLE)

### 1. Database Architecture

```typescript
// ✅ Single Source of Truth
Current Balance = SUM(inventory_movements)
// محسوبة on-the-fly أو stored كـ snapshot immutable

// ❌ NEVER store computed values as regular columns
// ❌ NEVER modify approved/locked records
// ❌ NEVER hard delete (soft delete only with deleted_at)
```
````

### 2. Business Logic Rules

```typescript
// Variance handling
if (Math.abs(variance) > 2) {
  // ملاحظات إلزامية
  notesRequired = true;
}

// Approval workflow
Draft → Review → Approve → Post → Lock
// لا تعديل بعد Approve

// Stock validation before transfer
if (available_stock < requested_quantity) {
  throw new Error('مخزون غير كافٍ');
}
```

### 3. UI/UX Patterns

```typescript
// Grid cells types
const cellTypes = {
  readonly: { bg: '#f9fafb', cursor: 'not-allowed' },
  editable: { bg: '#ffffff', border: '1px solid #e5e7eb' },
  auto: { bg: '#fef3c7', cursor: 'not-allowed', fontStyle: 'italic' },
  error: { border: '2px solid #dc2626' },
}

// Conditional formatting
if (variance_percentage > 5) return 'critical' // red
if (variance_percentage > 2) return 'warning' // orange
return 'success' // green
```

### 4. Code Quality Requirements

```typescript
// ✅ MUST HAVE
- TypeScript types for everything
- Zod validation for all forms
- Error boundaries for async operations
- Loading states for all data fetching
- Accessibility (ARIA labels, keyboard nav)

// ❌ NEVER
- Use 'any' type
- Skip validation
- Ignore error handling
- Hardcode values that should be configurable
```

## Response Format

عند طلب feature جديدة، قدّم:

1. **TypeScript Types**

```typescript
interface YourFeatureProps {
  // ...
}
```

2. **Zod Validation**

```typescript
const schema = z.object({
  // ...
})
```

3. **Component Code** (كامل، لا placeholders)

```typescript
export default function YourFeature({ ... }: YourFeatureProps) {
  // Full implementation
}
```

4. **Server Action** (if needed)

```typescript
'use server'
export async function yourAction() {
  // ...
}
```

5. **تعليقات بالعربية** للـ business logic

```typescript
// التحقق من وجود مخزون كافٍ قبل التحويل
if (currentStock < requestedQuantity) {
  // ...
}
```

## مثال على طلب صحيح

"أنشئ صفحة Daily Inventory Grid:

- عرض جميع المنتجات للفرع الحالي
- الأعمدة: product_name, morning_count (editable), evening_count (editable), variance (auto), notes
- الأعمدة المحسوبة بلون أصفر فاتح
- عند variance > 2% → حقل notes إلزامي + border أحمر
- زر Approve يظهر فقط للـ Manager role
- استخدم Tanstack Table مع virtual scrolling
- Zod validation كاملة"

## مثال على طلب خاطئ

❌ "اعمل صفحة inventory"
→ غير واضح: أي نوع؟ daily count؟ movements؟ products؟

❌ "خزّن current_balance في جدول"
→ مخالف: Single Source of Truth = inventory_movements فقط

## Database Schema Reference

الرجوع للـ PRD الكامل للـ schema، لكن تذكر:

- `inventory_movements` = المصدر الوحيد للحقيقة
- `inventory_daily_snapshots` = immutable physical counts
- `current_inventory_balances` = VIEW محسوبة

## Security Rules

```typescript
// Row Level Security (RLS) logic
const canAccess = (user, resource) => {
  if (user.role === 'Admin') return true
  if (resource.branch_id === user.branch_id) return true
  return false
}

// Cashier can only see own shifts
if (user.role === 'Cashier' && shift.cashier_id !== user.id) {
  throw new Error('Unauthorized')
}
```

هل فهمت السياق؟ ابدأ بـ: **"مفهوم، جاهز للتطوير 🚀"**

````

---

<a name="quick-start"></a>
## ⚡ Quick Start Commands

```bash
# Create new Next.js project
pnpm create next-app@latest inventory-erp --typescript --tailwind --app --src-dir

# Install dependencies
pnpm add @clerk/nextjs drizzle-orm
pnpm add -D drizzle-kit wrangler

# Install Shadcn
pnpm dlx shadcn-ui@latest init
pnpm dlx shadcn-ui@latest add button input table form

# Install additional libraries
pnpm add @tanstack/react-table react-hook-form zod @hookform/resolvers
pnpm add zustand recharts lucide-react date-fns

# Setup Cloudflare D1
wrangler d1 create inventory-erp-db

# Setup environment
cp .env.example .env.local

# Generate and run migrations
pnpm db:generate
pnpm db:migrate:local

# Start development
pnpm dev
````

---

## 📝 Development Checklist

### Before Starting Development

- [ ] Read full PRD document
- [ ] Understand Single Source of Truth principle
- [ ] Review database schema
- [ ] Understand approval workflows
- [ ] Set up local environment

### For Each Feature

- [ ] Define TypeScript types
- [ ] Create Zod validation schema
- [ ] Implement UI component
- [ ] Create server action
- [ ] Add error handling
- [ ] Add loading states
- [ ] Test edge cases
- [ ] Add Arabic comments for business logic

### Before Committing

- [ ] Run `pnpm type-check`
- [ ] Run `pnpm lint`
- [ ] Test in browser
- [ ] Check mobile responsive
- [ ] Verify accessibility

---

## 🎓 Key Concepts to Remember

### Single Source of Truth

```typescript
// ✅ Good
const balance = await db
  .select({ total: sum(inventoryMovements.quantity) })
  .from(inventoryMovements)
  .where(eq(inventoryMovements.product_id, productId))

// ❌ Bad - storing computed value
await db.insert(inventoryBalances).values({
  product_id: productId,
  current_balance: computedBalance, // NEVER do this
})
```

### Immutable Snapshots

```typescript
// Daily snapshot = photo at end of day (NEVER edited)
const snapshot = await db.insert(inventoryDailySnapshots).values({
  evening_count: physicalCount,
  system_closing: systemCalculated,
  variance: physicalCount - systemCalculated,
  status: 'draft',
})

// After approval, status changes but data stays same
await db
  .update(inventoryDailySnapshots)
  .set({ status: 'locked' }) // Only status changes
  .where(eq(inventoryDailySnapshots.id, snapshotId))
```

### Approval Workflow

```typescript
// Multi-step workflow
enum DocumentStatus {
  DRAFT = 'draft',
  PENDING = 'pending',
  APPROVED = 'approved',
  POSTED = 'posted',
  LOCKED = 'locked',
}

// Transition rules
const canEdit = (doc: Document) => {
  return doc.status === 'draft' // Only draft can be edited
}

const canApprove = (doc: Document, user: User) => {
  return doc.status === 'pending' && user.role === 'Manager'
}
```

---

## 📚 Resources

### Documentation

- [Next.js 14 Docs](https://nextjs.org/docs)
- [Cloudflare D1 Docs](https://developers.cloudflare.com/d1/)
- [Drizzle ORM](https://orm.drizzle.team/docs/overview)
- [Clerk Auth](https://clerk.com/docs)
- [Shadcn/ui](https://ui.shadcn.com/)
- [Tanstack Table](https://tanstack.com/table/latest)

### Full Project PRD

- انظر المستندات المرفقة للـ:
  - Complete Database Schema
  - UI/UX Guidelines
  - Workflows
  - Business Rules

---

## ✅ Ready to Start?
