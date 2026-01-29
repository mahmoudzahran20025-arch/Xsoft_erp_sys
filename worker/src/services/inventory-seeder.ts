/**
 * Inventory Seeder Service
 * 
 * Populates the system with real product data provided by the user.
 */

import { getDbInstance, schema } from '../db';

interface SeedCategory {
    id: string;
    name: string;
    subCategories?: SeedCategory[];
    products: { name: string; unit: string; cost?: number; price?: number; reorder?: number; subCategory?: string }[];
}

const REAL_DATA: SeedCategory[] = [
    {
        id: 'cat_canned',
        name: 'المعلبات والحلويات الجاهزة',
        products: [
            { name: 'مدلعة', unit: 'Pcs', cost: 30, price: 55, reorder: 10, subCategory: 'حلويات جاهزة' },
            { name: 'قشطوطة', unit: 'Pcs', cost: 25, price: 50, reorder: 10, subCategory: 'حلويات جاهزة' },
            { name: 'تشيز كيك لوتس', unit: 'Pcs', cost: 35, price: 70, reorder: 5, subCategory: 'حلويات جاهزة' },
            { name: 'تشيز كيك راسبيري', unit: 'Pcs', cost: 35, price: 70, reorder: 5, subCategory: 'حلويات جاهزة' },
            { name: 'ريد فيلفيت', unit: 'Pcs', cost: 30, price: 65, reorder: 5, subCategory: 'حلويات جاهزة' },
            { name: 'مولتن كيك', unit: 'Pcs', cost: 40, price: 80, reorder: 5, subCategory: 'حلويات جاهزة' },
            { name: 'فادج', unit: 'Pcs', cost: 30, price: 65, reorder: 5, subCategory: 'حلويات جاهزة' },
            { name: 'فادج بستاشيو', unit: 'Pcs', cost: 35, price: 75, reorder: 5, subCategory: 'حلويات جاهزة' },
            { name: 'ارز باللبن', unit: 'Pcs', cost: 10, price: 25, reorder: 20, subCategory: 'حلويات جاهزة' },
            { name: 'ديسباسيتو', unit: 'Pcs', cost: 30, price: 65, reorder: 5, subCategory: 'حلويات جاهزة' },
            { name: 'كب كنافة سادة', unit: 'Pcs', cost: 15, price: 40, reorder: 10, subCategory: 'حلويات جاهزة' },
            { name: 'كب كيك', unit: 'Pcs', cost: 15, price: 35, reorder: 10, subCategory: 'حلويات جاهزة' },
            { name: 'طاجن نوتيلا', unit: 'Pcs', cost: 40, price: 90, reorder: 5, subCategory: 'حلويات جاهزة' },
            { name: 'طاجن ام علي', unit: 'Pcs', cost: 35, price: 75, reorder: 5, subCategory: 'حلويات جاهزة' },
        ]
    },
    {
        id: 'cat_ice_cream',
        name: 'آيس كريم (Ice Cream)',
        products: [
            { name: 'ايس كريم فانيليا', unit: 'Kg', cost: 60, price: 0, reorder: 20, subCategory: 'آيس كريم' },
            { name: 'ايس كريم شيكولاتة', unit: 'Kg', cost: 70, price: 0, reorder: 20, subCategory: 'آيس كريم' },
            { name: 'ايس كريم فراولة', unit: 'Kg', cost: 65, price: 0, reorder: 20, subCategory: 'آيس كريم' },
            { name: 'ايس كريم مانجا', unit: 'Kg', cost: 75, price: 0, reorder: 20, subCategory: 'آيس كريم' },
            { name: 'ايس كريم توت', unit: 'Kg', cost: 80, price: 0, reorder: 10, subCategory: 'آيس كريم' },
            { name: 'ايس كريم زبادي', unit: 'Kg', cost: 65, price: 0, reorder: 10, subCategory: 'آيس كريم' },
            { name: 'ايس كريم ليمون نعناع', unit: 'Kg', cost: 60, price: 0, reorder: 10, subCategory: 'آيس كريم' },
        ]
    },
    {
        id: 'cat_liquids_sauces',
        name: 'الإضافات والسوائل (Liquids & Toppings)',
        products: [
            // 🟤 صوص
            { name: 'عسل نحل أبيض', unit: 'Kg', cost: 100, reorder: 5, subCategory: '🟤 صوص' },
            { name: 'معجون نوتيلا', unit: 'Buck', cost: 950, reorder: 2, subCategory: '🟤 صوص' },
            { name: 'معجون لوتس', unit: 'Buck', cost: 1050, reorder: 2, subCategory: '🟤 صوص' },
            { name: 'صوص كراميل', unit: 'Bottle', cost: 120, reorder: 5, subCategory: '🟤 صوص' },
            { name: 'صوص كيندر', unit: 'Bottle', cost: 140, reorder: 5, subCategory: '🟤 صوص' },
            { name: 'فسدق إسبريد', unit: 'Bottle', cost: 200, reorder: 5, subCategory: '🟤 صوص' },

            // 🍯 صوص جاهز
            { name: 'صوص توت أحمر', unit: 'Bottle', cost: 110, reorder: 3, subCategory: '🍯 صوص جاهز' },
            { name: 'صوص توت أزرق', unit: 'Bottle', cost: 110, reorder: 3, subCategory: '🍯 صوص جاهز' },
            { name: 'صوص فراولة', unit: 'Bottle', cost: 100, reorder: 5, subCategory: '🍯 صوص جاهز' },
            { name: 'صوص خوخ', unit: 'Bottle', cost: 110, reorder: 3, subCategory: '🍯 صوص جاهز' },
            { name: 'صوص أناناس', unit: 'Bottle', cost: 110, reorder: 3, subCategory: '🍯 صوص جاهز' },

            // 🥜 إضافات ومكسرات
            { name: 'مكسرات لوز', unit: 'Kg', cost: 300, reorder: 2, subCategory: '🥜 إضافات ومكسرات' },
            { name: 'مكسرات بندق', unit: 'Kg', cost: 280, reorder: 2, subCategory: '🥜 إضافات ومكسرات' },
            { name: 'لوتس مجروش', unit: 'Kg', cost: 180, reorder: 5, subCategory: '🥜 إضافات ومكسرات' },
            { name: 'أوريو مجروش', unit: 'Kg', cost: 150, reorder: 5, subCategory: '🥜 إضافات ومكسرات' },

            // 🥛 مواد أساسية
            { name: 'لبن', unit: 'Litre', cost: 25, reorder: 50, subCategory: '🥛 مواد أساسية' },
            { name: 'زيت', unit: 'Litre', cost: 50, reorder: 20, subCategory: '🥛 مواد أساسية' },
            { name: 'مانجا قطع', unit: 'Kg', cost: 60, reorder: 10, subCategory: '🥛 مواد أساسية' },
            { name: 'فراوله قطع', unit: 'Kg', cost: 50, reorder: 10, subCategory: '🥛 مواد أساسية' },

            // 🍪 إضافات تقديم
            { name: 'بسكويت كونو', unit: 'Box', cost: 120, reorder: 10, subCategory: '🍪 إضافات تقديم' },
            { name: 'بسكويت إيطالي', unit: 'Box', cost: 150, reorder: 10, subCategory: '🍪 إضافات تقديم' },
        ]
    },
    {
        id: 'cat_resources',
        name: 'مستلزمات التشغيل والتغليف (Operational Supplies)',
        products: [
            // 3️⃣ أكواب وأغطية (Cups & Lids) -> Split into sub-cats
            { name: 'كوب بلاستيك 8 أونز', unit: 'Sleeve', cost: 35, reorder: 20, subCategory: 'أكواب بلاستيك' },
            { name: 'كوب بلاستيك 12 أونز', unit: 'Sleeve', cost: 45, reorder: 20, subCategory: 'أكواب بلاستيك' },
            { name: 'غطاء كوب بلاستيك 10 أونز', unit: 'Sleeve', cost: 15, reorder: 20, subCategory: 'أغطية أكواب بلاستيك' },
            { name: 'غطاء كوب بلاستيك 12 أونز', unit: 'Sleeve', cost: 15, reorder: 20, subCategory: 'أغطية أكواب بلاستيك' },
            { name: 'كوب كرتون مطبوع 2 بولة', unit: 'Sleeve', cost: 40, reorder: 20, subCategory: 'أكواب كرتون مطبوع' },

            // 5️⃣ علب وتغليف الحلويات
            { name: 'علب شرقي (كيلو)', unit: 'Pack', cost: 80, reorder: 10, subCategory: 'علب شرقي' },
            { name: 'علب شرقي (نصف كيلو)', unit: 'Pack', cost: 65, reorder: 10, subCategory: 'علب شرقي' },
            { name: 'علب شرقي (ربع كيلو)', unit: 'Pack', cost: 50, reorder: 10, subCategory: 'علب شرقي' },
            { name: 'علب ماتيلدا (MATILDA CAKE)', unit: 'Roll', cost: 100, reorder: 10, subCategory: 'علب جاهزة' },
            { name: 'علب دلوعة', unit: 'Roll', cost: 95, reorder: 10, subCategory: 'علب جاهزة' },
            { name: 'علب فورسيزون كيلو', unit: 'Pack', cost: 100, reorder: 10, subCategory: 'علب جاهزة' },
            { name: 'علب نص دستة', unit: 'Pack', cost: 90, reorder: 10, subCategory: 'علب جاهزة' },
            { name: 'علبة صوصات (100 عبوة)', unit: 'Pack', cost: 50, reorder: 10, subCategory: 'علب صوصات' },

            // 6️⃣ شنط وأكياس
            { name: 'شنط قماش صغيرة', unit: 'Kg', cost: 70, reorder: 10, subCategory: 'شنط' },
            { name: 'شنط مطبوعة صغيرة', unit: 'Kg', cost: 65, reorder: 10, subCategory: 'شنط' },
            { name: 'شنط مطبوعة كبيرة', unit: 'Kg', cost: 65, reorder: 10, subCategory: 'شنط' },
            { name: 'أكياس تراش (كبير)', unit: 'Kg', cost: 40, reorder: 10, subCategory: 'أكياس' },
            { name: 'أكياس تراش (صغير)', unit: 'Kg', cost: 40, reorder: 10, subCategory: 'أكياس' },
            { name: 'أكياس تراش (ميني)', unit: 'Kg', cost: 40, reorder: 10, subCategory: 'أكياس' },

            // 7️⃣ أدوات استخدام (Utensils)
            { name: 'شاليموه', unit: 'Pack', cost: 30, reorder: 10, subCategory: 'أدوات استخدام' },
            { name: 'ملاعق كبيرة', unit: 'Pack', cost: 25, reorder: 20, subCategory: 'أدوات استخدام' },
            { name: 'ملاعق صغيرة', unit: 'Pack', cost: 20, reorder: 20, subCategory: 'أدوات استخدام' },

            // 8️⃣ مستلزمات نظافة وحماية
            { name: 'مناديل سحب', unit: 'Pack', cost: 150, reorder: 10, subCategory: 'مستلزمات نظافة وحماية' },
            { name: 'مناديل مناشف كبيرة', unit: 'Pack', cost: 170, reorder: 10, subCategory: 'مستلزمات نظافة وحماية' },
            { name: 'جوانتي شفاف', unit: 'Box', cost: 25, reorder: 20, subCategory: 'مستلزمات نظافة وحماية' },
            { name: 'جوانتي طبي', unit: 'Box', cost: 90, reorder: 5, subCategory: 'مستلزمات نظافة وحماية' },

            // 9️⃣ مستلزمات تشغيل وكاشير
            { name: 'رول كاش', unit: 'Roll', cost: 10, reorder: 30, subCategory: 'مستلزمات تشغيل وكاشير' },
            { name: 'رول فيزا', unit: 'Roll', cost: 8, reorder: 20, subCategory: 'مستلزمات تشغيل وكاشير' },

            // 🔟 دفاتر وإداريات
            { name: 'دفتر صرف نقدية', unit: 'Book', cost: 20, reorder: 5, subCategory: 'دفاتر وإداريات' },
            { name: 'دفتر تقفيل', unit: 'Book', cost: 20, reorder: 5, subCategory: 'دفاتر وإداريات' },
            { name: 'دفتر إذن استلام', unit: 'Book', cost: 20, reorder: 5, subCategory: 'دفاتر وإداريات' },
            { name: 'دفتر إذن تحويل / مرتجع', unit: 'Book', cost: 20, reorder: 5, subCategory: 'دفاتر وإداريات' },

            // 1️⃣1️⃣ ملصقات (Stickers)
            { name: 'استيكر صلاحية', unit: 'Roll', cost: 25, reorder: 10, subCategory: 'ملصقات' },
            { name: 'استيكر لوجو', unit: 'Pack', cost: 80, reorder: 10, subCategory: 'ملصقات' },
        ]
    },
    {
        id: 'cat_barista',
        name: 'مستلزمات الباريستا (Barista Supplies)',
        products: [
            // 4️⃣ مستلزمات الباريستا
            { name: 'كب كرتون أبيض 4 أونز', unit: 'Sleeve', cost: 30, reorder: 20, subCategory: 'أكواب كرتون سادة' },
            { name: 'كب كرتون أبيض 8 أونز', unit: 'Sleeve', cost: 40, reorder: 20, subCategory: 'أكواب كرتون سادة' },
            { name: 'كب كرتون أبيض 12 أونز', unit: 'Sleeve', cost: 50, reorder: 20, subCategory: 'أكواب كرتون سادة' },

            { name: 'غطاء كب كرتون 4 أونز', unit: 'Sleeve', cost: 10, reorder: 20, subCategory: 'أغطية أكواب كرتون' },
            { name: 'غطاء كب كرتون 8 أونز', unit: 'Sleeve', cost: 10, reorder: 20, subCategory: 'أغطية أكواب كرتون' },
            { name: 'غطاء كب كرتون 12 أونز', unit: 'Sleeve', cost: 10, reorder: 20, subCategory: 'أغطية أكواب كرتون' },

            { name: 'شكارة بريفا وافل 10 كيلو', unit: 'Bag', cost: 650, reorder: 5, subCategory: 'خامات تحضير' },
            { name: 'شكارة بريفا بان كيك 10 كيلو', unit: 'Bag', cost: 700, reorder: 5, subCategory: 'خامات تحضير' },
        ]
    }
];

export class InventorySeeder {
    static async seedRealData(branchId: string, _createdBy: string) {
        console.log('[Seeder] Starting Real Data Seeding...');
        const db = getDbInstance();
        const now = new Date().toISOString();
        let totalCategories = 0;
        let totalProducts = 0;

        for (const cat of REAL_DATA) {
            // 1. Ensure Category
            await db.insert(schema.categories).values({
                id: cat.id,
                name: cat.name,
                active: true,
                created_at: now,
                updated_at: now,
            }).onConflictDoNothing();
            totalCategories++;

            // 2. Insert Products
            for (let i = 0; i < cat.products.length; i++) {
                const p = cat.products[i];
                const prefix = cat.id.replace('cat_', '').substring(0, 2).toUpperCase();
                const code = `${prefix}-${String(i + 1).padStart(3, '0')}`;
                const productId = `prod_${cat.id.replace('cat_', '')}_${String(i + 1).padStart(3, '0')}`;

                await db.insert(schema.products).values({
                    id: productId,
                    code,
                    name: p.name,
                    category_id: cat.id,
                    sub_category: p.subCategory, // New field
                    product_type: 'physical',
                    unit: p.unit,
                    cost_price: p.cost || 0,
                    selling_price: p.price || 0,
                    reorder_point: p.reorder || 0,
                    tracking_method: 'perpetual',
                    active: true,
                    created_at: now,
                    updated_at: now,
                }).onConflictDoUpdate({
                    target: schema.products.id,
                    set: {
                        name: p.name,
                        unit: p.unit,
                        sub_category: p.subCategory, // Update sub_category on re-seed
                        cost_price: p.cost || 0,
                        selling_price: p.price || 0,
                        active: true,
                        updated_at: now
                    }
                });

                // 3. Ensure Balance record for the branch
                await db.insert(schema.inventoryBalances).values({
                    branch_id: branchId,
                    product_id: productId,
                    quantity: 0,
                    last_updated_at: now,
                    version: 1
                }).onConflictDoNothing();

                // 4. Ensure Daily Snapshot for today
                // Simple snapshot ID generation: snap_YYYYMMDD_PRODUCTID
                const datePart = now.split('T')[0].replace(/-/g, '');
                const suffix = productId.replace('prod_', '').replace(/_/g, '');
                const snapshotId = `snap_${datePart}_${suffix}`;

                await db.insert(schema.inventoryDailySnapshots).values({
                    id: snapshotId,
                    snapshot_date: now,
                    branch_id: branchId,
                    product_id: productId,
                    morning_count: 0,
                    shift_handover: 0,
                    evening_count: 0,
                    sales_reported: 0,
                    expected_closing: 0,
                    actual_closing: 0,
                    variance: 0,
                    variance_percentage: 0,
                    status: 'draft',
                    created_by: _createdBy,
                    created_at: now,
                    updated_at: now
                }).onConflictDoNothing();

                totalProducts++;
            }
        }

        return { totalCategories, totalProducts };
    }
}
