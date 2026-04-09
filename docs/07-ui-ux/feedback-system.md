# نظام الملاحظات البصرية (UI Feedback System)

## نظرة عامة

تم إنشاء نظام شامل للملاحظات البصرية لتحسين تجربة المستخدم في التطبيق. يوفر النظام ردود فعل فورية وواضحة لجميع التفاعلات.

## المكونات المتوفرة

### 1. Toast Notifications (الإشعارات)

نظام إشعارات غير متطفل لعرض رسائل النجاح والخطأ والتحذير.

**الاستخدام:**

```javascript
"use client";

import { useToast } from "@/components/ui";

function MyComponent() {
  const { addToast } = useToast();

  const handleSuccess = () => {
    addToast({
      variant: "success", // "success" | "error" | "warning" | "info"
      title: "تم بنجاح",
      message: "تم الحفظ بنجاح",
      duration: 5000, // اختياري، القيمة الافتراضية: 5000ms
    });
  };

  const handleError = () => {
    addToast({
      variant: "error",
      title: "خطأ",
      message: "حدث خطأ أثناء العملية",
    });
  };
}
```

### 2. Button Loading State (حالة التحميل للأزرار)

تم تحسين مكون Button لدعم حالة التحميل تلقائياً.

**الاستخدام:**

```javascript
import { Button } from "@/components/ui";
import { useState } from "react";

function MyComponent() {
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      await someAsyncOperation();
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      variant="primary"
      loading={isLoading}
      onClick={handleSubmit}
    >
      حفظ
    </Button>
  );
}
```

**الفوائد:**
- إظهار spinner تلقائياً داخل الزر
- تعطيل الزر تلقائياً أثناء التحميل
- منع النقرات المتكررة

### 3. Route Progress Indicator (مؤشر التقدم للتنقل)

شريط تحميل رفيع في أعلى الصفحة يظهر أثناء التنقل بين الصفحات.

**التفعيل:** يتم تفعيله تلقائياً في `ThemeProviderWrapper` - لا حاجة لإضافته يدوياً.

### 4. Skeleton Components (مكونات الهيكل العظمي)

مكونات لعرض حالات التحميل للمحتوى.

**الاستخدام:**

```javascript
import { Skeleton, TableSkeleton, CardSkeleton, ListSkeleton } from "@/components/ui";

// هيكل عظمي بسيط
<Skeleton width="100%" height="1rem" />
<Skeleton variant="circle" size="2rem" />

// هيكل عظمي للجداول
<TableSkeleton rows={5} columns={5} />

// هيكل عظمي للبطاقات
<CardSkeleton lines={3} />

// هيكل عظمي للقوائم
<ListSkeleton items={5} showAvatar={true} />
```

### 5. useAsyncAction Hook

Hook لإدارة العمليات غير المتزامنة مع حالة التحميل.

**الاستخدام:**

```javascript
import { useAsyncAction } from "@/components/shared";
import { useToast } from "@/components/ui";

function MyComponent() {
  const { addToast } = useToast();

  const { execute, isLoading, error } = useAsyncAction(
    async (data) => {
      const response = await fetch("/api/endpoint", {
        method: "POST",
        body: JSON.stringify(data),
      });
      return response.json();
    },
    {
      onSuccess: (result) => {
        addToast({
          variant: "success",
          title: "نجح",
          message: "تمت العملية بنجاح",
        });
      },
      onError: (error) => {
        addToast({
          variant: "error",
          title: "خطأ",
          message: error.message || "حدث خطأ",
        });
      },
      preventDoubleClick: true, // افتراضي: true
    }
  );

  return (
    <Button loading={isLoading} onClick={() => execute(formData)}>
      حفظ
    </Button>
  );
}
```

## أمثلة عملية

### مثال 1: حذف عنصر

```javascript
import { useToast } from "@/components/ui";
import { useState } from "react";

function DeleteButton({ itemId }) {
  const { addToast } = useToast();
  const [isLoading, setIsLoading] = useState(false);

  const handleDelete = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: "DELETE",
      });
      
      if (response.ok) {
        addToast({
          variant: "success",
          title: "تم الحذف",
          message: "تم حذف العنصر بنجاح",
        });
      } else {
        throw new Error("فشل الحذف");
      }
    } catch (error) {
      addToast({
        variant: "error",
        title: "خطأ",
        message: error.message,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button variant="danger" loading={isLoading} onClick={handleDelete}>
      حذف
    </Button>
  );
}
```

### مثال 2: نموذج مع حالة تحميل

```javascript
import { Button } from "@/components/ui";
import { useToast } from "@/components/ui";
import { useAsyncAction } from "@/components/shared";

function MyForm() {
  const { addToast } = useToast();
  const [formData, setFormData] = useState({});

  const { execute, isLoading } = useAsyncAction(
    async (data) => {
      const response = await fetch("/api/form", {
        method: "POST",
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("فشل الإرسال");
      return response.json();
    },
    {
      onSuccess: () => {
        addToast({
          variant: "success",
          title: "تم الحفظ",
          message: "تم حفظ البيانات بنجاح",
        });
      },
      onError: (error) => {
        addToast({
          variant: "error",
          title: "خطأ",
          message: error.message,
        });
      },
    }
  );

  return (
    <form onSubmit={(e) => { e.preventDefault(); execute(formData); }}>
      {/* حقول النموذج */}
      <Button type="submit" loading={isLoading}>
        حفظ
      </Button>
    </form>
  );
}
```

### مثال 3: جدول مع حالة تحميل

```javascript
import { TableSkeleton } from "@/components/ui";
import { useState, useEffect } from "react";

function ProductsTable() {
  const [products, setProducts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/products")
      .then((res) => res.json())
      .then((data) => {
        setProducts(data);
        setIsLoading(false);
      });
  }, []);

  if (isLoading) {
    return <TableSkeleton rows={10} columns={6} />;
  }

  return (
    <table>
      {/* محتوى الجدول */}
    </table>
  );
}
```

## أفضل الممارسات

1. **استخدم Toast للإشعارات المؤقتة**: للرسائل التي تحتاج إلى إشعار فوري ولا تتطلب إجراء فوري من المستخدم.

2. **استخدم Button loading للمهام الفورية**: عند النقر على زر يؤدي إلى عملية غير متزامنة.

3. **استخدم Skeleton للتحميل الأولي**: عند تحميل البيانات لأول مرة في صفحة أو قسم.

4. **استخدم RouteProgress تلقائياً**: يتم تفعيله تلقائياً - لا حاجة لإضافته يدوياً.

5. **رسائل واضحة ومختصرة**: اجعل رسائل Toast واضحة ومختصرة (3-5 كلمات).

6. **لا تكرر الملاحظات**: إذا كان هناك نظام ملاحظات موجود بالفعل (مثل عرض الأخطاء في النموذج)، لا تضف Toast لنفس الرسالة.

## التكامل مع المكونات الموجودة

- **DeleteConfirmationModal**: تم تحديثه لاستخدام Button loading و Toast للإشعارات الناجحة.
- **Button Component**: دعم مدمج لحالة التحميل مع spinner.
- **ThemeProviderWrapper**: يتضمن ToastProvider و RouteProgress تلقائياً.

## الملاحظات

- جميع المكونات تستخدم design tokens من theme.js
- جميع الرسائل باللغة الفرنسية (كما في التطبيق الحالي)
- النظام متوافق مع بنية Next.js 14 App Router
- لا يتم تغيير أي منطق backend - فقط تحسينات UI/UX
