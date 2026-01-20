# Database Setup - Quick Start Guide

## Current Error

```
Cannot read properties of null (reading 'prepare')
```

**This means:** The database tables don't exist yet. The application is trying to query the database, but there are no tables to query.

---

## Choose Your Solution (Pick ONE)

### 🟢 Solution 1: SQLite3 CLI (Easiest - 5 minutes)

**Best if:** You want the simplest solution

**Steps:**

1. **Install SQLite3:**
   ```powershell
   # Option A: Using Chocolatey
   choco install sqlite
   
   # Option B: Using Scoop
   scoop install sqlite
   
   # Option C: Manual download
   # Go to: https://www.sqlite.org/download.html
   # Download "sqlite-tools-win-x64"
   # Extract to project folder
   ```

2. **Run the setup script:**
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/setup-database-sqlite.ps1
   ```

3. **Restart your dev server:**
   ```powershell
   # Press Ctrl+C to stop the current server
   pnpm dev
   ```

---

### 🟡 Solution 2: Python (If you have Python)

**Best if:** You already have Python installed

**Steps:**

1. **Check if Python is installed:**
   ```powershell
   python --version
   ```

2. **Run the setup script:**
   ```powershell
   python scripts/setup-database.py
   ```

3. **Restart your dev server:**
   ```powershell
   # Press Ctrl+C to stop the current server
   pnpm dev
   ```

---

### 🔵 Solution 3: Manual Setup (Most Control)

**Best if:** You want to understand exactly what's happening

**Steps:**

1. **Download SQLite3:**
   - Go to: https://www.sqlite.org/download.html
   - Find "Precompiled Binaries for Windows"
   - Download "sqlite-tools-win-x64-xxxxxxx.zip"
   - Extract `sqlite3.exe` to your project folder

2. **Create the database directory:**
   ```powershell
   New-Item -ItemType Directory -Path ".wrangler\state\v3\d1\miniflare-D1DatabaseObject" -Force
   ```

3. **Open SQLite:**
   ```powershell
   .\sqlite3.exe .wrangler\state\v3\d1\miniflare-D1DatabaseObject\8e7cce4e-9b6f-4ae1-95cf-ef2f2f8aa117.sqlite
   ```

4. **Inside SQLite, run these commands:**
   ```sql
   .read db/migrations/0000_bored_strong_guy.sql
   .read db/views.sql
   .tables
   .exit
   ```

5. **Restart your dev server:**
   ```powershell
   # Press Ctrl+C to stop the current server
   pnpm dev
   ```

---

### 🟣 Solution 4: Remote Database (Cloud)

**Best if:** You want to use Cloudflare's cloud database instead of local

**Steps:**

1. **Update API Token permissions:**
   - Go to: https://dash.cloudflare.com/profile/api-tokens
   - Select your API token
   - Ensure these permissions are enabled:
     - Account > D1 > Edit ✅
     - Account > Workers Scripts > Edit ✅

2. **Apply migrations to remote database:**
   ```powershell
   npx wrangler@latest d1 migrations apply soft_cream_erbz --remote
   ```

3. **Restart your dev server:**
   ```powershell
   # Press Ctrl+C to stop the current server
   pnpm dev
   ```

---

## How to Verify Success

After completing any solution above:

1. **Refresh your browser** (http://localhost:3000)

2. **Check for errors:**
   - Open Developer Tools (F12)
   - Look at the Console tab
   - If you see NO errors about "prepare" or "database", you're good! ✅

3. **Expected result:**
   - The application should load without errors
   - You should be able to navigate to different pages
   - You should be able to create branches, products, etc.

---

## What Gets Created

After successful setup, you'll have **16 database tables**:

### Core Tables (5)
- ✅ branches - Store locations
- ✅ users - User accounts
- ✅ categories - Product categories
- ✅ products - Product catalog
- ✅ inventory_movements - All inventory transactions

### Operational Tables (7)
- ✅ inventory_daily_snapshots - Daily inventory counts
- ✅ documents - Purchase orders, transfers
- ✅ document_items - Document line items
- ✅ sales - Sales transactions
- ✅ sale_items - Sale line items
- ✅ cash_shifts - Cash register shifts
- ✅ shift_expenses - Shift expenses

### Management Tables (4)
- ✅ attendance - Employee attendance
- ✅ tasks - Task management
- ✅ notifications - User notifications
- ✅ audit_logs - Audit trail
- ✅ system_settings - App settings

---

## Troubleshooting

### Error: "sqlite3 is not recognized"
**Solution:** SQLite3 is not installed or not in PATH. Use Solution 1 to install it.

### Error: "python is not recognized"
**Solution:** Python is not installed. Use Solution 1 (SQLite3) or Solution 3 (Manual) instead.

### Error: "write EOF" from wrangler
**Solution:** This is a known wrangler bug. Don't use wrangler commands. Use Solution 1, 2, or 3 instead.

### Error: "The given account is not valid"
**Solution:** Your API token doesn't have the right permissions. Follow Solution 4 to update permissions.

### Still seeing "Cannot read properties of null"
**Solution:** The database wasn't created successfully. Try a different solution from above.

---

## Need More Help?

See these detailed guides:

- **Arabic Guide:** `NEXT_STEPS_AR.md` - Complete guide in Arabic
- **Detailed Setup:** `CLOUDFLARE_SETUP_AR.md` - Comprehensive Arabic documentation
- **Technical Report:** `DATABASE_SETUP_STATUS.md` - Technical details in English
- **Quick Reference:** `QUICK_FIX_AR.md` - Quick fixes in Arabic

---

## Recommended Solution

**We recommend Solution 1 (SQLite3)** because:
- ✅ Fastest to set up (5 minutes)
- ✅ Most reliable
- ✅ Works on all Windows systems
- ✅ No programming knowledge needed

---

## After Database Setup

Once the database is working:

1. **Sign in** using Clerk authentication
2. **Create a branch** (your first location)
3. **Add products** to your inventory
4. **Test the system** by creating inventory movements
5. **Explore features** like sales, shifts, and reports

---

**Time Required:** 5-10 minutes
**Difficulty:** Easy

Choose your solution above and get started! 🚀
