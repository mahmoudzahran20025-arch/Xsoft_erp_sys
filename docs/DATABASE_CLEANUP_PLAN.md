# Database Cleanup & Stabilization Plan

**Date**: 2026-01-21
**Objective**: Stabilize Database for Production (Document-Driven Architecture).
**Methodology**: Migration Analysis + Codebase Usage Trace (Static Analysis).

---

## 1️⃣ Table Classification Summary

| Table Name | Status | Reason |
|:---|:---|:---|
| `user_points` | ❌ DEPRECATE | **Dead Code**. Defined in schema but never read/written by any service or route. |
| `inventory_daily_snapshots` | ❌ DEPRECATE | **Architectural Violation**. "Snapshot holding business truth". Inventory state should be derived from `movements` (Purchase/Sale/Transfer), not stored as a separate mutable ledger. |
| `shifts` | ⚠️ REFACTOR | **Hybrid State**. Lifecycle (Open/Close) is good. But `total_sales`, `total_expenses`, `net_cash` columns are *derived* aggregates. These should be calculated on-the-fly or cached, not stored as core truth. |
| `sales` | ⚠️ REFACTOR | **Derived Columns**. `total_amount` is sum of `sale_items`. `profit` (backfill) is derived. Keep table for POS transaction record, but treat numeric columns as *caches*, not sources. |
| `tasks` | ⚠️ REFACTOR | **Ambiguity**. Overlaps potentially with `employee_task_entries`. `tasks` = Operational (Todo). `entries` = Payroll (Piecework). Clarify boundary or merge if they serve same purpose. |
| `department_goals` | 🆕 MISSING | Mentioned in business logic requirements (Performance) but no table exists. |
| `payroll_periods` | 🆕 MISSING | `payroll_runs` exists, but strict *Periods* (e.g. "Jan 2026") configuration table is missing. |
| `audit_logs` | ✅ KEEP | Essential for security. |
| `branches` | ✅ KEEP | Core. |
| `users` | ✅ KEEP | Core (Synced with Clerk). |
| `products` | ✅ KEEP | Core Catalog. |
| `categories` | ✅ KEEP | Core Catalog. |
| `inventory_movements` | ✅ KEEP | **Primary Source of Truth** for Stock. |
| `documents` | ✅ KEEP | **Primary Source of Truth** for Inventory Events. |
| `document_items` | ✅ KEEP | Detail for Documents. |
| `sale_items` | ✅ KEEP | Detail for Sales. |
| `attendance` | ✅ KEEP | HR Source. |
| `shift_expenses` | ✅ KEEP | Operational Source. |
| `system_settings` | ✅ KEEP | Configuration. |
| `templates` | ✅ KEEP | Usage: Auto-ordering / Branch Setup. |
| `template_lines` | ✅ KEEP | Detail for Templates. |
| `notifications` | ✅ KEEP | User alerts. |

---

## 2️⃣ Safe Removal List (Migration Strategy)

These tables can be dropped or ignored starting **immediately** without breaking the application core, as they are unused or logically redundant.

1.  **`user_points`**
    *   *Action*: Remove from `schema.ts`. Create migration `DROP TABLE user_points`.
    *   *Risk*: None (0 usage found).

2.  **`inventory_daily_snapshots`**
    *   *Action*: Stop writing to it. Remove `services/snapshots.ts`.
    *   *Replacement*: Use a "Virtual Snapshot" query that sums `inventory_movements` up to `N` date.
    *   *Risk*: Medium. Reporting dashboards using this table will need to be updated to query `movements` instead.

---

## 3️⃣ Refactor Plan (High Level)

### A. The "Derived Numbers" Cleanup
*   **Target**: `shifts` (total_sales, etc.), `sales` (total_amount, profit).
*   **Plan**:
    1.  Keep the columns for now as "Read-Only Caches".
    2.  Update Services to **always** recalculate these totals from children (`sale_items`, `shift_expenses`) during write.
    3.  Eventually, make them generated columns or views if D1 supports it (or keep as explicit caches verified by background jobs).
    *   **Crucial Rule**: Never UPDATE `shifts.total_sales` directly. Only update it as a side-effect of `onSaleCreated`.

### B. Task vs Entry Unification
*   **Target**: `tasks` vs `employee_task_entries`.
*   **Plan**:
    1.  Review if `tasks` can hold `rate` and `points`.
    2.  If `tasks` are just "Todos" and `entries` are "Payroll Log", keep separate but link them (`task_id` in `entries`).

---

## 4️⃣ Page ↔ Table Usage Matrix

| Page / Feature | API Route | Core Tables Read | Core Tables Written | Risk |
|:---|:---|:---|:---|:---|
| **POS / Cashier** | `/api/sales`, `/api/shifts` | `products`, `shifts` | `sales`, `sale_items`, `inventory_movements` | 🟢 Low |
| **Inventory** | `/api/inventory` | `inventory_movements` | `documents` (via transfer), `inventory_movements` | 🟢 Low (Robust) |
| **Reports** | `/api/reports/*` | `sales`, `shifts`, `movements` | *Computed* | 🟡 Med (Relies on Aggregates) |
| **HR / Attendance** | `/api/attendance` | `attendance` | `attendance` | 🟢 Low |
| **Task Management** | `/api/tasks` | `tasks`, `users` | `tasks` | 🟢 Low |
| **User Management** | `/api/users` | `users`, `branches` | `users` | 🟢 Low |
| **Settings** | `/api/settings` | `system_settings` | `system_settings` | 🟢 Low |

---

## 5️⃣ Final Verdict

**Current Status**: **ACCEPTABLE but BLOATED** 🟡

*   The database works but carries "excel-thinking" baggage (`snapshots`, `aggregated columns`).
*   **Danger Zone**: `inventory_daily_snapshots` is a liability. If it drifts from `movements`, the dashboard lies.
*   **Recommendation**:
    1.  Delete `user_points` immediately.
    2.  Deprecate `inventory_daily_snapshots` logic (stop writing). Migrate Reports to compute live from `movements`.
    3.  Treat `shifts` aggregates as non-authoritative caches.

This plan moves the system to a **Strict Document-Driven** architecture where `Documents` (Sales, TransferDocs) and `Movements` (Ledger) are the **only** sources of truth.
