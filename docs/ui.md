# 📱 دليل تصميم واجهة المستخدم (UI/UX)

## نظام إدارة المخزون والعمليات - Inventory ERP

---

## 📑 جدول المحتويات

1. [نظرة عامة على فلسفة الـ UX](#ux-philosophy)
2. [لوحة الألوان والثيم](#color-palette)
3. [الخطوط والتايبوغرافي](#typography)
4. [الهيكل العام للواجهة (Global Layout)](#global-layout)
5. [المكونات المشتركة](#shared-components)
6. [التنسيق الشرطي والتلميحات البصرية](#conditional-formatting)
7. [الصفحات الرئيسية وتدفقات المستخدم](#main-pages)
8. [الاستجابة للأجهزة (Responsiveness)](#responsiveness)
9. [إرشادات الوصولية (Accessibility)](#accessibility)
10. [أفضل الممارسات والـ Design Principles](#design-principles)

---

<a name="ux-philosophy"></a>

## 🎯 نظرة عامة على فلسفة الـ UX

الهدف الأساسي: **جعل النظام يشبه Google Sheets في البساطة والسرعة، مع احترافية وأمان نظام ERP حقيقي**.

### المبادئ الرئيسية

- **البساطة أولاً**: إدخال بيانات سريع، جداول تفاعلية، وحقول محسوبة تلقائيًا غير قابلة للتعديل.
- **التركيز على المهام اليومية**: الجرد اليومي، تسجيل المبيعات، وتقفيل الشيفت يجب أن يتم في أقل من 10 دقائق.
- **الذكاء البصري**: تنبيهات فورية، ألوان شرطية، وتلميحات contextual لتقليل الأخطاء.
- **فصل الصلاحيات بصريًا**: أزرار الاعتماد تظهر فقط للـ Manager، وحقول حساسة read-only للـ Cashier.
- **تجربة مألوفة**: Grid-based UI مع inline editing، مشابهة لـ Excel/Sheets للمستخدمين غير التقنيين.

---

<a name="color-palette"></a>

## 🎨 لوحة الألوان والثيم

### الألوان الأساسية (Tailwind-based)

```css
Primary:   #1E40AF (أزرق غامق)    → أزرار رئيسية، header
Secondary: #3B82F6 (أزرق فاتح)    → hover states، links
Success:   #22C55E (أخضر)          → زيادة، نجاح، approved
Warning:   #FBBF24 (أصفر/برتقالي) → تحذير، انحراف متوسط
Error:     #EF4444 (أحمر)         → عجز، خطأ، required notes missing
Neutral:   #6B7280 (رمادي)        → نصوص ثانوية، borders

Background: #F9FAFB (رمادي فاتح جدًا)
Auto Cells: #FEF3C7 (أصفر فاتح)   → حقول محسوبة تلقائيًا
Read-only:  #F3F4F6 (رمادي فاتح)

Dark Mode (اختياري للشيفتات الليلية)

خلفية: #111827 (رمادي غامق)
نصوص: #F3F4F6
زر تبديل في الـ Sidebar (أيقونة شمس/قمر)



🔤 الخطوط والتايبوغرافي

الخط الرئيسي: Inter (من Google Fonts) أو system font stack للأداء.
الأحجام:
Page Title: text-2xl font-bold
Section Title: text-xl font-semibold
Table Header: text-sm font-medium uppercase tracking-wider
Body: text-base
Hints/Notes: text-sm text-gray-600 italic

دعم كامل للغة العربية (RTL عند الحاجة، لكن الواجهة LTR مع نصوص عربية).



🏗️ الهيكل العام للواجهة (Global Layout)
text+-----------------------------------------------------------+
| Header (Top Bar)                                          |
| - شعار | اسم الفرع (dropdown) | تاريخ اليوم | Notifications | User Avatar |
+-----------------------------------------------------------+
|                                                           |
| +---------------+ +-------------------------------------+ |
| | Sidebar       | | Main Content Area                   | |
| | (ثابت يسار)  | | - Breadcrumbs                       | |
| | - Dashboard   | | - Page Title                        | |
| | - Inventory   | | - Quick Actions / Filters           | |
| | - Sales       | | - Content (Grid / Cards / Forms)     | |
| | - Cash        | | - Export Buttons (Excel / PDF)      | |
| | - Documents   | |                                     | |
| | - Attendance  | +-------------------------------------+ |
| | - Tasks       |                                           |
| | - Reports     |                                           |
| | - Settings    |                                           |
| +---------------+                                           |
+-----------------------------------------------------------+
| Footer (اختياري): نسخة النظام | روابط مساعدة                  |
+-----------------------------------------------------------+

Sidebar: عمودي ثابت، أيقونات Lucide + نصوص، collapsible على الموبايل.
Header: ثابت، مع Global Search bar (بحث في المنتجات/الأذونات).



🧩 المكونات المشتركة (Shadcn/ui Based)

Data Grid (Tanstack Table)
Virtual scrolling لـ 50+ منتج.
Inline editing للحقول القابلة للتعديل.
Frozen first column (اسم المنتج).

Cards (KPI Dashboard)
بطاقات كبيرة مع أرقام رئيسية، أيقونة، ولون شرطي.

Modals / Slide-overs
لإنشاء إذن، طلبية، أو تقفيل شيفت (من اليمين).

Buttons
Primary: "حفظ" / "اعتماد"
Secondary: "إلغاء"
Destructive: "رفض" (للـ Manager فقط)

Toast Notifications
نجاح: أخضر
خطأ: أحمر مع تفاصيل

Hints System
أيقونة ؟ بجانب الحقول الحساسة تفتح tooltip.
Contextual hints عند أول استخدام (controlled by user settings).




⚡ التنسيق الشرطي والتلميحات البصرية








































الحالةاللونمثالانحراف > 5%أحمرvariance cell + border أحمرانحراف 2-5%برتقاليخلفية صفراءانحراف < 2%أخضرخلفية خضراء فاتحةمخزون تحت reorder pointأحمرbadge أحمر في الصفحقل autoأصفر فاتحitalic + cursor not-allowedملاحظات إلزامية مفقودةborder أحمرحقل notes يهتز قليلاً


📄 الصفحات الرئيسية وتدفقات المستخدم

Dashboard (/dashboard)
4-6 KPI cards (مخزون، عجز اليوم، أفضل موظفين، مهام متبقية).
Activity timeline (آخر 10 حركات).
Quick Actions: "جرد يومي"، "تقفيل شيفت"، "طلبية جديدة".

Daily Inventory Grid (/inventory/daily)
الجدول الرئيسي كما في المهمة الأولى.
أزرار: حفظ مسودة، طلب اعتماد، اعتماد نهائي (Manager only).

Sales Entry (/sales/daily)
جدول مشابه، إدخال مبيعات لكل منتج + مصادر خارجية (Talabat, etc.).

Cash Closure (/cash/closure)
Form خطوات: إدخال نقدية فعلية → حساب variance → ملاحظات إلزامية → اعتماد.

Documents (/documents)
Tabs: تحويل، استلام، مرتجع، هالك.
Wizard form مع stepper.

Tasks & Attendance
Kanban-style للمهام، Calendar view للحضور.

Reports
فلاتر متقدمة + Export buttons بارزة (Excel/PDF icons).




📱 الاستجابة للأجهزة (Responsiveness)

Desktop/Tablet: Layout كامل (Sidebar + Main).
Mobile:
Sidebar → Bottom navigation bar.
جداول → Cards عمودية مع swipe.
أزرار كبيرة (min touch target 48px).
Floating Action Button للإجراءات السريعة (جرد، تقفيل).




♿ إرشادات الوصولية (Accessibility)

ARIA labels لكل مكون تفاعلي.
Keyboard navigation كامل (Tab، Enter للـ editing).
Contrast ratio ≥ 4.5:1.
Alt text للأيقونات والـ charts.
Screen reader friendly (table headers scoped).



✅ أفضل الممارسات والـ Design Principles

Progressive Disclosure: إظهار تفاصيل إضافية فقط عند الحاجة (expandable rows).
Feedback فوري: Loading spinners، success toasts.
Error Prevention: ملاحظات إلزامية قبل الحفظ، confirmation dialogs للاعتماد.
Consistency: نفس النمط في كل الـ grids (auto cells صفراء، etc.).
Performance: Virtual scrolling، lazy loading للـ reports.



- **Sidebar**: Lucide icons + نصوص، collapsible على الموبايل → bottom navigation.
- **Header**: Global Search (autocomplete للمنتجات/الأذونات)، Notifications dropdown.

---

<a name="shared-components"></a>
## 🧩 المكونات المشتركة (Shadcn/ui + Custom)

- **Data Grid**: Tanstack Table مع virtual scrolling، inline editing، frozen first column.
- **KPI Cards**: أيقونة + رقم كبير + عنوان + لون شرطي + animated counter.
- **Buttons**: Primary (blue)، Success (green)، Destructive (red)، مع loading states.
- **Toast Notifications**: Success (green)، Error (red)، Info (blue).
- **Modals/Slide-overs**: للـ Wizards والتفاصيل (من اليمين).
- **FAB (Floating Action Button)**: على الموبايل للإجراءات السريعة.

---

<a name="conditional-formatting"></a>
## ⚡ التنسيق الشرطي والتلميحات البصرية

| الحالة                        | المؤشر البصري                          | التطبيق                     |
|-------------------------------|-----------------------------------------|-----------------------------|
| Variance > 5%                 | خلفية حمراء فاتحة + border أحمر       | خلية Variance               |
| Variance 2-5%                 | خلفية برتقالية                         | خلية Variance               |
| Variance < 2%                 | خلفية خضراء فاتحة                      | خلية Variance               |
| Stock < Reorder Point         | Badge أحمر "Low Stock"                  | صف المنتج                  |
| Auto-calculated field         | خلفية صفراء (#FEF3C7) + italic + cursor not-allowed | كل الحقول المحسوبة         |
| Mandatory notes missing       | Border أحمر + shake animation           | حقل Notes                   |

---

<a name="main-pages"></a>
## 📄 الصفحات الرئيسية وتدفقات المستخدم

1. **Dashboard (/dashboard)**
   - KPI Cards (4-6): Total Inventory Value، Daily Variance، Pending Approvals، Best Employees، Tasks Due.
   - Activity Timeline: آخر 10 حركات (مع avatar + timestamp).
   - Quick Actions: أزرار كبيرة (Daily Inventory، Cash Closure، New Document، New Order).
   - Export: للـ timeline أو KPIs.

2. **Daily Inventory Grid (/inventory/daily)**
   - أعمدة: Product، Morning Count (editable)، Shift Handover (auto)، Evening Count (editable)، Sales Reported (auto)، Expected Closing (auto)، Variance (auto)، % Variance، Notes (mandatory if >2%)، Last Update.
   - أزرار: Save Draft، Request Approval، Approve (Manager only، يُقفل اليوم).
   - Mobile: Card per product مع swipe للـ edit.

3. **Sales Entry (/sales/daily)**
   - أعمدة: Product، Sold Quantity (editable)، Source (dropdown: In-House/Talabat/etc.)، Price (auto)، Total (auto)، Notes.
   - Conditional: Highlight deviations من المتوقع.

4. **Cash Closure (/cash/closure)**
   - Form: Cashier (auto)، Shift، Expected Cash (auto)، Actual Cash (input)، Variance (auto)، Expenses، Notes (mandatory if variance ≠ 0).
   - Highlight variance red إذا عجز.

5. **Documents Wizard (/documents/**
   - Tabs: Transfer، Receipt، Return، Waste.
   - Stepper: Type → Branches → Products Grid → Review → Submit.
   - Validation per step، preview قبل الإرسال.

6. **Tasks & Attendance**
   - Tasks: Kanban (To Do / In Progress / Done)، drag & drop، modal للتفاصيل + Rate.
   - Attendance: Calendar view + table، highlight absences (أحمر/أصفر).

7. **Reports (/reports)**
   - Filters متقدمة (Branch، Date Range، Category، Employee).
   - Tabs: Inventory، Financial، Performance.
   - Charts (Recharts): Line/Bar + KPI Cards.
   - Export Buttons بارزة (Excel/PDF icons) في أعلى اليمين.

---

<a name="responsiveness"></a>
## 📱 الاستجابة للأجهزة المختلفة

- **Desktop/Tablet**: Sidebar ثابت، جداول كاملة.
- **Mobile**:
  - Sidebar → Bottom Navigation Bar (icons only + badges).
  - Grids → Vertical Cards مع swipe actions (edit/delete).
  - Buttons: Minimum touch target 48px.
  - FAB: أسفل اليمين للإجراءات الرئيسية.

---

<a name="notifications-hints"></a>
## 🔔 الإشعارات والتلميحات الذكية

- **Toasts**: Top-right، auto-dismiss بعد 5 ثوانٍ.
- **Contextual Hints**: أيقونة ؟ بجانب الحقول → tooltip (hover/focus).
- **First-time Hints**: Guided tour بسيط (optional، controlled by settings).
- **Notifications Dropdown**: Pending approvals، low stock، absences.

---

<a name="accessibility-performance"></a>
## ♿ إرشادات الوصولية والأداء

- **Accessibility**: ARIA labels، keyboard navigation، contrast ≥ 4.5:1، alt text للـ charts.
- **Performance**: Virtual scrolling، lazy loading للـ reports، code splitting.

---

<a name="implementation-notes"></a>
## 🔧 ملخص التنفيذ التقني (Shadcn/ui + Tailwind)

- استخدم `cn()` utility للـ conditional classes.
- كل Grid: Tanstack Table + custom cell renderers للـ formatting.
- State Management: React Hook Form + Zod للـ forms، Zustand للـ global state إذا لزم.
- Icons: Lucide React فقط.

هذا الدليل النهائي الموحد والمحسن، جاهز للتنفيذ أو تحويله إلى Figma prototype. يجمع أفضل العناصر من الوصف المقدم مع تحسين التناسق والوضوح.
```
