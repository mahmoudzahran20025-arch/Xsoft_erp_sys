-- Purge existing data
DELETE FROM inventory_daily_snapshots;
DELETE FROM inventory_balances;
DELETE FROM inventory_movements;
DELETE FROM products;

-- Insert Categories
INSERT OR IGNORE INTO categories (id, name, active, created_at, updated_at) VALUES 
('cat_canned', 'المعلبات والحلويات الجاهزة', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('cat_ice_cream', 'آيس كريم (Ice Cream)', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('cat_liquids_sauces', 'الإضافات والسوائل (Liquids & Toppings)', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('cat_resources', 'مستلزمات التشغيل والتغليف (Operational Supplies)', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('cat_barista', 'مستلزمات الباريستا (Barista Supplies)', 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Desserts
INSERT INTO products (id, code, name, category_id, sub_category, unit, cost_price, selling_price, reorder_point, created_at, updated_at) VALUES
('prod_dessert_001', 'DES-001', 'مدلعة', 'cat_canned', 'حلويات جاهزة', 'Pcs', 30, 55, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_002', 'DES-002', 'قشطوطة', 'cat_canned', 'حلويات جاهزة', 'Pcs', 25, 50, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_003', 'DES-003', 'تشيز كيك لوتس', 'cat_canned', 'حلويات جاهزة', 'Pcs', 35, 70, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_004', 'DES-004', 'تشيز كيك راسبيري', 'cat_canned', 'حلويات جاهزة', 'Pcs', 35, 70, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_005', 'DES-005', 'ريد فيلفيت', 'cat_canned', 'حلويات جاهزة', 'Pcs', 30, 65, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_006', 'DES-006', 'مولتن كيك', 'cat_canned', 'حلويات جاهزة', 'Pcs', 40, 80, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_007', 'DES-007', 'فادج', 'cat_canned', 'حلويات جاهزة', 'Pcs', 30, 65, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_008', 'DES-008', 'فادج بستاشيو', 'cat_canned', 'حلويات جاهزة', 'Pcs', 35, 75, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_009', 'DES-009', 'ارز باللبن', 'cat_canned', 'حلويات جاهزة', 'Pcs', 10, 25, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_010', 'DES-010', 'ديسباسيتو', 'cat_canned', 'حلويات جاهزة', 'Pcs', 30, 65, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_011', 'DES-011', 'كب كنافة سادة', 'cat_canned', 'حلويات جاهزة', 'Pcs', 15, 40, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_012', 'DES-012', 'كب كيك', 'cat_canned', 'حلويات جاهزة', 'Pcs', 15, 35, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_013', 'DES-013', 'طاجن نوتيلا', 'cat_canned', 'حلويات جاهزة', 'Pcs', 40, 90, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_dessert_014', 'DES-014', 'طاجن ام علي', 'cat_canned', 'حلويات جاهزة', 'Pcs', 35, 75, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Ice Cream
INSERT INTO products (id, code, name, category_id, sub_category, unit, cost_price, selling_price, reorder_point, created_at, updated_at) VALUES
('prod_ice_001', 'ICE-001', 'ايس كريم فانيليا', 'cat_ice_cream', 'آيس كريم', 'Kg', 60, 0, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_002', 'ICE-002', 'ايس كريم شيكولاتة', 'cat_ice_cream', 'آيس كريم', 'Kg', 70, 0, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_003', 'ICE-003', 'ايس كريم فراولة', 'cat_ice_cream', 'آيس كريم', 'Kg', 65, 0, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_004', 'ICE-004', 'ايس كريم مانجا', 'cat_ice_cream', 'آيس كريم', 'Kg', 75, 0, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_005', 'ICE-005', 'ايس كريم توت', 'cat_ice_cream', 'آيس كريم', 'Kg', 80, 0, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_006', 'ICE-006', 'ايس كريم زبادي', 'cat_ice_cream', 'آيس كريم', 'Kg', 65, 0, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_ice_007', 'ICE-007', 'ايس كريم ليمون نعناع', 'cat_ice_cream', 'آيس كريم', 'Kg', 60, 0, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Liquids & Toppings
INSERT INTO products (id, code, name, category_id, sub_category, unit, cost_price, selling_price, reorder_point, created_at, updated_at) VALUES
('prod_liq_001', 'LIQ-001', 'عسل نحل أبيض', 'cat_liquids_sauces', '🟤 صوص', 'Kg', 100, 0, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_002', 'LIQ-002', 'معجون نوتيلا', 'cat_liquids_sauces', '🟤 صوص', 'Buck', 950, 0, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_003', 'LIQ-003', 'معجون لوتس', 'cat_liquids_sauces', '🟤 صوص', 'Buck', 1050, 0, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_004', 'LIQ-004', 'صوص كراميل', 'cat_liquids_sauces', '🟤 صوص', 'Bottle', 120, 0, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_005', 'LIQ-005', 'صوص كيندر', 'cat_liquids_sauces', '🟤 صوص', 'Bottle', 140, 0, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_006', 'LIQ-006', 'فسدق إسبريد', 'cat_liquids_sauces', '🟤 صوص', 'Bottle', 200, 0, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_007', 'LIQ-007', 'صوص توت أحمر', 'cat_liquids_sauces', '🍯 صوص جاهز', 'Bottle', 110, 0, 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_008', 'LIQ-008', 'صوص توت أزرق', 'cat_liquids_sauces', '🍯 صوص جاهز', 'Bottle', 110, 0, 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_009', 'LIQ-009', 'صوص فراولة', 'cat_liquids_sauces', '🍯 صوص جاهز', 'Bottle', 100, 0, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_010', 'LIQ-010', 'صوص خوخ', 'cat_liquids_sauces', '🍯 صوص جاهز', 'Bottle', 110, 0, 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_011', 'LIQ-011', 'صوص أناناس', 'cat_liquids_sauces', '🍯 صوص جاهز', 'Bottle', 110, 0, 3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_012', 'LIQ-012', 'مكسرات لوز', 'cat_liquids_sauces', '🥜 إضافات ومكسرات', 'Kg', 300, 0, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_013', 'LIQ-013', 'مكسرات بندق', 'cat_liquids_sauces', '🥜 إضافات ومكسرات', 'Kg', 280, 0, 2, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_014', 'LIQ-014', 'لوتس مجروش', 'cat_liquids_sauces', '🥜 إضافات ومكسرات', 'Kg', 180, 0, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_015', 'LIQ-015', 'أوريو مجروش', 'cat_liquids_sauces', '🥜 إضافات ومكسرات', 'Kg', 150, 0, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_016', 'LIQ-016', 'لبن', 'cat_liquids_sauces', '🥛 مواد أساسية', 'Litre', 25, 0, 50, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_017', 'LIQ-017', 'زيت', 'cat_liquids_sauces', '🥛 مواد أساسية', 'Litre', 50, 0, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_018', 'LIQ-018', 'مانجا قطع', 'cat_liquids_sauces', '🥛 مواد أساسية', 'Kg', 60, 0, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_019', 'LIQ-019', 'فراوله قطع', 'cat_liquids_sauces', '🥛 مواد أساسية', 'Kg', 50, 0, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_020', 'LIQ-020', 'بسكويت كونو', 'cat_liquids_sauces', '🍪 إضافات تقديم', 'Box', 120, 0, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_liq_021', 'LIQ-021', 'بسكويت إيطالي', 'cat_liquids_sauces', '🍪 إضافات تقديم', 'Box', 150, 0, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Resources
INSERT INTO products (id, code, name, category_id, sub_category, unit, cost_price, reorder_point, created_at, updated_at) VALUES
('prod_res_001', 'RES-001', 'كوب بلاستيك 8 أونز', 'cat_resources', 'أكواب بلاستيك', 'Sleeve', 35, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_002', 'RES-002', 'كوب بلاستيك 12 أونز', 'cat_resources', 'أكواب بلاستيك', 'Sleeve', 45, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_003', 'RES-003', 'غطاء كوب بلاستيك 10 أونز', 'cat_resources', 'أغطية أكواب بلاستيك', 'Sleeve', 15, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_004', 'RES-004', 'غطاء كوب بلاستيك 12 أونز', 'cat_resources', 'أغطية أكواب بلاستيك', 'Sleeve', 15, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_005', 'RES-005', 'كوب كرتون مطبوع 2 بولة', 'cat_resources', 'أكواب كرتون مطبوع', 'Sleeve', 40, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_006', 'RES-006', 'علب شرقي (كيلو)', 'cat_resources', 'علب شرقي', 'Pack', 80, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_007', 'RES-007', 'علب شرقي (نصف كيلو)', 'cat_resources', 'علب شرقي', 'Pack', 65, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_008', 'RES-008', 'علب شرقي (ربع كيلو)', 'cat_resources', 'علب شرقي', 'Pack', 50, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_009', 'RES-009', 'علب ماتيلدا (MATILDA CAKE)', 'cat_resources', 'علب جاهزة', 'Roll', 100, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_010', 'RES-010', 'علب دلوعة', 'cat_resources', 'علب جاهزة', 'Roll', 95, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_011', 'RES-011', 'علب فورسيزون كيلو', 'cat_resources', 'علب جاهزة', 'Pack', 100, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_012', 'RES-012', 'علب نص دستة', 'cat_resources', 'علب جاهزة', 'Pack', 90, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_013', 'RES-013', 'علبة صوصات (100 عبوة)', 'cat_resources', 'علب صوصات', 'Pack', 50, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_014', 'RES-014', 'شنط قماش صغيرة', 'cat_resources', 'شنط', 'Kg', 70, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_015', 'RES-015', 'شنط مطبوعة صغيرة', 'cat_resources', 'شنط', 'Kg', 65, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_016', 'RES-016', 'شنط مطبوعة كبيرة', 'cat_resources', 'شنط', 'Kg', 65, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_017', 'RES-017', 'أكياس تراش (كبير)', 'cat_resources', 'أكياس', 'Kg', 40, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_018', 'RES-018', 'أكياس تراش (صغير)', 'cat_resources', 'أكياس', 'Kg', 40, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_019', 'RES-019', 'أكياس تراش (ميني)', 'cat_resources', 'أكياس', 'Kg', 40, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_020', 'RES-020', 'شاليموه', 'cat_resources', 'أدوات استخدام', 'Pack', 30, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_021', 'RES-021', 'ملاعق كبيرة', 'cat_resources', 'أدوات استخدام', 'Pack', 25, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_022', 'RES-022', 'ملاعق صغيرة', 'cat_resources', 'أدوات استخدام', 'Pack', 20, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_023', 'RES-023', 'مناديل سحب', 'cat_resources', 'مستلزمات نظافة وحماية', 'Pack', 150, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_024', 'RES-024', 'مناديل مناشف كبيرة', 'cat_resources', 'مستلزمات نظافة وحماية', 'Pack', 170, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_025', 'RES-025', 'جوانتي شفاف', 'cat_resources', 'مستلزمات نظافة وحماية', 'Box', 25, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_026', 'RES-026', 'جوانتي طبي', 'cat_resources', 'مستلزمات نظافة وحماية', 'Box', 90, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_027', 'RES-027', 'رول كاش', 'cat_resources', 'مستلزمات تشغيل وكاشير', 'Roll', 10, 30, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_028', 'RES-028', 'رول فيزا', 'cat_resources', 'مستلزمات تشغيل وكاشير', 'Roll', 8, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_029', 'RES-029', 'دفتر صرف نقدية', 'cat_resources', 'دفاتر وإداريات', 'Book', 20, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_030', 'RES-030', 'دفتر تقفيل', 'cat_resources', 'دفاتر وإداريات', 'Book', 20, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_031', 'RES-031', 'دفتر إذن استلام', 'cat_resources', 'دفاتر وإداريات', 'Book', 20, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_032', 'RES-032', 'دفتر إذن تحويل / مرتجع', 'cat_resources', 'دفاتر وإداريات', 'Book', 20, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_033', 'RES-033', 'استيكر صلاحية', 'cat_resources', 'ملصقات', 'Roll', 25, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_res_034', 'RES-034', 'استيكر لوجو', 'cat_resources', 'ملصقات', 'Pack', 80, 10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);

-- Barista
INSERT INTO products (id, code, name, category_id, sub_category, unit, cost_price, reorder_point, created_at, updated_at) VALUES
('prod_bar_001', 'BAR-001', 'كب كرتون أبيض 4 أونز', 'cat_barista', 'أكواب كرتون سادة', 'Sleeve', 30, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_bar_002', 'BAR-002', 'كب كرتون أبيض 8 أونز', 'cat_barista', 'أكواب كرتون سادة', 'Sleeve', 40, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_bar_003', 'BAR-003', 'كب كرتون أبيض 12 أونز', 'cat_barista', 'أكواب كرتون سادة', 'Sleeve', 50, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_bar_004', 'BAR-004', 'غطاء كب كرتون 4 أونز', 'cat_barista', 'أغطية أكواب كرتون', 'Sleeve', 10, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_bar_005', 'BAR-005', 'غطاء كب كرتون 8 أونز', 'cat_barista', 'أغطية أكواب كرتون', 'Sleeve', 10, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_bar_006', 'BAR-006', 'غطاء كب كرتون 12 أونز', 'cat_barista', 'أغطية أكواب كرتون', 'Sleeve', 10, 20, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_bar_007', 'BAR-007', 'شكارة بريفا وافل 10 كيلو', 'cat_barista', 'خامات تحضير', 'Bag', 650, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
('prod_bar_008', 'BAR-008', 'شكارة بريفا بان كيك 10 كيلو', 'cat_barista', 'خامات تحضير', 'Bag', 700, 5, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP);
