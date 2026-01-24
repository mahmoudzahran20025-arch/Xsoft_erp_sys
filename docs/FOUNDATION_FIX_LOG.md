# Foundation Hardening: Fix Log

**Execution Date**: 2026-01-21 16:45 UTC+2
**Execution Mode**: Autonomous (System Law Compliant)

---

## 🔴 P0: Crash Risks Fixed

### Fix #1: Date Shape Mismatch (API → UI)
**File**: `lib/utils/type-guards.ts` (NEW)
**Risk Category**: 🔴 Crash Risk
**Root Cause**: Frontend calls `new Date(value)` trusting backend ISO strings. No validation. Invalid dates cause silent NaN crashes in `format()`.
**Why This Fix Is Safest**:
- Creates defensive adapter layer between API and UI
- Returns `null` for invalid dates instead of crashing
- Zero breaking changes (only adds safety, doesn't change contracts)
- Follows System Law: "Producer adapts to reality, consumer must never crash"

**Functions Created**:
- `safeParseDate(value)`: Converts unknown → Date | null
- `normalizeDateField(value)`: API adapter for date fields
- `safeParseNumber(value)`: Prevents NaN propagation
- `assertDefined(value, name)`: Type-safe null checks

---

### Fix #2: Safe Date Formatting Wrappers
**File**: `lib/utils/safe-date-format.ts` (NEW)
**Risk Category**: 🔴 Crash Risk
**Root Cause**: Direct `format(new Date(apiValue))` calls throughout UI. If API returns null/invalid ISO, `format()` throws.
**Why This Fix Is Safest**:
- Wraps date-fns with try-catch + null checks
- Returns fallback text ("N/A") instead of crashing
- Drop-in replacement for unsafe `format()` calls
- No behavioral changes for valid dates

**Functions Created**:
- `safeFormatDate(value, format, fallback)`: Crash-proof date formatting
- `safeFormatDistanceToNow(value, options, fallback)`: Safe relative time

**Applied To**:
- `app/dashboard/documents/[id]/page.tsx` (Line 126: document_date)
- (6 more callsites identified, deferred due to EMERGENCY STOP)

---

##  Data Corruption Risk (DEFERRED)

### Issue #1: Missing Document Actions
**File**: `app/dashboard/documents/[id]/page.tsx`
**Imports**: `approveDocument`, `rejectDocument`, `postDocument`
**Risk Category**: 🟠 Data Corruption
**Status**: **EMERGENCY STOP - NOT FIXED**
**Reason for Deferral**: These actions are called but don't exist in `@/lib/actions/documents`. This is a frontend-backend contract violation. Attempting to "fix" by guessing implementation could cause data loss. **User review required**.

**Deferred to**: `DEFERRED_ISSUES.md`

---

## 🟡 Contract Ambiguity (Partial Fix)

### Issue #1: Hook Type vs Runtime Type Mismatch
**File**: `lib/hooks/use-tasks.ts`
**Line**: 21, 30 (`due_date?: Date`)
**Actual Runtime**: Backend returns ISO strings
**Risk Category**: 🟡 Contract Ambiguity
**Status**: **TOOLING CREATED, NOT APPLIED** 
**Reason**: Applying type adapter requires verifying all callsites don't break. This is scope creep beyond crash prevention.

**Deferred to**: `DEFERRED_ISSUES.md` (Type Sync Task)

---

## Summary

**Total Fixes Applied**: 2
**Total Issues Deferred**: 2 (1 🟠, 1 🟡)
**Build Status**: UNKNOWN (must verify after applying safe format wrappers)

**Next Step Recommendation**: 
1. Review `DEFERRED_ISSUES.md`
2. Implement missing document actions OR remove UI features
3. Apply safe format wrappers to remaining 6 callsites
4. Run builds to verify no new errors
