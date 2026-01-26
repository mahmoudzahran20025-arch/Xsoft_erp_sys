# Frontend-Backend Integration Matrix

> **Verified:** 2026-01-25  
> **Status:** All core modules are correctly wired.

## 1. Products Module
| Hook Function | API Endpoint | Status |
|---------------|--------------|--------|
| `useProducts` | `GET /api/products` | ✅ Connected |
| `useProduct` | `GET /api/products/:id` | ✅ Connected |
| `useCreateProduct` | `POST /api/products` | ✅ Connected |
| `useUpdateProduct` | `PUT /api/products/:id` | ✅ Connected |
| `useDeleteProduct` | `DELETE /api/products/:id` | ✅ Connected |

## 2. Inventory Module
| Hook Function | API Endpoint | Status |
|---------------|--------------|--------|
| `useCurrentInventory` | `POST /api/inventory/current` | ✅ Connected |
| `useInventoryMovements` | `POST /api/inventory/movements` | ✅ Connected |
| `useCreateMovement` | `POST /api/inventory/movements` | ✅ Connected |
| `useAdjustInventory` | `POST /api/inventory/adjust` | ✅ Connected |

## 3. Branches Module
| Hook Function | API Endpoint | Status |
|---------------|--------------|--------|
| `useBranches` | `GET /api/branches` | ✅ Connected |
| `useCreateBranch` | `POST /api/branches` | ✅ Connected |
| `useUpdateBranch` | `PUT /api/branches/:id` | ✅ Connected |

## 4. Shifts Module
| Hook Function | API Endpoint | Status |
|---------------|--------------|--------|
| `useShifts` | `POST /api/shifts` | ✅ Connected |
| `useActiveShift` | `GET /api/shifts/active/:branchId` | ✅ Connected |
| `useOpenShift` | `POST /api/shifts/open` | ✅ Connected |
| `useCloseShift` | `POST /api/shifts/:id/close` | ✅ Connected |

---

## Technical Notes
- **Base URL:** `http://127.0.0.1:8787` (Worker)
- **Auth:** Uses Clerk Token via `useClientApi`
- **State:** Managed via TanStack Query
