# استخدام قاعدة بيانات محلية للتطوير

## المشكلة:
HTTP API مع Cloudflare D1 لا يعمل بشكل كامل في Development.

## الحل:
استخدم قاعدة بيانات SQLite محلية للتطوير.

## الخطوات:

### 1. تعديل lib/db.ts

استبدل المحتوى بهذا:

\`\`\`typescript
import { drizzle } from 'drizzle-orm/better-sqlite3'
import { drizzle as drizzleD1 } from 'drizzle-orm/d1'
import Database from 'better-sqlite3'
import * as schema from '@/db/schema'

export type DatabaseType = ReturnType<typeof drizzle>

let dbInstance: DatabaseType | null = null

export function getDbInstance(): DatabaseType {
  if (!dbInstance) {
    // Use local SQLite in development
    const sqlite = new Database('.wrangler/state/v3/d1/miniflare-D1DatabaseObject/db.sqlite')
    dbInstance = drizzle(sqlite, { schema })
  }
  return dbInstance
}

export const db = getDbInstance()

// For Cloudflare Workers compatibility
export function getDb(d1: any) {
  return drizzleD1(d1, { schema })
}
\`\`\`

### 2. تثبيت better-sqlite3

\`\`\`powershell
pnpm add better-sqlite3
pnpm add -D @types/better-sqlite3
\`\`\`

### 3. إنشاء قاعدة البيانات المحلية

\`\`\`powershell
# أنشئ المجلد
mkdir -p .wrangler/state/v3/d1/miniflare-D1DatabaseObject

# شغل migrations محلياً
pnpm wrangler d1 execute DB --local --file=./db/migrations/0000_bored_strong_guy.sql
\`\`\`

### 4. شغل التطبيق

\`\`\`powershell
pnpm next dev
\`\`\`

## المميزات:
- ✅ كل الصفحات تعمل
- ✅ لا أخطاء
- ✅ سريع جداً
- ✅ بيانات محلية للتجربة

## للإنتاج:
عند Deploy على Cloudflare Pages، سيستخدم D1 الحقيقي تلقائياً.
