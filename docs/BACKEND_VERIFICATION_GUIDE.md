# Backend Verification Guide (Cloudflare D1)

> **Goal:** Validate that the deployed Worker matches our robust local implementation.

## 1. Deploy (Clean)
First, ensure you deploy the latest code with the fixes we just applied.
```powershell
cd worker
wrangler deploy --env production
```
*(Note: If you don't have a specific environment, just use `wrangler deploy`. The warning suggested specifying one if ambiguous.)*

## 2. Verify Database Schema (D1)
Check if the tables exist in your remote D1 database.
```powershell
wrangler d1 execute soft_cream_erbz --remote --command "SELECT name FROM sqlite_master WHERE type='table';"
```
**Expectation:** You should see tables like `branches`, `products`, `categories`, `inventory_movements`, etc.

## 3. Operations Verification (API Tests)

You can use `curl` or Postman. Replace `YOUR_WORKER_URL` with your actual deployed URL (e.g., `https://soft-cream-erp.your-subdomain.workers.dev`).

### A. Health Check (Branches)
Does the API respond?
```bash
curl "https://YOUR_WORKER_URL/api/branches" \
  -H "Authorization: Bearer dev-token-bypass"
```

### B. Product Status Transformation (The Big Fix)
Create a product with `status: 'active'` and see if the API accepts it and returns it correctly.
```bash
curl -X POST "https://YOUR_WORKER_URL/api/products" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer dev-token-bypass" \
  -d '{
    "code": "TEST-001",
    "name": "Deployment Test Product",
    "unit": "pcs",
    "cost_price": 10,
    "selling_price": 20,
    "status": "active"
  }'
```
**Expectation:** Response should contain `"status": "active"` (not `active: true`).

### C. Inventory Enum Mapping (The Smart Logic)
Add stock using generic "in" type.
```bash
curl -X POST "https://YOUR_WORKER_URL/api/inventory/movements" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer dev-token-bypass" \
  -d '{
    "product_id": "PRODUCT_ID_FROM_STEP_B",
    "branch_id": "BRANCH_ID_EXISTS",
    "movement_type": "in",
    "reference_type": "purchase",
    "quantity": 100,
    "notes": "Testing deployment"
  }'
```
**Expectation:** Backend should successfully save it as `movement_type: 'purchase'` (internal) or behave correctly without error.

## 4. Troubleshooting
If you see 500 errors, tail the logs real-time:
```powershell
wrangler tail
```
