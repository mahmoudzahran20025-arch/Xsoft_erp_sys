-- Repair repair_v5.sql: Ensure Inventory Balances exist
INSERT INTO inventory_balances (
    branch_id, product_id, quantity, last_transaction_id, last_updated_at, version
)
SELECT 
    'branch_main_001', 
    id, 
    0, 
    NULL, 
    strftime('%Y-%m-%dT%H:%M:%S.000Z', 'now'), 
    1
FROM products p
WHERE NOT EXISTS (
    SELECT 1 FROM inventory_balances ib 
    WHERE ib.product_id = p.id AND ib.branch_id = 'branch_main_001'
);
