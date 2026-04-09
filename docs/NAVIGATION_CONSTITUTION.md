# 🏛️ دستور التنقل - Navigation Constitution

> **هذا المستند قانون أساسي للمشروع. أي انتهاك يُعتبر خطأً معمارياً.**

---

## 📜 القوانين الأساسية

### القانون #1: مركزية التنقل

> **كل عمليات التنقل يجب أن تمر عبر `navigate` من `@/lib/navigation`**

```javascript
// ✅ صحيح
import { navigate } from "@/lib/navigation";
navigate.to("/dashboard");

// ❌ ممنوع
window.location.href = "/dashboard";
router.push("/dashboard");
```

### القانون #2: لا تنقل مباشر

> **لا يُسمح لأي مكوّن بالتنقل مباشرة**

| ممنوع ❌                       | البديل ✅                              |
| ------------------------------ | -------------------------------------- |
| `window.location.href = '...'` | `navigate.to('...')`                   |
| `window.location.reload()`     | `navigate.refresh()`                   |
| `window.location.replace()`    | `navigate.replace('...')`              |
| `router.push('...')`           | `navigate.to('...')`                   |
| `router.replace('...')`        | `navigate.replace('...')`              |
| `router.refresh()`             | `navigate.refresh()`                   |
| `<a href="...">`               | `<Link href="...">` أو `navigate.to()` |

### القانون #3: تحديث الـ Parameters

> **لتحديث الفلاتر والـ searchParams، استخدم `navigate.updateParams()`**

```javascript
// ✅ صحيح - تحديث params فقط
navigate.updateParams({
  page: 2,
  search: "test",
  sortBy: "date",
});

// ❌ ممنوع - بناء URL يدوياً
const params = new URLSearchParams();
params.set("page", "2");
router.push(`/dashboard?${params.toString()}`);
```

### القانون #4: لا refresh فوري بعد التنقل

> **لا تستدعي `refresh()` مباشرة بعد `to()` - استخدم الخيار `refresh: true`**

```javascript
// ✅ صحيح
navigate.to("/dashboard/sales", { refresh: true });

// ❌ ممنوع - يسبب race condition
navigate.to("/dashboard/sales");
navigate.refresh();
```

### القانون #5: استخدام الـ Routes المعرّفة

> **استخدم `ROUTES` للمسارات الثابتة**

```javascript
import { navigate, ROUTES } from "@/lib/navigation";

// ✅ صحيح
navigate.to(ROUTES.DASHBOARD_SALES);

// ⚠️ مقبول لكن غير مفضّل
navigate.to("/dashboard/sales");
```

---

## 🔧 الاستخدامات المعتمدة

### التنقل الأساسي

```javascript
import { navigate } from "@/lib/navigation";

// التنقل إلى صفحة
navigate.to("/dashboard");

// التنقل مع parameters
navigate.to("/dashboard/sales", {
  params: { page: 1, status: "completed" },
});

// استبدال (بدون history entry)
navigate.replace("/login");

// الرجوع
navigate.back();

// التقدم
navigate.forward();

// تحديث البيانات
navigate.refresh();
```

### تحديث الفلاتر

```javascript
// تحديث parameter واحد
navigate.updateParams({ page: 2 });

// تحديث عدة parameters
navigate.updateParams({
  search: "laptop",
  category: "electronics",
  page: 1,
});

// حذف parameter (قيمة فارغة)
navigate.updateParams({ search: "" });
```

### التنقل مع refresh

```javascript
// بعد حذف عنصر
await deleteProduct(id);
navigate.to("/dashboard/products", {
  refresh: true,
  params: { success: "تم الحذف بنجاح" },
});

// بعد تسجيل الخروج
await logout();
navigate.toLogin({ refresh: true });
```

### استخدام الـ Hook

```javascript
import { useNavigation } from "@/lib/navigation";

function MyComponent() {
  const { navigate, state } = useNavigation();

  const handleClick = () => {
    navigate.to("/dashboard");
  };

  return (
    <div>
      <p>المسار الحالي: {state.currentPath}</p>
      <button onClick={handleClick}>اذهب للوحة التحكم</button>
    </div>
  );
}
```

---

## 🚫 الممنوعات المطلقة

### 1. window.location

```javascript
// ❌ ممنوع نهائياً
window.location.href = "/dashboard";
window.location.reload();
window.location.replace("/login");
location.href = "/dashboard";
```

### 2. Direct Router

```javascript
// ❌ ممنوع خارج lib/navigation
import { useRouter } from "next/navigation";
const router = useRouter();
router.push("/dashboard");
```

### 3. Native Anchor Tags للتنقل الداخلي

```javascript
// ❌ ممنوع
<a href="/dashboard">Dashboard</a>
styled.a`...`

// ✅ صحيح
<Link href="/dashboard">Dashboard</Link>
styled(Link)`...`
```

### 4. بناء URL يدوياً

```javascript
// ❌ ممنوع
const url = `/dashboard?page=${page}&search=${search}`;
navigate.to(url);

// ✅ صحيح
navigate.to("/dashboard", {
  params: { page, search },
});
```

---

## ⚖️ العقوبات

| المخالفة                          | النتيجة                          |
| --------------------------------- | -------------------------------- |
| استخدام `window.location`         | **خطأ ESLint - يمنع البناء**     |
| استخدام `router.push` مباشرة      | **تحذير ESLint**                 |
| استخدام `<a href>` للتنقل الداخلي | **يُرفض في Code Review**         |
| عدم استخدام `ROUTES`              | **تحذير - يُصحح في Code Review** |

---

## 📋 قائمة التحقق للمراجعة

قبل دمج أي Pull Request، تأكد من:

- [ ] لا يوجد `window.location` في الكود
- [ ] لا يوجد `router.push/replace/refresh` مباشر
- [ ] كل التنقل يستخدم `navigate.to()` أو `navigate.updateParams()`
- [ ] لا يوجد `<a href>` للروابط الداخلية
- [ ] تم اختبار التنقل في Browser و Electron

---

## 🏗️ هيكل النظام

```
lib/navigation/
├── index.js              # التصديرات العامة
├── types.js              # الثوابت والأنواع
├── NavigationGateway.js  # النظام المركزي
├── NavigationProvider.js # ربط React/Next.js
└── guards/
    └── authGuard.js      # حماية المسارات
```

---

## 📞 للمساعدة

إذا واجهت حالة تحتاج فيها للتنقل بطريقة غير معتمدة:

1. **لا تكسر القواعد**
2. افتح Issue لمناقشة الحالة
3. قد نحتاج لتوسيع الـ API

---

> **تذكّر: الاتساق المعماري أهم من الراحة اللحظية.**

---

_آخر تحديث: 2024_
_الإصدار: 1.0.0_
