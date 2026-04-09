# 🚀 خطة الهجرة - نظام التنقل المركزي

## نظرة عامة

هذه خطة هجرة تفصيلية لتحويل المشروع من التنقل المبعثر إلى نظام تنقل مركزي.

**الهدف:** القضاء التام على:

- `window.location.href`
- `window.location.reload()`
- `router.push/replace/refresh` المباشر
- `<a href>` للتنقل الداخلي

---

## المرحلة 1️⃣: التحضير (يوم 1)

### المهام

- [x] إنشاء `lib/navigation/` structure
- [x] إنشاء `NavigationGateway.js`
- [x] إنشاء `NavigationProvider.js`
- [x] إنشاء `types.js` (constants)
- [x] إنشاء ESLint rules
- [x] إنشاء الوثائق

### الملفات المُنشأة

```
lib/navigation/
├── index.js
├── types.js
├── NavigationGateway.js
├── NavigationProvider.js
└── guards/
    └── authGuard.js

docs/
├── NAVIGATION_CONSTITUTION.md
└── MIGRATION_PLAN.md

.eslintrc.navigation.js
```

### المخاطر

- لا مخاطر - إضافات فقط بدون تعديل

### التحقق

```bash
# يجب أن يعمل بدون أخطاء
npm run lint lib/navigation/
```

---

## المرحلة 2️⃣: تكامل البنية التحتية (يوم 2)

### المهام

1. إضافة `NavigationProvider` للـ root layout
2. تفعيل ESLint rules
3. اختبار النظام في بيئة development

### التعديلات المطلوبة

#### `app/layout.js`

```javascript
// إضافة import
import { NavigationProvider } from "@/lib/navigation";

// لف children بـ NavigationProvider
export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <StyledComponentsRegistry>
          <ThemeProviderWrapper>
            <NavigationProvider
              enableDevTools={process.env.NODE_ENV === "development"}
            >
              {children}
            </NavigationProvider>
          </ThemeProviderWrapper>
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
```

#### `.eslintrc.js`

```javascript
// دمج قواعد التنقل
const navigationRules = require("./.eslintrc.navigation.js");

module.exports = {
  // ... existing config
  rules: {
    // ... existing rules
    ...navigationRules.rules,
  },
  overrides: [
    // ... existing overrides
    ...navigationRules.overrides,
  ],
};
```

### المخاطر

- **منخفضة**: Provider إضافي لا يؤثر على الكود الموجود

### التحقق

```bash
npm run dev
# تأكد من ظهور "[NavigationGateway] Initialized" في console
```

---

## المرحلة 3️⃣: حظر السلوكيات القديمة (يوم 3)

### المهام

1. تفعيل ESLint rules بـ `error` بدلاً من `warn`
2. تشغيل lint لرؤية كل المخالفات
3. إنشاء قائمة بكل الملفات المحتاجة للتعديل

### أمر المسح

```bash
npm run lint -- --format json > lint-report.json
```

### الملفات المتوقع أن تفشل

#### `window.location.href` (6 ملفات)

1. `app/dashboard/users/UsersPageClient.js`
2. `app/dashboard/subcategories/SubCategoriesPageClient.js`
3. `app/dashboard/inventory/InventoryStockInFormClient.js`
4. `app/dashboard/brands/BrandsPageClient.js`
5. `app/dashboard/categories/CategoriesPageClient.js`
6. `components/domain/product/ProductTable.js`

#### `window.location.reload()` (4 ملفات)

1. `components/auth/errors/RateLimitError.js`
2. `components/auth/errors/AccountLockedError.js`
3. `components/domain/sale/CancelOrderModal.js`
4. `components/domain/sale/CancelSaleModal.js`

#### `router.push + router.refresh` (~15 ملف)

- معظم ملفات `*PageClient.js`

#### `styled.a` (1 ملف)

1. `app/cashier/CashierHeader.js`

### المخاطر

- **متوسطة**: قد تمنع البناء إذا فُعّلت كـ errors

### التحقق

- عدد المخالفات محدد ومعروف
- لا مفاجآت

---

## المرحلة 4️⃣: الاستبدال التدريجي (يوم 4-6)

### الأولوية 1: `window.location.href` (أولوية قصوى)

#### الملف: `app/dashboard/users/UsersPageClient.js`

```javascript
// ❌ قبل (سطر 72)
window.location.href = `/dashboard/users?${params.toString()}`;

// ✅ بعد
import { navigate } from "@/lib/navigation";
// ...
navigate.to("/dashboard/users", {
  params: Object.fromEntries(params),
  refresh: true,
});
```

#### الملف: `components/domain/product/ProductTable.js`

```javascript
// ❌ قبل (سطر 348)
window.location.href = `/dashboard/products?${params.toString()}`;

// ✅ بعد
navigate.to("/dashboard/products", {
  params: Object.fromEntries(params),
  refresh: true,
});
```

### الأولوية 2: `styled.a` → `styled(Link)`

#### الملف: `app/cashier/CashierHeader.js`

```javascript
// ❌ قبل (سطر 81)
const DashboardLink = styled.a`
  ...
`;

// ✅ بعد
import Link from "next/link";
const DashboardLink = styled(Link)`
  ...
`;
```

### الأولوية 3: `router.refresh()` patterns

#### نمط الاستبدال الموحد

```javascript
// ❌ قبل
router.push(`/dashboard/sales?${params.toString()}`);
router.refresh();

// ✅ بعد
navigate.updateParams(
  {
    page: params.get("page"),
    search: params.get("search"),
    // ... etc
  },
  { refresh: true }
);
```

### الأولوية 4: `window.location.reload()`

```javascript
// ❌ قبل
window.location.reload();

// ✅ بعد
navigate.refresh();
```

### المخاطر

- **متوسطة**: أي خطأ في التحويل قد يكسر الصفحة
- **حل**: تحويل ملف واحد، اختبار، ثم الانتقال للتالي

### التحقق لكل ملف

```bash
npm run lint -- path/to/file.js
npm run dev
# اختبار يدوي للصفحة المعدّلة
```

---

## المرحلة 5️⃣: الإنفاذ الصارم (يوم 7)

### المهام

1. تحويل كل ESLint rules إلى `error`
2. إضافة pre-commit hook
3. إضافة CI check

### Pre-commit Hook (husky)

```bash
npm install husky lint-staged --save-dev
npx husky install
npx husky add .husky/pre-commit "npx lint-staged"
```

#### `package.json`

```json
{
  "lint-staged": {
    "*.{js,jsx}": ["eslint --fix", "eslint"]
  }
}
```

### GitHub Actions (CI)

```yaml
# .github/workflows/lint.yml
name: Lint
on: [push, pull_request]
jobs:
  lint:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm ci
      - run: npm run lint
```

### المخاطر

- **منخفضة**: enforcement يمنع المشاكل المستقبلية

### التحقق

```bash
# يجب أن يفشل إذا حاول أحد استخدام window.location
echo "window.location.href = '/test';" >> test.js
npm run lint test.js  # يجب أن يفشل
rm test.js
```

---

## المرحلة 6️⃣: التحقق النهائي (يوم 8)

### قائمة التحقق الشاملة

#### الكود

- [ ] `grep -r "window.location.href" app/ components/` = لا نتائج
- [ ] `grep -r "window.location.reload" app/ components/` = لا نتائج
- [ ] `grep -r "styled.a" app/ components/` = لا نتائج
- [ ] `npm run lint` = 0 errors

#### الاختبار الوظيفي

- [ ] فلاتر المبيعات - تعمل بدون reload
- [ ] فلاتر الفواتير - تعمل بدون reload
- [ ] حذف منتج - يعود للقائمة بدون reload
- [ ] حذف مستخدم - يعود للقائمة بدون reload
- [ ] تعليق مستخدم - يعمل بدون reload
- [ ] إلغاء طلب - يعمل بدون reload
- [ ] تسجيل الخروج - يذهب للـ login
- [ ] الانتقال من Cashier للـ Dashboard - بدون reload

#### اختبار Electron

- [ ] كل الاختبارات أعلاه في Electron
- [ ] Back/Forward يعملان
- [ ] لا reload غير متوقع

#### Performance

- [ ] Network tab: لا document requests عند التنقل الداخلي
- [ ] Console: لا `beforeunload` events غير متوقعة

---

## 📊 ملخص الجهد

| المرحلة      | الأيام | الملفات   | المخاطر |
| ------------ | ------ | --------- | ------- |
| 1. التحضير   | 1      | ~10 جديدة | لا شيء  |
| 2. التكامل   | 1      | 2         | منخفضة  |
| 3. الحظر     | 1      | 0         | منخفضة  |
| 4. الاستبدال | 3      | ~25       | متوسطة  |
| 5. الإنفاذ   | 1      | 3         | منخفضة  |
| 6. التحقق    | 1      | 0         | لا شيء  |

**المجموع: 8 أيام عمل**

---

## 🆘 خطة الطوارئ

إذا حدث regression في production:

1. **لا تُعطّل ESLint** - المشكلة في التحويل
2. راجع الملف المُعدّل
3. تأكد من:
   - `navigate.to()` يستخدم المسار الصحيح
   - `params` مُمررة صحيحاً
   - `refresh: true` مضاف إذا كان مطلوباً
4. إذا لزم الأمر: rollback الملف الواحد فقط

---

_آخر تحديث: 2024_
