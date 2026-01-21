# Analytics-First Data Model Enhancements
Generated: 2026-01-20 22:27

## Principles
- Backend computes; frontend displays.
- Store frequently used aggregates and time buckets.
- Avoid runtime joins for common analytics.

---

## Table: `sales`

### Proposed Columns
1. **subtotal (REAL)**
   - Current: computed from sale_items.
   - Benefit: fast reporting and UI display.

2. **discount_amount (REAL)**
   - Current: implicit (total vs subtotal).
   - Benefit: filter by discount thresholds.

3. **profit (REAL)**
   - Current: calculated using product costs on reports.
   - Benefit: profit analytics without joins.

4. **date_bucket_day / week / month (TEXT/DATE)**
   - Current: computed on the fly.
   - Benefit: instant time-series reports.

### Migration (already drafted)
See: `worker/migrations/004_analytics_columns.sql`.

---

## Table: `inventory_movements`

### Proposed Columns
1. **running_balance (REAL)**
   - Current: sum of all movements.
   - Benefit: instant current stock.

2. **cost_impact (REAL)**
   - Calculation: quantity * product cost.
   - Benefit: inventory valuation analytics.

3. **date_bucket_day / month (TEXT/DATE)**
   - Benefit: faster inventory trend reports.

---

## Table: `inventory_daily_snapshots`

### Proposed Columns
1. **actual_closing (REAL)**
   - Store evening count as explicit actual closing.
   - Enables variance ordering without computed fields.

2. **date_bucket_day / month (TEXT/DATE)**
   - Benefit: faster variance time series.

---

## Table: `shifts`

### Proposed Columns
1. **total_sales (REAL)**
   - Sum of sales for shift.
2. **total_expenses (REAL)**
   - Sum of shift_expenses.
3. **net_cash (REAL)**
   - closing_balance - opening_balance.
4. **date_bucket_day / month (TEXT/DATE)**
   - For shift time-series analytics.

---

## Table: `attendance`

### Proposed Columns
1. **date_bucket_day / month (TEXT/DATE)**
   - Benefit: HR reporting by period.

---

## Table: `tasks`

### Proposed Columns
1. **date_bucket_day / month (TEXT/DATE)**
   - Benefit: workload trend analysis.

---

## Summary of Impact
| Enhancement | Tables Affected | Performance Gain | Analytics Enabled |
|------------|-----------------|------------------|-------------------|
| Denormalized totals | sales, shifts | 5-10x | Profit, discounts, shift KPIs |
| Date buckets | sales, snapshots, shifts, movements | 10-50x | Time-series analytics |
| Running balances | inventory_movements | 100x | Real-time stock |
| Cost impact | inventory_movements | 10x | Inventory valuation |

---

## Decision: Add analytics columns without breaking existing flows
**Reason:** Analytics columns can be computed on create/update and backfilled safely.

**Impact:**
- Endpoints affected: sales, inventory, snapshots, shifts
- Performance gain: estimated 10-50x on report queries
- Frontend changes needed: No (backend exposes computed fields)

**Alternatives considered:**
1. Materialized summary tables only — deferred (requires cron/ETL).
2. Heavy caching at API level — rejected (data freshness).

**Chosen:** Add columns + backfill now; keep room for summary tables later.
