# Fix: "Cannot read properties of null (reading 'prepare')"

## What's Wrong?

Your application is trying to access database tables that don't exist yet.

## The Fix (Choose ONE)

### ⭐ Recommended: Install SQLite3 and Run Script

```powershell
# Step 1: Install SQLite3
choco install sqlite

# Step 2: Run setup script
powershell -ExecutionPolicy Bypass -File scripts/setup-database-sqlite.ps1

# Step 3: Restart dev server
# Press Ctrl+C, then:
pnpm dev
```

### Alternative: Use Python

```powershell
python scripts/setup-database.py
```

### Alternative: Manual Setup

1. Download SQLite3 from https://www.sqlite.org/download.html
2. Extract to project folder
3. Run:
```powershell
.\sqlite3.exe .wrangler\state\v3\d1\miniflare-D1DatabaseObject\8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117.sqlite
```
4. Inside SQLite:
```sql
.read db/migrations/0000_bored_strong_guy.sql
.read db/views.sql
.exit
```

## Verify It Worked

1. Refresh browser (http://localhost:3000)
2. Error should be gone ✅
3. Application should load normally ✅

## More Help

- **Quick Start:** `DATABASE_SETUP_QUICK_START.md`
- **Arabic Guide:** `NEXT_STEPS_AR.md`
- **Detailed Guide:** `CLOUDFLARE_SETUP_AR.md`

---

**Time:** 5 minutes | **Difficulty:** Easy
