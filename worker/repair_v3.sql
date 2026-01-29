-- Repair repair_v3.sql with valid Foreign Keys
INSERT INTO inventory_daily_snapshots (
    id, snapshot_date, branch_id, product_id, 
    morning_count, shift_handover, evening_count, 
    sales_reported, expected_closing, actual_closing, 
    variance, variance_percentage, status, 
    created_by, created_at, updated_at
) VALUES 
('snap_20260126_res032', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_resources_032', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')),
('snap_20260126_res033', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_resources_033', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')),
('snap_20260126_res034', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_resources_034', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')),
('snap_20260126_res035', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_resources_035', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'));
