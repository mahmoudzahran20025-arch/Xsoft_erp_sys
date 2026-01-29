-- Repair repair_v4.sql for remaining 6 missing snapshots
INSERT INTO inventory_daily_snapshots (
    id, snapshot_date, branch_id, product_id, 
    morning_count, shift_handover, evening_count, 
    sales_reported, expected_closing, actual_closing, 
    variance, variance_percentage, status, 
    created_by, created_at, updated_at
) VALUES 
('snap_20260126_choco001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_choco_001', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')),
('snap_20260126_conesmall', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_cone_small', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')),
('snap_20260126_cream001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_cream_001', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')),
('snap_20260126_mix001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_mix_001', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')),
('snap_20260126_sugar001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_sugar_001', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now')),
('snap_20260126_vanilla001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 'branch_main_001', 'prod_vanilla_001', 0, 0, 0, 0, 0, 0, 0, 0, 'draft', 'user_manager_001', strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'));
