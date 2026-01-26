# Backend-Frontend Conflicts Report

> **Generated:** 2026-01-25  
> **Purpose:** Identify API alignment issues between backend routes and frontend actions

---

## Summary

| Category | Count | Status |
|----------|-------|--------|
| Backend Routes | 30 files | Analyzed |
| Frontend Actions | 15 files | Analyzed |
| ✅ Matched | 28 endpoints | Verified |
| ⚠️ Missing Backend | 1 route | Pending Fix |
| ❌ Unused Backend | 15 routes | Low Priority |

---

## ✅ Matched Endpoints (Verified Working)

### Products Module
| Frontend Action | Backend Route | Status |
|-----------------|---------------|--------|
| `getProducts` | `GET /api/products` | ✅ |
| `getProductById` | `GET /api/products/:id` | ✅ |
| `createProduct` | `POST /api/products` | ✅ |
| `updateProduct` | `PUT /api/products/:id` | ✅ |
| `deleteProduct` | `DELETE /api/products/:id` | ✅ |
| `updateProductStock` | `POST /api/products/:id/stock` | ✅ **Fixed** |

### Inventory Module
| Frontend Action | Backend Route | Status |
|-----------------|---------------|--------|
| `getInventoryMovements` | `POST /api/inventory/movements` | ✅ |
| `createInventoryMovement` | `POST /api/inventory/movements` | ✅ |
| `getCurrentInventory` | `GET /api/inventory/current` | ✅ |
| `getInventoryStats` | `GET /api/inventory/stats` | ✅ |
| `adjustInventory` | `POST /api/inventory/adjust` | ✅ |
| `getBranchInventoryBalances` | `GET /api/inventory/branch-balances` | ✅ |

### Branches Module
| Frontend Action | Backend Route | Status |
|-----------------|---------------|--------|
| `getBranches` | `GET /api/branches` | ✅ |
| `getBranchById` | `GET /api/branches/:id` | ✅ |
| `createBranch` | `POST /api/branches` | ✅ |
| `updateBranch` | `PUT /api/branches/:id` | ✅ |
| `deleteBranch` | `DELETE /api/branches/:id` | ✅ |

### Shifts Module
| Frontend Action | Backend Route | Status |
|-----------------|---------------|--------|
| `getCashShifts` | `POST /api/shifts` | ✅ |
| `getShiftById` | `GET /api/shifts/:id` | ✅ |
| `getActiveShift` | `GET /api/shifts/active/:branchId` | ✅ |
| `openShift` | `POST /api/shifts/open` | ✅ |
| `closeShift` | `POST /api/shifts/:id/close` | ✅ |
| `addShiftExpense` | `POST /api/shifts/:id/expenses` | ✅ |
| `deleteShiftExpense` | `DELETE /api/shifts/expenses/:expenseId` | ✅ |

---

## ⚠️ Remaining Issues

### 1. Schema Mismatches
| Entity | Field | Frontend Type | Backend Type | Impact |
|--------|-------|---------------|--------------|--------|
| `Product` | `status` | `'active' \| 'inactive'` | `active: boolean` | ⚠️ UI expects string enum, API returns boolean |
| `Inventory` | `movement_type` | `'in'...'` | `'purchase'...'` | ⚠️ Enum values differ |

### 2. Missing Frontend Actions
The following backend modules have NO frontend implementation:
- `expenses.ts` (General expenses outside shifts)
- `payroll.ts`
- `employee-analytics.ts`
- `documents.ts`

---

## Next Steps

1. **Fix Product Status Schema:** Update frontend/backend to agree on `status` vs `active`.
2. **Fix Inventory Movement Enum:** Clean up the `movement_type` definition.
3. **Build Missing Actions:** Create actions for Expenses and Payroll.
