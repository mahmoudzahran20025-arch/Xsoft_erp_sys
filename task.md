# 📋 Active Task List

## 🚀 Deployment Status
- **Environment:** Production (Remote D1)
- **Mode:** Direct Remote Execution
- **Database:** `soft_cream_erbz` (Remote) matches `worker/src/db/schema.ts` except for V2 updates.
- **Auth Status:** Local Auth Bypass (`NEXT_PUBLIC_SKIP_AUTH_IN_DEV`) DISABLED to ensure valid DB keys.

- [x] **V2 Database Migration** (Remote & Schema)
- [x] **Strict Repository Logic** (Golden Rule, Audit Logs, Inventory Movements)
- [x] **API Endpoints V2** (Submit, Approve, Dispatch, Receive)
- [x] **Frontend Actions V2** (lib/actions/documents.ts)
- [x] **UI Refactor: Document Review** (Status-based switching, Product names, PDF Print)
- [x] **Data Hook Robustness** (Defensive fallbacks for all Query hooks)
- [x] **TS Fix: Employee Tasks** (Schema-Service alignment)
- [x] **Reconciliation & Closing** (discrepancy resolution, final lock)

## 💰 Financial & Shift Integration (Phase 2)
### 1. Database & Schema (Foundation)
- [x] **Shift Expansion**: Add `financial_summary` JSON or related columns to `shifts` (cash, visa, credit, etc.).
- [x] **Expense Vouchers**: Use `documents` (type: 'expense') for petty cash. Includes `supplier_id` (optional), `amount`, `notes`.
- [x] **Employee Ledger**: Create `user_transactions` to track shortages/overages per employee (The "Profile" requirement).

### 2. Logic & Automation
- [x] **Auto-Sum Expenses**: Service to calculate total 'expense' documents for the active shift.
- [x] **Net Cash Formula**: Implement `(Sales - (Visa + Credit + Discounts + Expenses))`.
- [x] **Discrepancy Handler**: Auto-calculate Difference -> Create Audit Log -> Post to Employee Ledger.

### 3. UI/UX: The "Shift Close Wizard"
- [x] **Step 1: Expenses Review**: Review/Add shift expenses (Auto-pulled).
- [x] **Step 2: Revenue Entry**: Input actual Cash, Visa, Credit counts.
- [x] **Step 3: Reconciliation**: Live calculation of Expected vs Actual.
- [x] **Step 4: Finalize**: Lock shift, generate report, update balances.

### 4. Integration
- [x] **Dashboard widgets**: Show "Live Shift Status" and "Employee Balances".
- [ ] **Printing**: Thermal print layout for the "Shift Z-Report".

## 🚧 Document Creation Wizard Refactor (Completed)
### Refactoring Goal: Separate Logistics vs Financial Flows
- [x] **Schema Update**: Add `payment_method`, `external_reference` to `documents`.
- [x] **UI Redesign**: Split `DocumentTypeStep` into grouped categories.
- [x] **Component Update**: Add `FinancialMode` to `document-items-step` (Cost entry vs Quantity).
- [x] **Component Update**: Add `SupplierSelect` and `RefNumber` in `document-details-step`.
- [x] **Backend**: Update `createDocument` to handle financial fields.
- [x] **UI Polish**: Fix Wizard Scroll issues & Factory Order Sub-types.
- [x] **Critical Fix**: Swapped legacy `inventory/document-wizard` with new `documents/document-wizard`.
- [x] **Global Fix**: Added `max-h-[90vh]` to all Dialogs to prevent mobile cutoff.

## 📦 Suppliers Management (New)
- [x] **Schema**: Create `suppliers` table and add `supplier_id` to `documents`.
- [x] **Backend**: Create `SuppliersRepository` and Routes (CRUD).
- [x] **Frontend**: Create Suppliers List & Add/Edit Dialog.
- [x] **Integration**: Add `SupplierSelect` for Invoices/Receipts in Document Wizard.
- [x] **Validation**: Unify Shift Closing logic to include Cash Invoices automatically.

## 📦 Inventory & Logistics (Phase 1: Foundation)
- [x] Audit Inventory Logic (Single Source of Truth)
- [x] Fix `sales.ts` to update `inventoryBalances` via `InventoryManager`
- [x] Fix `documents.repository.ts` to update `inventoryBalances` via `InventoryManager`
- [x] Verify Shift Schema Alignment (UUIDs)

## 🏗️ Documents & Logistics V2 (Phase 2: Enterprise Workflow)
- [x] **Implementation Phase: Documents V2**
    - [x] Update `documents` schema (Status Enum, Types, Locked, Authority)
    - [x] Update `document_items` schema (Dispatched/Received Qty)
    - [x] Create `document_discrepancies` table
    - [x] Create `document_audit_log` table
    - [x] Create D1 Migration for V2 Schema
    - [x] Update `DocumentsRepository` with State Machine Logic
    - [x] Refactor UI for "Factory Review" vs "Branch Receive"
    - [x] Fix: Metadata TS errors in `attendance.ts` (and `payroll.ts`, `sales.ts`)
    - [x] Refactor Document List UI (Tabs: Financial vs Logistics)
    - [x] Fix: Date Display "N/A" issue (Parsing & Storage)
    - [x] Overhaul `DocumentWizard` with V2 Types & Premium UI
    - [ ] Manual Test: POS Flow verification
    - [x] Implementation: Financial document details (Suppliers, Payment methods)

## 🎨 Phase 6: UI Polish & Shifts Experience (Current)
- [ ] **Shift Close Report**: Improve layout, "Receipt" style summary, better variance visualization.
- [ ] **Cash Calculator**: Enhance UI, grid layout for denominations, clear totals.
- [ ] **Shifts List**: Improve table styling, status badges, and enable "View" (Eye) button for history.
- [ ] **Shifts Page**: General layout improvements.

## 📚 Documentation & Cleanup (Recovered)
- [x] **Organize Docs**: Move old files to `docs/archive`.
- [x] **Recover**: Regenerate `SCHEMA_OVERVIEW.md`.
- [x] **Restore**: Restore `task.md` and `walkthrough.md`.
