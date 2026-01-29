# Walkthrough - Data Fetching, Types & V2 Reconciliation

## 🎯 Objectives
- Implement defensive programming in data hooks to prevent "Query data cannot be undefined" errors.
- Resolve TypeScript errors in `employee-task-entries.ts` related to schema mismatch.
- Complete the "Documents V2" logic (Reconciliation, Threshold Rules, Closing).
- Refactor UI to support discrepancy management.
- Resolve lingering lint warnings and compile errors.
- **Emergency Recovery**: Restored lost documentation (`SCHEMA_OVERVIEW.md`, `task.md`) after accidental cleanup.

## 🛠️ Changes

### 1. Defensive Data Fetching (Hooks)
- **Files:** `use-documents.ts`, `use-branches.ts`, `use-inventory.ts`, `use-snapshots.ts`, `use-products.ts`, `use-users.ts`.
- **Action:** Added `?? []` fallbacks to all list-fetching hooks. Ensured that even if the API returns `null` or `undefined` (e.g. on 401/500), the UI receives an empty array instead of crashing TanStack Query's internal state.

### 2. Schema Sync & TS Fix (Employee Tasks)
- **File:** `worker/src/db/schema.ts`.
- **Action:** Updated `employeeTaskEntries` table to include fields required by the HR/Payroll service:
    - `task_definition_id` (v.s. legacy `task_id`).
    - `task_value`, `rate`, `points`.
    - `created_by`, `timestamp` (as integer/timestamp).
- **Result:** Resolves the "Object literal may only specify known properties" error in `employee-task-entries.ts`.

### 3. V2 Reconciliation & Logic (Repository)
- **File:** `worker/src/repositories/documents.repository.ts`.
- **Action:**
    - **Threshold Rules:** Integrated `AUTO_RESOLVE_THRESHOLD` (0.01) into `receiveOrder`. Differences below this value are auto-resolved as 'ok'.
    - **Reconcile Action:** Added `resolveDiscrepancy` to allow Ops Managers to resolve differences (Ignore, Waste, Adjustment).
    - **Closing Action:** Added `closeDocument` for final locking.
    - **Audit Logs:** Integrated detailed auditing for all reconciliation steps.

### 4. API & Frontend Integration
- **File:** `worker/src/routes/documents.ts`.
- **Action:** Added `GET /api/documents/:id/discrepancies`, `PUT .../resolve`, and `PUT .../close`.
- **File:** `lib/actions/documents.ts`.
- **Action:** Added matching server actions: `getDiscrepancies`, `resolveDiscrepancy`, `closeDocument`.

### 5. UI Refactoring (Document Review)
- **File:** `components/inventory/document-approval-review.tsx`.
- **Action:**
    - New `reconcile` mode.
    - Component fetches and displays a list of discrepancies if present.
    - Added interactive resolution buttons (Ignore, Waste, Adjust) for Ops Managers.
    - Added "Finalize & Close" button once all discrepancies are cleared.

### 6. Lint & Quality Fixes
- **File:** `worker/scr/db/schema.ts` (Documentation)
- **Action:** Regenerated `SCHEMA_OVERVIEW.md` (Recovered).

## ✅ Verification
- **Hooks:** All data loads show empty state instead of crash when API is empty.
- **Types:** `employee-task-entries.ts` now compiles without property errors.
- **Workflow:** Document workflow now supports Draft -> Submitted -> Approved -> Dispatched -> Receive (w/ Discrepancy) -> Reconcile -> Closed.
