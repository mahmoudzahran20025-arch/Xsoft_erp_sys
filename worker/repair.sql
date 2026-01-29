-- Repair missing snapshots for today
INSERT INTO inventory_daily_snapshots (
    id, 
    snapshot_date, 
    branch_id, 
    product_id, 
    morning_count, 
    evening_count, 
    expected_closing, 
    actual_closing, 
    variance, 
    variance_percentage, 
    status, 
    created_by, 
    created_at, 
    updated_at
)
SELECT 
    'snap_' || strftime('%Y%m%d', 'now') || '_' || REPLACE(id, 'prod_', ''),
    strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 
    'branch_main_001', 
    id, 
    0, 0, 0, 0, 0, 0, 
    'draft', 
    'repair_script', 
    strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 
    strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')
FROM products 
WHERE id NOT IN (
    SELECT product_id 
    FROM inventory_daily_snapshots 
    WHERE date(snapshot_date) = date('now')
);
