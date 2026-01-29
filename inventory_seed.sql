-- Inventory Seed SQL
-- Generated from InventorySeeder.ts

-- 1. CATEGORIES
INSERT OR IGNORE INTO categories (id, name, active, created_at, updated_at) VALUES 
('cat_canned', 'المعلبات والحلويات الجاهزة', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('cat_ice_cream', 'الآيس كريم (Ice Cream)', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('cat_liquids_sauces', 'السوائل والصوصات', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('cat_resources', 'الموارد والأدوات (Packaging & Tools)', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('cat_barista', 'خاص بالباريستا (Barista)', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- 2. PRODUCTS & BALANCES (Branch: branch_main_001)

-- Canned Products
INSERT OR IGNORE INTO products (id, code, name, category_id, product_type, unit, cost_price, selling_price, reorder_point, tracking_method, active, created_at, updated_at) VALUES
('prod_canned_001', 'CA-001', 'مدلعة', 'cat_canned', 'physical', 'Pcs', 40, 65, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_002', 'CA-002', 'قشطوطة', 'cat_canned', 'physical', 'Pcs', 35, 60, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_003', 'CA-003', 'تشيز كيك لوتس', 'cat_canned', 'physical', 'Pcs', 45, 80, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_004', 'CA-004', 'تشيز كيك راسبيري', 'cat_canned', 'physical', 'Pcs', 45, 80, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_005', 'CA-005', 'ريد فيلفيت', 'cat_canned', 'physical', 'Pcs', 40, 75, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_006', 'CA-006', 'مولتن كيك', 'cat_canned', 'physical', 'Pcs', 50, 90, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_007', 'CA-007', 'فادج', 'cat_canned', 'physical', 'Pcs', 40, 75, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_008', 'CA-008', 'فادج بستاشيو', 'cat_canned', 'physical', 'Pcs', 45, 85, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_009', 'CA-009', 'ارز باللبن', 'cat_canned', 'physical', 'Pcs', 15, 30, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_010', 'CA-010', 'ديسباسيتو', 'cat_canned', 'physical', 'Pcs', 40, 75, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_011', 'CA-011', 'كب كنافة سادة', 'cat_canned', 'physical', 'Pcs', 25, 50, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_012', 'CA-012', 'كب كيك', 'cat_canned', 'physical', 'Pcs', 20, 45, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_013', 'CA-013', 'طاجن نوتيلا', 'cat_canned', 'physical', 'Pcs', 55, 100, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_canned_014', 'CA-014', 'طاجن ام علي', 'cat_canned', 'physical', 'Pcs', 45, 85, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Ice Cream
INSERT OR IGNORE INTO products (id, code, name, category_id, product_type, unit, cost_price, selling_price, reorder_point, tracking_method, active, created_at, updated_at) VALUES
('prod_ice_cream_001', 'IC-001', 'ايس كريم فانيليا', 'cat_ice_cream', 'physical', 'Kg', 80, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_cream_002', 'IC-002', 'ايس كريم شيكولاتة', 'cat_ice_cream', 'physical', 'Kg', 90, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_cream_003', 'IC-003', 'ايس كريم فراولة', 'cat_ice_cream', 'physical', 'Kg', 85, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_cream_004', 'IC-004', 'ايس كريم مانجا', 'cat_ice_cream', 'physical', 'Kg', 95, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_cream_005', 'IC-005', 'ايس كريم توت', 'cat_ice_cream', 'physical', 'Kg', 100, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_cream_006', 'IC-006', 'ايس كريم زبادي', 'cat_ice_cream', 'physical', 'Kg', 85, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_cream_007', 'IC-007', 'ايس كريم ليمون نعناع', 'cat_ice_cream', 'physical', 'Kg', 80, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Liquids
INSERT OR IGNORE INTO products (id, code, name, category_id, product_type, unit, cost_price, selling_price, reorder_point, tracking_method, active, created_at, updated_at) VALUES
('prod_liquids_sauces_001', 'LI-001', 'عسل نحل ابيض', 'cat_liquids_sauces', 'physical', 'Kg', 120, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_002', 'LI-002', 'بسكويت كونو', 'cat_liquids_sauces', 'physical', 'Box', 150, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_003', 'LI-003', 'بسكويت إيطالي', 'cat_liquids_sauces', 'physical', 'Box', 200, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_004', 'LI-004', 'مكسرات لوز', 'cat_liquids_sauces', 'physical', 'Kg', 400, 0, 2, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_005', 'LI-005', 'مكسرات بندق', 'cat_liquids_sauces', 'physical', 'Kg', 380, 0, 2, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_006', 'LI-006', 'لبن', 'cat_liquids_sauces', 'physical', 'Litre', 30, 0, 50, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_007', 'LI-007', 'زيت', 'cat_liquids_sauces', 'physical', 'Litre', 60, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_008', 'LI-008', 'معجون نوتيلا', 'cat_liquids_sauces', 'physical', 'Buck', 1200, 0, 2, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_009', 'LI-009', 'معجون لوتس', 'cat_liquids_sauces', 'physical', 'Buck', 1300, 0, 2, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_010', 'LI-010', 'صوص كراميل', 'cat_liquids_sauces', 'physical', 'Bottle', 150, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_011', 'LI-011', 'صوص كيندر', 'cat_liquids_sauces', 'physical', 'Bottle', 180, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_012', 'LI-012', 'فسدق إسبريد', 'cat_liquids_sauces', 'physical', 'Bottle', 250, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_013', 'LI-013', 'لوتس مجروش', 'cat_liquids_sauces', 'physical', 'Kg', 220, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_014', 'LI-014', 'اوريو مجروش', 'cat_liquids_sauces', 'physical', 'Kg', 180, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_015', 'LI-015', 'صوص توت احمر', 'cat_liquids_sauces', 'physical', 'Bottle', 140, 0, 3, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_016', 'LI-016', 'صوص توت ازرق', 'cat_liquids_sauces', 'physical', 'Bottle', 140, 0, 3, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_017', 'LI-017', 'صوص فراولة', 'cat_liquids_sauces', 'physical', 'Bottle', 120, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_018', 'LI-018', 'صوص خوخ', 'cat_liquids_sauces', 'physical', 'Bottle', 130, 0, 3, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liquids_sauces_019', 'LI-019', 'صوص اناناس', 'cat_liquids_sauces', 'physical', 'Bottle', 130, 0, 3, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Resources
INSERT OR IGNORE INTO products (id, code, name, category_id, product_type, unit, cost_price, selling_price, reorder_point, tracking_method, active, created_at, updated_at) VALUES
('prod_resources_001', 'RE-001', 'كوب كرتون مطبوع 2 بولة', 'cat_resources', 'physical', 'Sleeve', 50, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_002', 'RE-002', 'كوب بلاستيك 8 اونز', 'cat_resources', 'physical', 'Sleeve', 45, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_003', 'RE-003', 'كوب بلاستيك 12 اونز', 'cat_resources', 'physical', 'Sleeve', 55, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_004', 'RE-004', 'غطاء كوب بلاستيك 12', 'cat_resources', 'physical', 'Sleeve', 20, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_005', 'RE-005', 'علب شرقي (كيلو)', 'cat_resources', 'physical', 'Pack', 100, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_006', 'RE-006', 'علب شرقي (نصف كيلو)', 'cat_resources', 'physical', 'Pack', 80, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_007', 'RE-007', 'علب شرقي (ربع كيلو)', 'cat_resources', 'physical', 'Pack', 60, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_008', 'RE-008', 'إستيكر صلاحية', 'cat_resources', 'physical', 'Roll', 30, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_009', 'RE-009', 'رول استرتش', 'cat_resources', 'physical', 'Roll', 150, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_010', 'RE-010', 'شاليموه', 'cat_resources', 'physical', 'Pack', 40, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_011', 'RE-011', 'ملاعق كبيرة', 'cat_resources', 'physical', 'Pack', 35, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_012', 'RE-012', 'ملاعق صغيرة', 'cat_resources', 'physical', 'Pack', 25, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_013', 'RE-013', 'أكياس تراش (كبير)', 'cat_resources', 'physical', 'Kg', 50, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_014', 'RE-014', 'أكياس تراش (صغير)', 'cat_resources', 'physical', 'Kg', 50, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_015', 'RE-015', 'أكياس تراش (ميني)', 'cat_resources', 'physical', 'Kg', 50, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_016', 'RE-016', 'مناديل سحب 5 كيس', 'cat_resources', 'physical', 'Pack', 180, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_017', 'RE-017', 'منديل مناشف كبيرة 5 كيس', 'cat_resources', 'physical', 'Pack', 200, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_018', 'RE-018', 'جوانتي شفاف', 'cat_resources', 'physical', 'Box', 30, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_019', 'RE-019', 'جوانتي طبي', 'cat_resources', 'physical', 'Box', 120, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_020', 'RE-020', 'رول كاش', 'cat_resources', 'physical', 'Roll', 15, 0, 30, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_021', 'RE-021', 'رول فيزا', 'cat_resources', 'physical', 'Roll', 10, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_022', 'RE-022', 'دفتر صرف نقدية', 'cat_resources', 'physical', 'Book', 25, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_023', 'RE-023', 'دفتر تقفيل', 'cat_resources', 'physical', 'Book', 25, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_024', 'RE-024', 'دفتر اذن استلام', 'cat_resources', 'physical', 'Book', 25, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_025', 'RE-025', 'دفتر اذن تحويل / مرتجع', 'cat_resources', 'physical', 'Book', 25, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_026', 'RE-026', 'استيكر لوجو', 'cat_resources', 'physical', 'Pack', 100, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_027', 'RE-027', 'علب فورسيزون كيلو', 'cat_resources', 'physical', 'Pack', 120, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_028', 'RE-028', 'شنط قماش صغيرة', 'cat_resources', 'physical', 'Kg', 90, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_029', 'RE-029', 'شنط مطبوعة صغيرة', 'cat_resources', 'physical', 'Kg', 85, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_030', 'RE-030', 'شنط مطبوعة كبيرة', 'cat_resources', 'physical', 'Kg', 85, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_resources_031', 'RE-031', 'علبة صوصات 100 عبوة', 'cat_resources', 'physical', 'Pack', 70, 0, 10, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Barista
INSERT OR IGNORE INTO products (id, code, name, category_id, product_type, unit, cost_price, selling_price, reorder_point, tracking_method, active, created_at, updated_at) VALUES
('prod_barista_001', 'BA-001', 'كب كرتون سادة ابيض 4 اونز', 'cat_barista', 'physical', 'Sleeve', 40, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_barista_002', 'BA-002', 'كب كرتون سادة ابيض 8 اونز', 'cat_barista', 'physical', 'Sleeve', 50, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_barista_003', 'BA-003', 'كب كرتون سادة ابيض 12 اونز', 'cat_barista', 'physical', 'Sleeve', 60, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_barista_004', 'BA-004', 'غطاء كب كرتون 4 اونز', 'cat_barista', 'physical', 'Sleeve', 15, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_barista_005', 'BA-005', 'غطاء كب كرتون 8 اونز', 'cat_barista', 'physical', 'Sleeve', 15, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_barista_006', 'BA-006', 'غطاء كب كرتون 12 اونز', 'cat_barista', 'physical', 'Sleeve', 15, 0, 20, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_barista_007', 'BA-007', 'شكارة بريفا وافل 10كيلو', 'cat_barista', 'physical', 'Bag', 800, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_barista_008', 'BA-008', 'شكارة بريفا بان كيك 10كيلو', 'cat_barista', 'physical', 'Bag', 850, 0, 5, 'perpetual', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- INITIAL BALANCES (Zeroed out for branch_main_001)
INSERT OR IGNORE INTO inventory_balances (branch_id, product_id, quantity, last_updated_at, version)
SELECT 'branch_main_001', id, 0, CURRENT_TIMESTAMP, 1 FROM products WHERE category_id IN ('cat_canned', 'cat_ice_cream', 'cat_liquids_sauces', 'cat_resources', 'cat_barista');
