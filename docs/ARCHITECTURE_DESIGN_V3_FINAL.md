# نظام عرض المستندات الإنتاجي — التصميم المعماري النهائي V3

> **المشروع:** Store Management System  
> **التاريخ:** مارس 2026  
> **المعماري:** Senior Staff Engineer  
> **الهدف:** نظام عرض مستندات حتمي التخطيط، قابل للتوسع، متوافق مع PDF (Puppeteer) و HTML Preview و Electron

---

## فهرس المحتويات

1. [تقرير التدقيق (System Audit)](#step-1)
2. [خطة تخفيف المخاطر (Risk Mitigation Plan)](#step-2)
3. [البنية المستهدفة (Target Architecture)](#step-3)
4. [تصميم Schema المستند (Document Schema)](#step-4)
5. [محرك التخطيط (Layout Engine)](#step-5)
6. [استراتيجية العرض (Rendering Strategy)](#step-6)
7. [التحقق والاختبار (Validation & Testing)](#step-7)
8. [خطة الترحيل (Migration Plan)](#step-8)

---

<a id="step-1"></a>

## الخطوة 1 — تقرير التدقيق الشامل

### 1.1 خريطة الملفات الحرجة (من تحليل الكود الفعلي)

| الملف                              | الأسطر | الدور                                             | مستوى الخطر              |
| ---------------------------------- | ------ | ------------------------------------------------- | ------------------------ |
| `lib/utils/pdfHelpers.js`          | 1,375  | قالب HTML كامل + CSS + منطق بناء الفاتورة كنص خام | 🔴 حرج                   |
| `lib/utils/guaranteeHelpers.js`    | 903    | قالب HTML كامل + CSS + منطق بناء الضمان كنص خام   | 🔴 حرج                   |
| `lib/services/InvoiceService.js`   | 1,546  | منطق الأعمال + توليد PDF + استيراد ديناميكي       | 🟡 متوسط                 |
| `lib/services/GuaranteeService.js` | 654    | منطق الضمان + توليد PDF/HTML                      | 🟡 متوسط                 |
| `lib/services/PrintService.js`     | 429    | طباعة Electron + Browser (بيئتين مختلفتين)        | 🟡 متوسط                 |
| `lib/utils/pdfServiceClient.js`    | 164    | عميل HTTP لخدمة Puppeteer الخارجية                | 🟢 مستقر                 |
| `lib/models/Invoice.js`            | 520    | مخطط Mongoose + حقول deprecated                   | 🟢 مستقر (مع ديون تقنية) |
| `lib/models/Guarantee.js`          | 429    | مخطط Mongoose للضمان                              | 🟢 مستقر                 |
| `electron/main.js`                 | 548    | IPC handlers للطباعة + printToPDF                 | 🟡 متوسط                 |

### 1.2 المشاكل المعمارية الحرجة

#### 🔴 CR-1: نمط القالب النصي المضاد (String Template Anti-Pattern)

- **الموقع الفعلي:** `pdfHelpers.js` سطر 52-991 و `guaranteeHelpers.js` سطر 56-709
- **الحجم:** أكثر من **2,278 سطر** من HTML+CSS مضمّن كـ JavaScript template literals
- **المشكلة التقنية:**
  - لا يوجد فحص أنواع (type-checking) — `{{variable}}` لن يُكتشف خطأها إلا وقت التشغيل
  - `escapeHtml()` مُعرّف مرتين (سطر 1362 في pdfHelpers + سطر 23 في guaranteeHelpers)
  - لا يمكن اختبار أجزاء القالب بشكل منفصل
  - لا يوجد دعم IDE (لا syntax highlighting داخل template literal)
  - الاستبدال يتم بـ `.replace(/\{\{var\}\}/g, value)` — 15 استبدال متسلسل في pdfHelpers و 13 في guaranteeHelpers
- **درجة الخطر:** عالية جداً — أي خطأ إملائي في placeholder = صفحة فارغة في الإنتاج

#### 🔴 CR-2: تكرار CSS ضخم بين الملفين

- **التفاصيل:** نفس CSS (header gradient, footer, info-grid, signature-zone, typography, @page, @media print) مكرر حرفياً
- **التقدير:** ~400 سطر CSS متطابق
- **الخطر الفعلي:** عند تغيير لون الـ header مثلاً، يجب تعديل ملفين — احتمال نسيان أحدهما = عدم اتساق بصري

#### 🔴 CR-3: عدم وجود تقسيم صفحات حتمي

- **الموقع:** `pdfHelpers.js` سطر 745-874 (print styles)
- **الآلية الحالية:** يعتمد فقط على CSS `break-inside: avoid` و `page-break-after: avoid`
- **النتيجة المُثبتة:**
  - فاتورة بـ 15+ منتج → المتصفح يقرر أين يقطع (غير حتمي)
  - لا يوجد تكرار لرأس الجدول في الصفحة الثانية
  - `min-height: auto !important` في `@media print` (سطر 759) يُلغي تخطيط flexbox
  - Footer يمكن أن ينفصل ويظهر وحده في صفحة فارغة
  - **لا يوجد أي كود JavaScript للتقسيم** — كل شيء CSS فقط

#### 🔴 CR-4: خلط المسؤوليات في InvoiceService

- **الحجم:** 1,546 سطر في ملف واحد
- **المسؤوليات المخلوطة:**
  - إنشاء الفاتورة (Business Logic)
  - استعلامات مع فلاتر معقدة (Data Access)
  - توليد PDF عبر `generatePDF()` (سطر 949-1008)
  - استيراد ديناميكي `await import("./StoreSettingsService.js")` (سطر 957) لتجنب تبعية دائرية
- **المخالفة:** SRP (Single Responsibility Principle)

#### 🟡 CR-5: عدم اتساق margins بين مسارات PDF

- **الدليل من الكود:**
  - `InvoiceService.generatePDF()` يُرسل: `margin: { top: "40px", right: "40px", bottom: "40px", left: "40px" }`
  - `GuaranteeService.generateGuaranteePdf()` يُرسل: `margin: { top: "10mm", right: "10mm", bottom: "10mm", left: "10mm" }`
  - القالب CSS في كلا الملفين يحدد: `@page { margin: 10mm 10mm 10mm 10mm }`
- **النتيجة:** تضارب margins بين CSS و Puppeteer options → سلوك غير متوقع

#### 🟡 CR-6: مسار طباعة Electron هش

- **الموقع:** `electron/main.js` سطر 265-316
- **المشكلة:** `setTimeout(resolve, 500)` (سطر 281) — انتظار ثابت 500ms بدون ضمان أن الـ render اكتمل
- **النتيجة المحتملة:** على أجهزة بطيئة، الصفحة لم تكتمل → PDF فارغ أو ناقص

#### 🟡 CR-7: حقول deprecated لا تزال مستخدمة

- **الموقع:** `Invoice.js` سطر 98-100 (`unitPrice`, `totalPrice`)
- **الاستخدام الفعلي:** `pdfHelpers.js` سطر 1074: `item.unitPriceHT || item.unitPrice || 0`
- **الخطر:** يُخفي أخطاء البيانات — إذا كان `unitPriceHT` فارغ يستخدم القيمة القديمة بصمت

### 1.3 تدفق البيانات الحالي (من تحليل الكود)

```
┌──────────────┐     ┌─────────────────────┐     ┌──────────────────┐
│  Frontend    │────▶│  API Route           │────▶│ InvoiceService   │
│  (Next.js)   │     │  /api/invoices/      │     │ .generatePDF()   │
│              │     │  [id]/pdf/route.js   │     │ سطر 949          │
└──────────────┘     └─────────────────────┘     └────────┬─────────┘
                                                           │
                  ┌────────────────────┐                   │ await import(StoreSettingsService)
                  │ pdfHelpers.js      │◀──────────────────┘
                  │ renderInvoiceHTML() │   Invoice + StoreSettings
                  │ سطر 999            │
                  └────────┬───────────┘
                           │ HTML String (replace 15 placeholders)
                  ┌────────▼───────────┐
                  │ PdfServiceClient   │
                  │ .generatePDF()     │   POST /generate-pdf
                  │ → Puppeteer μsvc   │   timeout: 30s
                  └────────┬───────────┘
                           │ PDF Buffer
                  ┌────────▼───────────┐
                  │ Response(buffer)   │   Content-Type: application/pdf
                  └────────────────────┘
```

### 1.4 تدفق الطباعة (Electron vs Browser)

```
┌───────────────────────────────┐
│        طلب طباعة              │
└──────────┬────────────────────┘
           │
     ┌─────▼─────┐
     │ isElectron?│  (PrintService.js سطر 88)
     └──┬────┬───┘
    نعم │    │ لا
   ┌────▼────┐  ┌──────────────────────┐
   │ fetch   │  │ window.open(         │
   │ /api/   │  │  /invoice/{id})      │
   │ print-  │  │ → Next.js SSR page   │
   │ html    │  │ → يدوي Ctrl+P        │
   └──┬──────┘  └──────────────────────┘
      │ HTML String
   ┌──▼──────────────────┐
   │ electron IPC        │
   │ print:html          │
   │ → loadURL(data:html)│
   │ → wait 500ms ⚠️     │
   │ → printToPDF()      │
   │ → shell.openPath()  │
   └─────────────────────┘
```

### 1.5 ملخص التدقيق

| الفئة                | العدد          | التفاصيل                                               |
| -------------------- | -------------- | ------------------------------------------------------ |
| 🔴 مشاكل حرجة        | 4              | قالب نص، CSS مكرر، لا pagination حتمي، خلط مسؤوليات    |
| 🟡 مشاكل متوسطة      | 3              | margins غير متسقة، طباعة Electron هشة، حقول deprecated |
| سطور كود معرضة للخطر | ~3,900         | pdfHelpers + guaranteeHelpers + InvoiceService         |
| CSS مكرر             | ~400 سطر       | بين ملفي القوالب                                       |
| دوال مكررة           | `escapeHtml()` | مُعرّفة مرتين في ملفين مختلفين                         |

---

<a id="step-2"></a>

## الخطوة 2 — خطة تخفيف المخاطر

### 2.1 مصفوفة المخاطر الكاملة

| #   | المخاطرة                                 | الاحتمال | التأثير | الأولوية | الحل                                    |
| --- | ---------------------------------------- | -------- | ------- | -------- | --------------------------------------- |
| R1  | كسر تخطيط فاتورة 15+ منتج                | عالي     | حرج     | **P0**   | محرك تقسيم صفحات حتمي بـ JavaScript     |
| R2  | عدم اتساق بصري بين فاتورة وضمان          | عالي     | متوسط   | **P1**   | نظام مكونات مشتركة (Design Tokens)      |
| R3  | فشل خدمة PDF الخارجية                    | متوسط    | حرج     | **P0**   | Circuit Breaker + Retry + HTML Fallback |
| R4  | تغيير CSS يكسر PDF بدون علم              | عالي     | حرج     | **P0**   | Visual Regression Tests (Playwright)    |
| R5  | فقدان بيانات أثناء الترحيل               | منخفض    | كارثي   | **P0**   | Strangle Fig Pattern + Feature Flag     |
| R6  | PDF فارغ في Electron بسبب race condition | متوسط    | عالي    | **P1**   | `waitForSelector` بدل `setTimeout(500)` |
| R7  | margins مزدوجة (CSS + Puppeteer)         | عالي     | متوسط   | **P1**   | مصدر واحد لـ margins في `constants.js`  |

### 2.2 تفصيل الحلول

#### P0-R1: محرك تقسيم الصفحات الحتمي

```
المشكلة الجذرية:
  CSS page-break = المتصفح يقرر → غير حتمي → يتغير حسب البيئة

الحل المعماري:
  1. تعريف ارتفاعات ثابتة لكل قسم (بالمليمتر)
  2. خوارزمية JavaScript تحسب: هل يتسع هذا القسم في المساحة المتبقية؟
  3. إذا لا → صفحة جديدة
  4. الجدول يُقسّم صف بصف (لا يُقسّم صف واحد أبداً)
  5. كل صفحة تتضمن Header (كامل أو مبسّط) + محتوى + Footer
  6. Puppeteer يعرض صفحات مُجهّزة مسبقاً → لا مفاجآت

التأثير: تخطيط 100% حتمي — نفس النتيجة في أي بيئة
```

#### P0-R3: حماية خدمة PDF

```
الوضع الحالي: timeout 30s فقط (pdfServiceClient.js سطر 63)
لا يوجد retry أو circuit breaker أو fallback

الحل:
  1. Retry: محاولتان مع exponential backoff (1s, 3s)
  2. Circuit Breaker: بعد 3 فشل متتالي → توقف 30 ثانية
  3. Fallback: عند فشل كامل → إرجاع HTML جاهز للطباعة المباشرة
  4. Health Check: فحص /health قبل أول طلب بعد الـ circuit break
```

#### P0-R4: اختبارات الانحدار البصري

```
الأدوات: Playwright + pixelmatch
الحالات:
  - فاتورة 1 منتج (صفحة واحدة)
  - فاتورة 5 منتجات (صفحة واحدة ممتلئة)
  - فاتورة 20 منتج (صفحات متعددة)
  - فاتورة مع TVA / بدون TVA
  - فاتورة شركة COMPANY / فرد PERSON
  - ضمان 1 منتج / 5 منتجات
  - عتبة القبول: <0.1% اختلاف بصري
```

#### P0-R5: ترحيل آمن (Strangle Fig Pattern)

```
1. النظام الجديد يعمل بالتوازي مع القديم
2. Feature flag: DOCUMENT_RENDERER_VERSION=v2|v3
3. مقارنة مخرجات HTML تلقائياً (diff بصري)
4. ترحيل تدريجي: ضمان → فاتورة بسيطة → فاتورة TVA → فاتورة شركة
5. لا حذف للكود القديم حتى 30 يوم بعد التأكد
```

### 2.3 جدول القرارات المعمارية (ADR)

| القرار        | الخيارات                                     | الاختيار                       | السبب                                             |
| ------------- | -------------------------------------------- | ------------------------------ | ------------------------------------------------- |
| محرك القوالب  | String Templates / React SSR / Handlebars    | **React SSR**                  | Type-safety، إعادة استخدام المكونات، دعم IDE كامل |
| تقسيم الصفحات | CSS-only / JS Pre-calc / Server-side measure | **JS Pre-calc**                | حتمي 100%، لا يعتمد على محرك عرض المتصفح          |
| نظام الأنماط  | Inline CSS / Tailwind / CSS Modules          | **Design Tokens + Inline CSS** | توافق مع Puppeteer، مصدر واحد للحقيقة             |
| هيكل الملفات  | Monolithic / Layered / Feature-based         | **Layered**                    | فصل واضح للمسؤوليات                               |
| اختبار PDF    | Manual / Screenshot Diff / Pixel Compare     | **Pixel Compare**              | آلي، دقيق، قابل لـ CI/CD                          |

---

<a id="step-3"></a>

## الخطوة 3 — البنية المستهدفة

### 3.1 الهيكل الطبقي

```
┌──────────────────────────────────────────────────────────────┐
│                      طبقة API                                │
│  /api/invoices/[id]/pdf   |  /api/invoices/[id]/html         │
│  /api/guarantees/[id]/pdf |  /api/guarantees/[id]/html       │
└────────────────────────┬─────────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────────┐
│                  Document Orchestrator                        │
│                                                              │
│  DocumentRenderer.render(type, data, format)                 │
│    → يستقبل النوع (invoice/guarantee) + البيانات الخام       │
│    → يُمرر للـ Adapter → ثم Layout Engine → ثم Renderer      │
│    → يُرجع HTML أو PDF Buffer                                │
└────────────────────────┬─────────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────────┐
│              طبقة التكيّف (Adapter Layer)                     │
│                                                              │
│  InvoiceAdapter.adapt(invoice, storeSettings) → DocumentModel│
│  GuaranteeAdapter.adapt(guarantee, storeSettings) → DocModel │
│    → تحويل بيانات Mongoose الخام → نموذج موحّد ونظيف        │
└────────────────────────┬─────────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────────┐
│              محرك التخطيط (Layout Engine)                     │
│                                                              │
│  PageLayoutEngine.paginate(documentModel)                    │
│    → يحسب ارتفاع كل عنصر بالمليمتر                          │
│    → يُقسّم المحتوى إلى صفحات حتمياً                         │
│    → يُضيف Header/Footer لكل صفحة                           │
│    → يُرجع PagedDocument                                     │
└────────────────────────┬─────────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────────┐
│              طبقة العرض (Rendering Layer)                     │
│                                                              │
│  React SSR Components (renderToStaticMarkup):                │
│    <DocumentPage /> → <Header /> + <ItemsTable /> + ...      │
│  + DesignTokens.js (ألوان، خطوط)                             │
│  + base.css.js + print.css.js                                │
└────────────────────────┬─────────────────────────────────────┘
                         │
┌────────────────────────▼─────────────────────────────────────┐
│              طبقة الإخراج (Output Layer)                      │
│                                                              │
│  HtmlOutput  → HTML string جاهز للطباعة                      │
│  PdfOutput   → PdfServiceClient → Puppeteer → Buffer         │
│  PrintOutput → Electron IPC / Browser window.print()         │
└──────────────────────────────────────────────────────────────┘
```

### 3.2 هيكل الملفات المستهدف

```
lib/document-renderer/
├── index.js                        # DocumentRenderer — نقطة الدخول
│
├── core/
│   ├── DocumentModel.js            # تعريف النموذج الموحّد + validation (Zod)
│   ├── PageLayoutEngine.js         # خوارزمية التقسيم الحتمي
│   ├── DesignTokens.js             # ألوان، خطوط، هوامش (مصدر واحد)
│   └── constants.js                # A4 dimensions, section heights (mm)
│
├── adapters/
│   ├── InvoiceAdapter.js           # Invoice (Mongoose) → DocumentModel
│   └── GuaranteeAdapter.js         # Guarantee (Mongoose) → DocumentModel
│
├── components/                     # React SSR Components (JSX)
│   ├── shared/
│   │   ├── DocumentHeader.jsx      # رأس المستند (كامل + مبسّط)
│   │   ├── DocumentFooter.jsx      # تذييل + ترقيم صفحات
│   │   ├── InfoGrid.jsx            # شبكة معلومات العميل
│   │   ├── SignatureZone.jsx       # منطقة التوقيع
│   │   └── PageWrapper.jsx         # غلاف صفحة A4 مع CSS
│   ├── invoice/
│   │   ├── InvoicePage.jsx         # تجميع صفحة فاتورة كاملة
│   │   ├── ItemsTable.jsx          # جدول المنتجات
│   │   ├── TotalsSection.jsx       # قسم المجاميع (TVA/بدون)
│   │   └── TaxIdentifiers.jsx      # المعرفات الضريبية
│   └── guarantee/
│       ├── GuaranteePage.jsx       # تجميع صفحة ضمان
│       ├── WarrantyItems.jsx       # بطاقات عناصر الضمان
│       └── WarrantyTerms.jsx       # شروط الضمان (FR/AR)
│
├── styles/
│   ├── base.css.js                 # CSS مشترك (reset, typography, A4)
│   ├── invoice.css.js              # CSS خاص بالفاتورة
│   ├── guarantee.css.js            # CSS خاص بالضمان
│   └── print.css.js                # CSS خاص بالطباعة (@media print)
│
├── output/
│   ├── HtmlOutput.js               # React SSR → HTML string
│   ├── PdfOutput.js                # HTML → PdfServiceClient → Buffer
│   └── PrintOutput.js              # Electron IPC / Browser print
│
└── __tests__/
    ├── unit/
    │   ├── PageLayoutEngine.test.js
    │   ├── InvoiceAdapter.test.js
    │   └── GuaranteeAdapter.test.js
    ├── components/
    │   └── *.test.jsx              # Snapshot tests
    └── visual/
        ├── snapshots/              # Golden images
        └── visual.test.js          # Playwright pixel comparison
```

### 3.3 مبادئ التصميم الأساسية

1. **مصدر واحد للحقيقة (SSOT)**
   - `DesignTokens.js` = كل الألوان والخطوط — تغيير واحد يؤثر على كل المستندات
   - `constants.js` = أبعاد A4 وارتفاعات الأقسام بالمليمتر
   - `DocumentModel` = شكل البيانات الموحّد

2. **فصل المسؤوليات (SoC)**
   - Adapter يعرف **البيانات** فقط
   - Layout Engine يعرف **الأبعاد** فقط
   - Components تعرف **العرض** فقط
   - Output يعرف **التنسيق النهائي** فقط

3. **قابلية الاختبار**
   - كل طبقة تُختبر بمعزل عن غيرها
   - Layout Engine: pure functions → unit tests بسيطة
   - Components: React snapshot tests
   - Output: integration + visual regression

4. **قابلية التوسع**
   - إضافة نوع مستند جديد (مثلاً: عرض سعر) = Adapter + PageComponent فقط
   - لا تعديل على Layout Engine أو المكونات المشتركة

---

<a id="step-4"></a>

## الخطوة 4 — تصميم Schema المستند

### 4.1 DocumentModel — النموذج الموحّد

```javascript
// lib/document-renderer/core/DocumentModel.js
// هذا نموذج بيانات داخلي — ليس Mongoose Schema
// يُتحقق منه بـ Zod عند الإنشاء

const DocumentModel = {
  // === معلومات المستند ===
  meta: {
    type: "INVOICE" | "GUARANTEE",
    documentTitle:
      "FACTURE" | "BON DE VENTE" | "FACTURE SANS TVA" | "BON DE GARANTIE",
    number: "FAC-2025-000123", // رقم المستند
    date: "2025-01-15", // تاريخ ISO
    generatedAt: "2025-01-15T14:30:00Z",
    status: "active" | "cancelled" | "returned",
  },

  // === معلومات المتجر ===
  store: {
    name: "Electro Abidin",
    address: "123 Rue Example, Casablanca",
    phone: "+212 5XX-XXXXXX",
    email: "contact@example.com", // nullable
    taxIdentifiers: {
      // nullable — فقط FACTURE
      ICE: "00000000000000",
      IF: "00000000",
      RC: "000000",
      Patente: "00000000",
    },
    footer: {
      mainText: "Merci pour votre confiance",
      warrantyNotice: "Garantie selon conditions",
    },
  },

  // === معلومات العميل ===
  customer: {
    type: "PERSON" | "COMPANY",
    name: "أحمد بن علي",
    phone: "+212 6XX-XXXXXX", // nullable
    email: "client@example.com", // nullable
    // للشركات فقط:
    companyName: "شركة المثال", // nullable
    legalIdentifier: "RC-123456", // nullable
    companyAddress: { street, city, postalCode, country }, // nullable
    contactPerson: { name, phone, email }, // nullable
  },

  cashier: { name: "كاشير 1" },

  // === عناصر الفاتورة ===
  items: [
    {
      reference: "REF-001",
      designation: "Samsung Galaxy S24",
      quantity: 2,
      unitPrice: 5000.0, // HT إذا TVA
      totalPrice: 10000.0,
      warranty: {
        // nullable
        hasWarranty: true,
        durationMonths: 12,
        expirationDate: "2026-01-15",
      },
    },
  ],

  // === عناصر الضمان (GUARANTEE فقط) ===
  warrantyItems: [
    {
      reference: "REF-001",
      designation: "Samsung Galaxy S24",
      quantity: 2,
      serialNumber: "SN-123456789", // nullable
      warranty: {
        durationMonths: 12,
        startDate: "2025-01-15",
        expirationDate: "2026-01-15",
      },
    },
  ],

  // === المجاميع (INVOICE فقط) ===
  totals: {
    hasTVA: true,
    subtotalHT: 10000.0,
    tvaRate: 0.2,
    tvaAmount: 2000.0,
    totalTTC: 12000.0,
    totalAmount: 10000.0, // بدون TVA
  },

  // === التحكم بالأقسام ===
  sections: {
    showTaxIdentifiers: true,
    showLegalNote: false,
    showWarrantyTerms: true,
    showSignatureZone: true,
  },
};
```

### 4.2 PagedDocument — ناتج محرك التخطيط

```javascript
// ناتج PageLayoutEngine.paginate()
const PagedDocument = {
  meta: {
    /* نسخة من DocumentModel.meta */
  },
  totalPages: 3,
  pages: [
    {
      pageNumber: 1,
      isFirstPage: true,
      isLastPage: false,
      sections: [
        {
          type: "HEADER",
          data: {
            /* store + doc info */
          },
        },
        {
          type: "INFO_GRID",
          data: {
            /* customer + details */
          },
        },
        {
          type: "TAX_IDENTIFIERS",
          data: {
            /* ICE, IF, RC */
          },
        },
        { type: "ITEMS_TABLE_HEADER" },
        {
          type: "ITEMS_TABLE_ROWS",
          data: {
            items: [
              /* 1-8 */
            ],
            startIndex: 0,
            endIndex: 7,
          },
        },
      ],
      layout: { usedHeight: 250, availableHeight: 277, remainingHeight: 27 },
    },
    {
      pageNumber: 2,
      isFirstPage: false,
      isLastPage: false,
      sections: [
        {
          type: "HEADER_CONTINUATION",
          data: {
            /* رأس مبسّط */
          },
        },
        { type: "ITEMS_TABLE_HEADER" }, // تكرار رأس الجدول
        {
          type: "ITEMS_TABLE_ROWS",
          data: {
            items: [
              /* 9-16 */
            ],
            startIndex: 8,
            endIndex: 15,
          },
        },
      ],
      layout: { usedHeight: 200, availableHeight: 277, remainingHeight: 77 },
    },
    {
      pageNumber: 3,
      isFirstPage: false,
      isLastPage: true,
      sections: [
        { type: "HEADER_CONTINUATION", data: {} },
        { type: "ITEMS_TABLE_HEADER" },
        {
          type: "ITEMS_TABLE_ROWS",
          data: {
            items: [
              /* 17-20 */
            ],
            startIndex: 16,
            endIndex: 19,
          },
        },
        {
          type: "TOTALS",
          data: {
            /* المجاميع */
          },
        },
        { type: "SIGNATURE_ZONE" },
        {
          type: "FOOTER",
          data: {
            /* تذييل + ترقيم */
          },
        },
      ],
      layout: { usedHeight: 265, availableHeight: 277, remainingHeight: 12 },
    },
  ],
};
```

### 4.3 أنواع الأقسام وارتفاعاتها

| النوع                 | الارتفاع (mm) | ملاحظات                               |
| --------------------- | ------------- | ------------------------------------- |
| `HEADER`              | 35            | الصفحة الأولى — كامل مع شعار ومعلومات |
| `HEADER_CONTINUATION` | 15            | صفحات التكملة — رقم المستند فقط       |
| `INFO_GRID`           | 22            | معلومات العميل + تفاصيل               |
| `TAX_IDENTIFIERS`     | 8             | ICE, IF, RC, Patente (FACTURE فقط)    |
| `LEGAL_NOTE`          | 6             | ملاحظة قانونية (BON DE VENTE فقط)     |
| `ITEMS_TABLE_HEADER`  | 8             | رأس جدول المنتجات (يتكرر كل صفحة)     |
| `ITEMS_TABLE_ROW`     | 8             | صف منتج واحد (متغير قليلاً)           |
| `TOTALS`              | 28            | Sous-total + TVA + TOTAL              |
| `WARRANTY_TERMS`      | 40            | شروط ضمان ثنائية اللغة                |
| `SIGNATURE_ZONE`      | 28            | توقيع البائع + العميل                 |
| `FOOTER`              | 10            | تذييل + ترقيم                         |

### 4.4 Validation بـ Zod

```javascript
import { z } from "zod";

const DocumentModelSchema = z.object({
  meta: z.object({
    type: z.enum(["INVOICE", "GUARANTEE"]),
    documentTitle: z.string().min(1),
    number: z.string().min(1),
    date: z.string(),
    status: z.enum(["active", "cancelled", "returned"]),
  }),
  store: z.object({
    name: z.string().min(1),
    address: z.string().min(1),
    phone: z.string().min(1),
    email: z.string().nullable(),
    taxIdentifiers: z
      .object({
        ICE: z.string(),
        IF: z.string(),
        RC: z.string(),
        Patente: z.string(),
      })
      .nullable(),
    footer: z.object({ mainText: z.string(), warrantyNotice: z.string() }),
  }),
  customer: z.object({
    type: z.enum(["PERSON", "COMPANY"]),
    name: z.string().nullable(),
    // ... بقية الحقول
  }),
  items: z
    .array(
      z.object({
        reference: z.string().nullable(),
        designation: z.string(),
        quantity: z.number().min(1),
        unitPrice: z.number().min(0),
        totalPrice: z.number().min(0),
      })
    )
    .optional(),
  totals: z
    .object({
      hasTVA: z.boolean(),
      totalAmount: z.number().min(0),
    })
    .optional(),
});
```

---

<a id="step-5"></a>

## الخطوة 5 — تصميم محرك التخطيط (Layout Engine)

### 5.1 المبدأ الأساسي

> **القاعدة الذهبية:** لا نعتمد على المتصفح أبداً لتحديد أماكن فصل الصفحات.
> الخوارزمية تحسب كل شيء مسبقاً بالمليمتر، وتُنتج صفحات جاهزة للعرض.

### 5.2 الثوابت الفيزيائية (A4)

```javascript
// lib/document-renderer/core/constants.js

export const A4 = {
  width: 210, // mm
  height: 297, // mm
  margin: {
    top: 10,
    right: 10,
    bottom: 10,
    left: 10,
  },
  printableWidth: 190, // 210 - 10 - 10
  printableHeight: 277, // 297 - 10 - 10
};

// ارتفاعات الأقسام الثابتة (بالمليمتر)
export const SECTION_HEIGHTS = {
  HEADER_FULL: 35, // رأس كامل (الصفحة الأولى)
  HEADER_CONTINUATION: 15, // رأس مبسّط (صفحات التكملة)
  INFO_GRID: 22, // معلومات العميل
  INFO_GRID_COMPANY: 30, // معلومات الشركة (أطول)
  TAX_IDENTIFIERS: 8, // معرفات ضريبية
  LEGAL_NOTE: 6, // ملاحظة قانونية
  ITEMS_TABLE_HEADER: 8, // رأس جدول المنتجات
  ITEMS_TABLE_ROW: 8, // صف منتج واحد
  ITEMS_TABLE_ROW_WITH_REF: 12, // صف مع reference (سطرين)
  TOTALS: 28, // قسم المجاميع
  TOTALS_WITH_TVA: 35, // مجاميع مع TVA (أطول)
  WARRANTY_TERMS: 40, // شروط الضمان ثنائية اللغة
  WARRANTY_ITEM_CARD: 22, // بطاقة عنصر ضمان
  SIGNATURE_ZONE: 28, // منطقة التوقيع
  FOOTER: 10, // التذييل
  SPACING: 2, // مسافة بين الأقسام
};
```

### 5.3 الخوارزمية — شرح مفصّل خطوة بخطوة

```
الخوارزمية: DETERMINISTIC PAGE LAYOUT

المدخلات: DocumentModel (بيانات موحّدة ومتحقق منها)
المخرجات: PagedDocument (مصفوفة صفحات مستقلة)

═══════════════════════════════════════════
المرحلة 1: حساب الأقسام الثابتة (Fixed Sections)
═══════════════════════════════════════════

1. جمع الأقسام الثابتة حسب نوع المستند:

   للفاتورة (INVOICE):
     firstPageFixedSections = [
       HEADER_FULL (35mm),
       INFO_GRID (22mm أو 30mm للشركات),
       TAX_IDENTIFIERS (8mm — إذا showTaxIdentifiers),
       LEGAL_NOTE (6mm — إذا BON DE VENTE),
       ITEMS_TABLE_HEADER (8mm),
     ]

     lastPageFixedSections = [
       TOTALS (28mm أو 35mm مع TVA),
       SIGNATURE_ZONE (28mm),
       FOOTER (10mm),
     ]

   للضمان (GUARANTEE):
     firstPageFixedSections = [
       HEADER_FULL (35mm),
       INFO_GRID (22mm),
       // لا TAX_IDENTIFIERS ولا LEGAL_NOTE
     ]

     lastPageFixedSections = [
       WARRANTY_TERMS (40mm),
       SIGNATURE_ZONE (28mm),
       FOOTER (10mm),
     ]

2. حساب ارتفاع كل مجموعة:
   firstPageFixedHeight = مجموع(firstPageFixedSections) + spacing
   lastPageFixedHeight = مجموع(lastPageFixedSections) + spacing

═══════════════════════════════════════════
المرحلة 2: حساب ارتفاع العناصر الديناميكية
═══════════════════════════════════════════

3. لكل عنصر في items أو warrantyItems:
   - إذا عنده reference → ROW_HEIGHT = ITEMS_TABLE_ROW_WITH_REF (12mm)
   - وإلا → ROW_HEIGHT = ITEMS_TABLE_ROW (8mm)

   إنشاء مصفوفة: itemHeights = [12, 8, 8, 12, 8, ...]

═══════════════════════════════════════════
المرحلة 3: خوارزمية التعبئة (Bin Packing)
═══════════════════════════════════════════

4. تهيئة:
   pages = []
   currentPage = صفحة جديدة (pageNumber: 1, isFirstPage: true)
   remainingHeight = A4.printableHeight - firstPageFixedHeight
   itemIndex = 0

5. حلقة التعبئة:

   WHILE itemIndex < totalItems:

     // هل يجب حجز مساحة لأقسام الصفحة الأخيرة؟
     isLastBatch = (العناصر المتبقية يمكن أن تتسع مع lastPageFixedSections)

     IF isLastBatch:
       effectiveHeight = remainingHeight - lastPageFixedHeight
     ELSE:
       effectiveHeight = remainingHeight - FOOTER (10mm)  // footer في كل صفحة

     // كم صف يتسع في هذه المساحة؟
     fittingItems = 0
     usedHeight = ITEMS_TABLE_HEADER (8mm)  // رأس الجدول دائماً

     WHILE itemIndex + fittingItems < totalItems:
       nextRowHeight = itemHeights[itemIndex + fittingItems]
       IF usedHeight + nextRowHeight > effectiveHeight:
         BREAK  // لا يتسع المزيد
       usedHeight += nextRowHeight
       fittingItems++

     // حالة خاصة: لا يتسع حتى صف واحد
     IF fittingItems == 0 AND currentPage ليست فارغة:
       // إنهاء الصفحة الحالية وبدء صفحة جديدة
       إضافة FOOTER للصفحة الحالية
       pages.push(currentPage)
       currentPage = صفحة جديدة (HEADER_CONTINUATION)
       remainingHeight = A4.printableHeight - HEADER_CONTINUATION (15mm)
       CONTINUE  // إعادة المحاولة

     // إضافة العناصر للصفحة
     currentPage.sections.push({
       type: "ITEMS_TABLE_HEADER"
     })
     currentPage.sections.push({
       type: "ITEMS_TABLE_ROWS",
       data: { items: items.slice(itemIndex, itemIndex + fittingItems) }
     })
     itemIndex += fittingItems
     remainingHeight -= usedHeight

     // هل انتهت العناصر؟
     IF itemIndex >= totalItems:
       // هذه الصفحة الأخيرة — إضافة الأقسام النهائية
       إضافة lastPageFixedSections
       currentPage.isLastPage = true
       pages.push(currentPage)
     ELSE:
       // لم تنته — إنهاء هذه الصفحة وبدء جديدة
       إضافة FOOTER (مع ترقيم)
       pages.push(currentPage)
       currentPage = صفحة جديدة (HEADER_CONTINUATION)
       remainingHeight = A4.printableHeight - HEADER_CONTINUATION (15mm)

6. تحديث totalPages في كل الصفحات
7. إرجاع PagedDocument

═══════════════════════════════════════════
المرحلة 4: حالة الصفحة الواحدة (تحسين)
═══════════════════════════════════════════

8. تحسين: إذا كل العناصر تتسع في صفحة واحدة:
   - لا حاجة لـ HEADER_CONTINUATION أو تكرار رأس الجدول
   - الصفحة = HEADER + INFO + ITEMS + TOTALS + SIGNATURE + FOOTER
   - هذه الحالة الأكثر شيوعاً (95% من الفواتير)
```

### 5.4 مخطط بصري للخوارزمية

```
DocumentModel (20 عنصر)
        │
        ▼
┌──────────────────────────────────────┐
│ المرحلة 1: حساب الثوابت             │
│ firstPageFixed = 73mm               │
│ lastPageFixed = 66mm                │
│ available = 277 - 73 = 204mm       │
└──────────┬───────────────────────────┘
           ▼
┌──────────────────────────────────────┐
│ المرحلة 2: ارتفاعات العناصر         │
│ [12,8,8,12,8,8,8,12,8,8,            │
│  8,8,12,8,8,8,12,8,8,8]             │
│ مجموع = 178mm                       │
│ 204 - 66 (last) = 138mm متاح       │
│ 178 > 138 → يحتاج تقسيم!           │
└──────────┬───────────────────────────┘
           ▼
┌──────────────────────────────────────┐
│ المرحلة 3: خوارزمية التعبئة         │
│                                      │
│ صفحة 1: header(35) + info(22) +     │
│          tax(8) + tableH(8) +        │
│          8 صفوف(72) + footer(10)     │
│          = 155mm / 277mm ✓           │
│                                      │
│ صفحة 2: contH(15) + tableH(8) +    │
│          8 صفوف(72) + footer(10)     │
│          = 105mm / 277mm ✓           │
│                                      │
│ صفحة 3: contH(15) + tableH(8) +    │
│          4 صفوف(36) + totals(28) +   │
│          signature(28) + footer(10)  │
│          = 125mm / 277mm ✓           │
└──────────────────────────────────────┘
```

### 5.5 الحالات الحدية (Edge Cases)

| الحالة             | السلوك                                     |
| ------------------ | ------------------------------------------ |
| عنصر واحد فقط      | صفحة واحدة — كل الأقسام معاً               |
| 50+ عنصر           | 5-6 صفحات — كل صفحة وسطى تحتوي ~30 صف      |
| عنصر بنص طويل جداً | `text-overflow: ellipsis` + حد أقصى 3 أسطر |
| لا يوجد عملاء      | INFO_GRID يظهر "Client: -"                 |
| فاتورة ملغاة       | `CANCELLED` watermark (علامة مائية)        |
| بيانات ناقصة       | Zod validation يرفض قبل Layout Engine      |

### 5.6 ضمانات المحرك

```
✅ حتمي: نفس المدخلات → نفس المخرجات دائماً (لا عشوائية)
✅ لا يعتمد على المتصفح: حسابات رياضية بحتة بالمليمتر
✅ لا يكسر صف: صف المنتج وحدة ذرية لا تُقسّم
✅ يكرر الرأس: رأس الجدول في كل صفحة
✅ Footer دائماً: تذييل مع ترقيم في كل صفحة
✅ مساحة مضمونة: الصفحة الأخيرة تحجز مكان TOTALS + SIGNATURE
```

---

<a id="step-6"></a>

## الخطوة 6 — استراتيجية العرض (Rendering Strategy)

### 6.1 لماذا React SSR بدل String Templates؟

#### المقارنة المباشرة مع الوضع الحالي

| المعيار             | الوضع الحالي (String Template)         | النظام الجديد (React SSR)                  |
| ------------------- | -------------------------------------- | ------------------------------------------ |
| **Type Safety**     | لا — `{{variable}}` قد يكون خطأ إملائي | نعم — JSX props مع TypeScript/JSDoc        |
| **IDE Support**     | لا — template literal = نص عادي        | كامل — syntax highlighting + autocomplete  |
| **إعادة الاستخدام** | لا — CSS مكرر 400 سطر                  | نعم — مكونات مشتركة (Header, Footer, etc.) |
| **الاختبار**        | مستحيل تقريباً — HTML string ضخم       | سهل — snapshot tests لكل مكون              |
| **الصيانة**         | 1,375 سطر في ملف واحد                  | ~50-100 سطر لكل مكون                       |
| **حماية XSS**       | يدوية — `escapeHtml()` مكرر            | تلقائية — React يهرب النصوص تلقائياً       |
| **التركيب**         | replace متسلسل (15+ استبدال)           | شجرة مكونات واضحة                          |
| **الأخطاء**         | وقت التشغيل فقط                        | وقت الترجمة (مع TypeScript)                |

#### السبب الحاسم

```
الوضع الحالي:
  html = TEMPLATE
    .replace(/\{\{var1\}\}/g, val1)   // 1
    .replace(/\{\{var2\}\}/g, val2)   // 2
    ...
    .replace(/\{\{var15\}\}/g, val15) // 15

  مشكلة: إذا أخطأت في كتابة {{var15}} → يظهر النص الخام في PDF
  مشكلة: لا يمكن اختبار جزء واحد بمعزل

النظام الجديد:
  const html = renderToStaticMarkup(
    <InvoicePage
      meta={meta}
      store={store}
      customer={customer}
      items={pageItems}
      totals={totals}
    />
  );

  ميزة: أي prop ناقص = خطأ واضح
  ميزة: كل مكون يُختبر بمعزل
```

### 6.2 كيف يتكامل React SSR مع Puppeteer

```
┌─────────────────────────────────────────────────────┐
│                   Server-Side Only                   │
│                   (لا يصل للمتصفح)                   │
└───────┬─────────────────────────────────────────────┘
        │
        ▼
┌─────────────────────────────────────────────────────┐
│  1. DocumentRenderer.render("invoice", data, "pdf") │
│     → InvoiceAdapter.adapt(data)                    │
│     → PageLayoutEngine.paginate(model)              │
│     → لكل صفحة:                                     │
│         renderToStaticMarkup(<InvoicePage {...} />)  │
└───────┬─────────────────────────────────────────────┘
        │ HTML String (كامل مع CSS inline)
        ▼
┌─────────────────────────────────────────────────────┐
│  2. PdfServiceClient.generatePDF(html, options)     │
│     POST → Puppeteer Microservice                   │
│     → Puppeteer يفتح HTML                           │
│     → printToPDF({ format: "A4" })                  │
│     → يُرجع PDF Buffer                              │
└───────┬─────────────────────────────────────────────┘
        │ PDF Buffer
        ▼
┌─────────────────────────────────────────────────────┐
│  3. Response(buffer, "application/pdf")             │
└─────────────────────────────────────────────────────┘
```

**نقطة مهمة:** `renderToStaticMarkup()` (وليس `renderToString()`) لأننا لا نحتاج React hydration attributes — هذا HTML ثابت للطباعة فقط.

### 6.3 هيكل المكونات (Component Tree)

```jsx
// لكل صفحة في PagedDocument:

<PageWrapper pageNumber={1} totalPages={3}>
  {/* CSS مُضمّن — مصدر واحد */}
  <style>{baseCSS + invoiceCSS + printCSS}</style>

  {/* الأقسام حسب sections المحددة من Layout Engine */}
  {sections.map((section) => {
    switch (section.type) {
      case "HEADER":
        return <DocumentHeader store={store} meta={meta} variant="full" />;
      case "HEADER_CONTINUATION":
        return <DocumentHeader store={store} meta={meta} variant="compact" />;
      case "INFO_GRID":
        return <InfoGrid customer={customer} meta={meta} />;
      case "TAX_IDENTIFIERS":
        return <TaxIdentifiers identifiers={store.taxIdentifiers} />;
      case "ITEMS_TABLE_HEADER":
        return <ItemsTableHeader hasTVA={totals.hasTVA} />;
      case "ITEMS_TABLE_ROWS":
        return (
          <ItemsTableRows items={section.data.items} hasTVA={totals.hasTVA} />
        );
      case "TOTALS":
        return <TotalsSection totals={totals} />;
      case "SIGNATURE_ZONE":
        return <SignatureZone date={meta.date} />;
      case "FOOTER":
        return (
          <DocumentFooter
            store={store}
            pageNumber={pageNumber}
            totalPages={totalPages}
          />
        );
    }
  })}
</PageWrapper>
```

### 6.4 نظام Design Tokens

```javascript
// lib/document-renderer/core/DesignTokens.js
// مصدر واحد للحقيقة — كل تغيير بصري يبدأ هنا

export const TOKENS = {
  colors: {
    primary: "#1e3a8a", // Header gradient start
    primaryLight: "#2563eb", // Header gradient end
    accent: "#fbbf24", // Gold border
    text: "#1a1a1a", // Body text
    textLight: "#64748b", // Secondary text
    textMuted: "#94a3b8", // Placeholder text
    headerText: "#ffffff", // White on header
    headerSubtext: "#e0e7ff", // Light text on header
    background: "#ffffff", // Page background
    backgroundAlt: "#f1f5f9", // Footer background
    backgroundMuted: "#fafafa", // Signature box
    border: "#e2e8f0", // Table borders
    borderLight: "#cbd5e1", // Footer border
    success: "#16a34a", // Warranty badge
  },

  typography: {
    fontFamily: "'Segoe UI', 'Helvetica Neue', Arial, sans-serif",
    base: "11pt", // Body text
    heading: "14pt", // Section headings
    table: "10pt", // Table content
    small: "9pt", // Fine print
    tiny: "8pt", // Footer
    micro: "7pt", // Signature placeholders
    lineHeight: "1.4", // Print-optimized
  },

  spacing: {
    sectionGap: "2mm", // Between sections
    cellPadding: "2mm 3mm", // Table cells
    pagePadding: "0", // Page padding (margins via @page)
  },
};
```

### 6.5 إدارة CSS للطباعة

```javascript
// lib/document-renderer/styles/print.css.js
// قواعد CSS حاسمة لتوافق PDF

export const printCSS = `
  @page {
    size: A4 portrait;
    margin: 0;  /* ⚠️ Margins = 0 هنا — Puppeteer يتحكم بالهوامش */
  }

  @media print {
    *, *::before, *::after {
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }

    body {
      width: 190mm;
      margin: 0 auto;
    }

    /* لا حاجة لـ page-break rules — Layout Engine يتحكم بكل شيء */
    /* كل صفحة = div مستقل بارتفاع 277mm بالضبط */
    .document-page {
      width: 190mm;
      height: 277mm;
      overflow: hidden;  /* ضمان عدم تجاوز المحتوى */
      page-break-after: always;
      page-break-inside: avoid;
    }

    .document-page:last-child {
      page-break-after: auto;
    }
  }
`;
```

**القرار المعماري الحاسم:** كل صفحة = `<div class="document-page">` بارتفاع **277mm بالضبط** مع `overflow: hidden`. هذا يعني:

- Puppeteer يطبع كل div كصفحة مستقلة
- لا يوجد أي فرصة لمحتوى يتجاوز الصفحة
- `page-break-after: always` يفصل الصفحات

### 6.6 توحيد Margins بين Puppeteer و CSS

```
المشكلة الحالية (من التدقيق):
  - pdfHelpers CSS: @page { margin: 10mm }
  - InvoiceService → Puppeteer: margin: { top: "40px" }  ← تضارب!
  - GuaranteeService → Puppeteer: margin: { top: "10mm" } ← مختلف!

الحل:
  CSS: @page { margin: 0 }     ← لا هوامش في CSS
  Puppeteer: margin: { top: "10mm", right: "10mm", bottom: "10mm", left: "10mm" }

  مصدر واحد: constants.js → A4.margin

  أو الأفضل:
  CSS: @page { margin: 0 }
  Puppeteer: margin: 0
  كل صفحة div تتضمن padding داخلي 10mm
  → تحكم كامل من الكود
```

### 6.7 دعم Electron Print

```javascript
// lib/document-renderer/output/PrintOutput.js

export class PrintOutput {
  /**
   * طباعة في بيئة Electron
   * بدل setTimeout(500) الهش → waitForSelector موثوق
   */
  static async electronPrint(html) {
    // 1. إرسال HTML عبر IPC
    const result = await window.electronAPI.print.printHTML(html, {
      printBackground: true,
      pageSize: "A4",
      marginsType: 0, // No margins (included in HTML)
    });
    return result;
  }

  /**
   * طباعة في المتصفح
   * فتح نافذة منفصلة مع HTML الجاهز
   */
  static async browserPrint(html) {
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const win = window.open(url, "_blank");
    if (!win) {
      return { success: false, error: "Pop-up blocked" };
    }
    return { success: true };
  }
}
```

---

<a id="step-7"></a>

## الخطوة 7 — التحقق والاختبار

### 7.1 استراتيجية الاختبار ثلاثية الطبقات

```
┌─────────────────────────────────────────────────┐
│        الطبقة 3: اختبارات بصرية (Visual)         │
│        Playwright + pixelmatch                   │
│        → PDF يتطابق مع Golden Image             │
│        → تكشف أي تغيير بصري غير متوقع           │
├─────────────────────────────────────────────────┤
│        الطبقة 2: اختبارات تكامل (Integration)    │
│        DocumentRenderer.render() → HTML/PDF      │
│        → End-to-end pipeline                     │
│        → Adapter → Engine → Render → Output      │
├─────────────────────────────────────────────────┤
│        الطبقة 1: اختبارات وحدات (Unit)           │
│        كل طبقة بمعزل                             │
│        → PageLayoutEngine (pure functions)       │
│        → Adapters (data transformation)          │
│        → Components (React snapshots)            │
└─────────────────────────────────────────────────┘
```

### 7.2 اختبارات الوحدات (Unit Tests)

#### PageLayoutEngine Tests

```javascript
// __tests__/unit/PageLayoutEngine.test.js

describe("PageLayoutEngine", () => {
  describe("صفحة واحدة", () => {
    test("فاتورة بـ 3 منتجات → صفحة واحدة", () => {
      const model = createMockInvoice({ itemCount: 3 });
      const result = PageLayoutEngine.paginate(model);

      expect(result.totalPages).toBe(1);
      expect(result.pages[0].isFirstPage).toBe(true);
      expect(result.pages[0].isLastPage).toBe(true);
      expect(result.pages[0].sections).toContainEqual(
        expect.objectContaining({ type: "HEADER" })
      );
      expect(result.pages[0].sections).toContainEqual(
        expect.objectContaining({ type: "TOTALS" })
      );
      expect(result.pages[0].sections).toContainEqual(
        expect.objectContaining({ type: "FOOTER" })
      );
    });

    test("فاتورة بـ 8 منتجات (الحد الأقصى لصفحة واحدة) → صفحة واحدة", () => {
      const model = createMockInvoice({ itemCount: 8, hasReference: false });
      const result = PageLayoutEngine.paginate(model);

      expect(result.totalPages).toBe(1);
    });
  });

  describe("صفحات متعددة", () => {
    test("فاتورة بـ 20 منتج → 3 صفحات", () => {
      const model = createMockInvoice({ itemCount: 20 });
      const result = PageLayoutEngine.paginate(model);

      expect(result.totalPages).toBe(3);
      // الصفحة الأولى: header كامل
      expect(result.pages[0].sections[0].type).toBe("HEADER");
      // الصفحة الثانية: header مبسّط
      expect(result.pages[1].sections[0].type).toBe("HEADER_CONTINUATION");
      // الصفحة الأخيرة: تحتوي TOTALS + SIGNATURE
      const lastPage = result.pages[result.totalPages - 1];
      expect(lastPage.isLastPage).toBe(true);
      expect(lastPage.sections).toContainEqual(
        expect.objectContaining({ type: "TOTALS" })
      );
    });

    test("رأس الجدول يتكرر في كل صفحة", () => {
      const model = createMockInvoice({ itemCount: 20 });
      const result = PageLayoutEngine.paginate(model);

      result.pages.forEach((page) => {
        const hasTableHeader = page.sections.some(
          (s) => s.type === "ITEMS_TABLE_HEADER"
        );
        // كل صفحة فيها عناصر يجب أن يكون فيها رأس جدول
        const hasTableRows = page.sections.some(
          (s) => s.type === "ITEMS_TABLE_ROWS"
        );
        if (hasTableRows) {
          expect(hasTableHeader).toBe(true);
        }
      });
    });
  });

  describe("لا يتجاوز أي صفحة الارتفاع المتاح", () => {
    test.each([1, 3, 5, 10, 15, 20, 30, 50])(
      "فاتورة بـ %i منتج — كل صفحة <= 277mm",
      (itemCount) => {
        const model = createMockInvoice({ itemCount });
        const result = PageLayoutEngine.paginate(model);

        result.pages.forEach((page) => {
          expect(page.layout.usedHeight).toBeLessThanOrEqual(277);
        });
      }
    );
  });

  describe("الحتمية", () => {
    test("نفس المدخلات → نفس المخرجات (100 تكرار)", () => {
      const model = createMockInvoice({ itemCount: 15 });
      const first = PageLayoutEngine.paginate(model);

      for (let i = 0; i < 100; i++) {
        const result = PageLayoutEngine.paginate(model);
        expect(result).toEqual(first);
      }
    });
  });
});
```

#### Adapter Tests

```javascript
// __tests__/unit/InvoiceAdapter.test.js

describe("InvoiceAdapter", () => {
  test("يحوّل Invoice Mongoose → DocumentModel", () => {
    const invoice = createMockMongooseInvoice();
    const settings = createMockStoreSettings();
    const result = InvoiceAdapter.adapt(invoice, settings);

    expect(result.meta.type).toBe("INVOICE");
    expect(result.store.name).toBe(settings.storeName);
    expect(result.items).toHaveLength(invoice.items.length);
  });

  test("يتعامل مع حقول deprecated (unitPrice fallback)", () => {
    const invoice = createMockMongooseInvoice({
      items: [{ unitPriceHT: null, unitPrice: 5000 }],
    });
    const result = InvoiceAdapter.adapt(invoice, null);

    expect(result.items[0].unitPrice).toBe(5000);
  });

  test("يرفض بيانات ناقصة عبر Zod", () => {
    const badInvoice = {
      /* بيانات ناقصة */
    };

    expect(() => InvoiceAdapter.adapt(badInvoice, null)).toThrow(/validation/i);
  });

  test("عميل COMPANY يحتوي على companyName", () => {
    const invoice = createMockMongooseInvoice({
      customer: { type: "COMPANY", companyName: "شركة المثال" },
    });
    const result = InvoiceAdapter.adapt(invoice, null);

    expect(result.customer.type).toBe("COMPANY");
    expect(result.customer.companyName).toBe("شركة المثال");
  });
});
```

### 7.3 اختبارات التكامل (Integration Tests)

```javascript
// __tests__/integration/DocumentRenderer.test.js

describe("DocumentRenderer — Integration", () => {
  test("فاتورة كاملة → HTML صالح", async () => {
    const invoice = createFullMockInvoice();
    const html = await DocumentRenderer.render("invoice", invoice, "html");

    expect(html).toContain("<!DOCTYPE html>");
    expect(html).toContain(invoice.invoiceNumber);
    expect(html).toContain("FACTURE");
    // لا يحتوي على placeholders غير مستبدلة
    expect(html).not.toMatch(/\{\{.*?\}\}/);
  });

  test("ضمان كامل → HTML صالح", async () => {
    const guarantee = createFullMockGuarantee();
    const html = await DocumentRenderer.render("guarantee", guarantee, "html");

    expect(html).toContain("BON DE GARANTIE");
    expect(html).not.toMatch(/\{\{.*?\}\}/);
  });

  test("فاتورة 20 منتج → HTML يحتوي 3 صفحات", async () => {
    const invoice = createFullMockInvoice({ itemCount: 20 });
    const html = await DocumentRenderer.render("invoice", invoice, "html");

    const pageCount = (html.match(/class="document-page"/g) || []).length;
    expect(pageCount).toBe(3);
  });

  test("XSS protection — HTML entities escaped", async () => {
    const invoice = createFullMockInvoice({
      customerName: '<script>alert("xss")</script>',
    });
    const html = await DocumentRenderer.render("invoice", invoice, "html");

    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
  });
});
```

### 7.4 اختبارات الانحدار البصري (Visual Regression)

```javascript
// __tests__/visual/visual.test.js
// يتطلب: Playwright + pixelmatch

const { test, expect } = require("@playwright/test");

const TEST_CASES = [
  { name: "invoice-1-item", factory: () => createInvoice(1) },
  { name: "invoice-5-items", factory: () => createInvoice(5) },
  { name: "invoice-20-items", factory: () => createInvoice(20) },
  { name: "invoice-tva", factory: () => createInvoice(3, { hasTVA: true }) },
  {
    name: "invoice-no-tva",
    factory: () => createInvoice(3, { hasTVA: false }),
  },
  {
    name: "invoice-company",
    factory: () => createInvoice(3, { customerType: "COMPANY" }),
  },
  {
    name: "invoice-cancelled",
    factory: () => createInvoice(3, { status: "cancelled" }),
  },
  { name: "guarantee-1-item", factory: () => createGuarantee(1) },
  { name: "guarantee-5-items", factory: () => createGuarantee(5) },
];

for (const tc of TEST_CASES) {
  test(`Visual: ${tc.name}`, async ({ page }) => {
    const data = tc.factory();
    const html = await DocumentRenderer.render(data.type, data, "html");

    // تحميل HTML في Playwright
    await page.setContent(html, { waitUntil: "networkidle" });

    // التقاط screenshot
    const screenshot = await page.screenshot({ fullPage: true });

    // مقارنة مع Golden Image
    expect(screenshot).toMatchSnapshot(`${tc.name}.png`, {
      threshold: 0.001, // 0.1% اختلاف مسموح
    });
  });
}
```

### 7.5 حالات الاختبار الحدية

| الحالة الحدية          | ما يُختبر            | النتيجة المتوقعة                     |
| ---------------------- | -------------------- | ------------------------------------ |
| فاتورة بـ 0 عناصر      | Validation           | Zod يرفض — خطأ واضح                  |
| فاتورة بـ 100 عنصر     | Layout Engine        | 8-10 صفحات بدون overflow             |
| اسم منتج 500 حرف       | CSS truncation       | `text-overflow: ellipsis` بعد 3 أسطر |
| عميل بدون اسم          | Adapter fallback     | يظهر "Client: -"                     |
| بيانات null/undefined  | Null safety          | لا يكسر — يعرض "-" أو يخفي القسم     |
| TVA = 0                | Conditional sections | يخفي قسم TVA + يعرض TOTAL فقط        |
| تاريخ غير صالح         | Date formatting      | يعرض "-" بدل crash                   |
| عملة بأرقام كبيرة      | Currency formatting  | تنسيق صحيح (1,000,000.00 MAD)        |
| خدمة PDF معطلة         | Circuit Breaker      | HTML fallback بدل خطأ 500            |
| Electron على جهاز بطيء | Race condition       | `waitForSelector` بدل `setTimeout`   |

### 7.6 CI/CD Pipeline

```
┌─────────────────────────────────────────────┐
│ PR Created / Push to branch                  │
└──────────┬──────────────────────────────────┘
           │
           ▼
┌──────────────────────────────────────────────┐
│ Step 1: Unit Tests (Jest)                    │
│ → PageLayoutEngine + Adapters + Components   │
│ → ~30 seconds                                │
│ → MUST PASS to continue                      │
└──────────┬───────────────────────────────────┘
           ▼
┌──────────────────────────────────────────────┐
│ Step 2: Integration Tests (Jest)             │
│ → DocumentRenderer end-to-end               │
│ → ~1 minute                                  │
│ → MUST PASS to continue                      │
└──────────┬───────────────────────────────────┘
           ▼
┌──────────────────────────────────────────────┐
│ Step 3: Visual Regression (Playwright)       │
│ → 9 test cases × screenshot comparison      │
│ → ~3 minutes                                 │
│ → WARN on diff > 0.1%, BLOCK on diff > 1%   │
└──────────┬───────────────────────────────────┘
           ▼
┌──────────────────────────────────────────────┐
│ ✅ All passed → Safe to merge                │
└──────────────────────────────────────────────┘
```

---

<a id="step-8"></a>

## الخطوة 8 — خطة الترحيل (Migration Plan)

### 8.1 المبدأ الأساسي: Strangle Fig Pattern

```
لا نحذف النظام القديم أبداً حتى نتأكد 100% من النظام الجديد.
النظامان يعملان بالتوازي، و Feature Flag يتحكم بأيهما يُستخدم.

         Feature Flag
              │
         ┌────▼────┐
         │ v2 أو v3?│
         └──┬───┬──┘
            │   │
    ┌───────▼┐ ┌▼────────┐
    │ v2     │ │ v3      │
    │ (قديم) │ │ (جديد)  │
    │ pdfH.js│ │ doc-    │
    │ guarH. │ │ renderer│
    └────────┘ └─────────┘
```

### 8.2 المراحل الستة

#### المرحلة 0: التحضير (أسبوع 1)

```
الأهداف:
  ✦ إنشاء مجلد lib/document-renderer/ الهيكلي
  ✦ إنشاء constants.js و DesignTokens.js
  ✦ إضافة Feature Flag: DOCUMENT_RENDERER_VERSION في .env
  ✦ كتابة DocumentModel schema مع Zod validation
  ✦ لا تعديل على أي كود إنتاجي

الملفات الجديدة:
  lib/document-renderer/core/constants.js
  lib/document-renderer/core/DesignTokens.js
  lib/document-renderer/core/DocumentModel.js

خطر على الإنتاج: صفر (ملفات جديدة فقط)
```

#### المرحلة 1: محرك التخطيط (أسبوع 2)

```
الأهداف:
  ✦ تنفيذ PageLayoutEngine.paginate()
  ✦ كتابة 20+ unit test
  ✦ التأكد من الحتمية (100 تكرار = نفس النتيجة)
  ✦ اختبار مع بيانات حقيقية من الإنتاج (read-only)

الملفات الجديدة:
  lib/document-renderer/core/PageLayoutEngine.js
  __tests__/unit/PageLayoutEngine.test.js

خطر على الإنتاج: صفر (لا يُستدعى من أي مسار إنتاجي)
```

#### المرحلة 2: المكونات والعرض (أسبوع 3-4)

```
الأهداف:
  ✦ تنفيذ Adapters (InvoiceAdapter + GuaranteeAdapter)
  ✦ تنفيذ React SSR Components (shared + invoice + guarantee)
  ✦ تنفيذ HtmlOutput و PdfOutput
  ✦ تنفيذ DocumentRenderer.render() — نقطة الدخول
  ✦ Snapshot tests لكل مكون

الملفات الجديدة:
  lib/document-renderer/adapters/InvoiceAdapter.js
  lib/document-renderer/adapters/GuaranteeAdapter.js
  lib/document-renderer/components/shared/*.jsx
  lib/document-renderer/components/invoice/*.jsx
  lib/document-renderer/components/guarantee/*.jsx
  lib/document-renderer/styles/*.css.js
  lib/document-renderer/output/HtmlOutput.js
  lib/document-renderer/output/PdfOutput.js
  lib/document-renderer/index.js

خطر على الإنتاج: صفر (لا يُستدعى بعد)
```

#### المرحلة 3: التوازي والمقارنة (أسبوع 5)

```
الأهداف:
  ✦ ربط النظام الجديد بمسارات API الحالية عبر Feature Flag
  ✦ عند DOCUMENT_RENDERER_VERSION=v3:
     - توليد HTML من النظامين (v2 + v3)
     - مقارنة بصرية تلقائية (log الفرق)
     - إرجاع نتيجة v2 (القديم) دائماً للمستخدم
  ✦ جمع بيانات المقارنة لمدة أسبوع

التعديل على الكود الحالي (محدود):
  InvoiceService.generatePDF():
    // إضافة فقط:
    if (process.env.DOCUMENT_RENDERER_VERSION === "v3") {
      try {
        const newHtml = await DocumentRenderer.render("invoice", invoice, "html");
        // مقارنة في الخلفية — لا تؤثر على المستخدم
        compareRenderers(oldHtml, newHtml).catch(logDiff);
      } catch (e) {
        console.warn("[V3 Comparison] Error:", e.message);
      }
    }
    // الكود القديم يعمل كالمعتاد
    return oldResult;

خطر على الإنتاج: ضئيل جداً (try/catch محمي + لا يؤثر على النتيجة)
```

#### المرحلة 4: التبديل التدريجي (أسبوع 6-7)

```
ترتيب التبديل (من الأقل خطورة):

1. الضمان (Guarantee) أولاً:
   - أبسط (لا TVA، لا أنواع عملاء متعددة)
   - Feature Flag: GUARANTEE_RENDERER=v3
   - مراقبة لمدة 3 أيام

2. فاتورة BON DE VENTE:
   - لا TVA (أبسط)
   - Feature Flag: INVOICE_RENDERER=v3 + documentTitle check
   - مراقبة لمدة 3 أيام

3. فاتورة FACTURE (مع TVA):
   - Feature Flag: INVOICE_RENDERER=v3 (كامل)
   - مراقبة لمدة أسبوع

4. فاتورة COMPANY:
   - أعقد الحالات
   - مراقبة لمدة أسبوع

لكل مرحلة:
  ✦ مراقبة سجلات الأخطاء
  ✦ مراجعة PDF يدوياً (عينة من 10 فواتير)
  ✦ مقارنة بصرية تلقائية
  ✦ إمكانية الرجوع فوري بتغيير Feature Flag
```

#### المرحلة 5: التنظيف (أسبوع 8-10)

```
بعد 30 يوم من التشغيل الناجح للنظام الجديد:

1. حذف Feature Flags
2. حذف كود المقارنة
3. حذف pdfHelpers.js (1,375 سطر) ← أكبر تنظيف
4. حذف guaranteeHelpers.js (903 سطر)
5. حذف escapeHtml() من pdfHelpers (React يهرب تلقائياً)
6. تبسيط InvoiceService.generatePDF():
   - حذف renderInvoiceHTML import
   - استبدال بـ DocumentRenderer.render()
7. تبسيط GuaranteeService.generateGuaranteePdf():
   - حذف renderGuaranteeHTML import
   - استبدال بـ DocumentRenderer.render()
8. تحديث الوثائق

الكود المحذوف: ~2,300 سطر
الكود الجديد: ~1,200 سطر (أقل 48% مع قابلية صيانة أعلى بكثير)
```

### 8.3 الجدول الزمني الكامل

```
الأسبوع 1  ████░░░░░░  المرحلة 0: التحضير (constants, tokens, schema)
الأسبوع 2  ████████░░  المرحلة 1: محرك التخطيط + unit tests
الأسبوع 3  ██████████  المرحلة 2a: Adapters + Shared Components
الأسبوع 4  ██████████  المرحلة 2b: Document Components + Output
الأسبوع 5  ████████░░  المرحلة 3: توازي ومقارنة (shadow mode)
الأسبوع 6  ██████░░░░  المرحلة 4a: تبديل الضمان + BON DE VENTE
الأسبوع 7  ██████░░░░  المرحلة 4b: تبديل FACTURE + COMPANY
الأسبوع 8  ████░░░░░░  مراقبة + إصلاح أي مشاكل
الأسبوع 9  ██░░░░░░░░  المرحلة 5a: حذف Feature Flags
الأسبوع 10 ██░░░░░░░░  المرحلة 5b: حذف الكود القديم + توثيق
```

### 8.4 خطة الطوارئ (Rollback)

```
في أي لحظة أثناء المرحلة 4:

السيناريو: مستخدم يبلغ عن مشكلة في PDF
الإجراء:
  1. تغيير Feature Flag فوراً: DOCUMENT_RENDERER_VERSION=v2
  2. النظام القديم يعود للعمل في < 1 دقيقة (restart)
  3. تحليل المشكلة بهدوء
  4. إصلاح + إعادة الاختبار
  5. إعادة التبديل

لا يوجد أي سيناريو يتطلب downtime.
```

### 8.5 معايير نجاح الترحيل

| المعيار               | المقياس            | القبول                  |
| --------------------- | ------------------ | ----------------------- |
| **اتساق بصري**        | pixelmatch diff    | < 0.1%                  |
| **أداء**              | وقت توليد PDF      | ≤ وقت النظام الحالي     |
| **تغطية اختبارات**    | Unit + Integration | > 90%                   |
| **صفر أخطاء إنتاجية** | سجلات الأخطاء      | 0 أخطاء PDF لمدة 7 أيام |
| **حجم الكود**         | سطور الكود         | < 60% من الحالي         |
| **الصيانة**           | أكبر ملف           | < 200 سطر               |

---

## ملخص تنفيذي

### ما الذي نحلّه؟

| المشكلة                  | الحل                          | الأثر              |
| ------------------------ | ----------------------------- | ------------------ |
| 2,278 سطر HTML مضمّن كنص | React SSR Components          | صيانة أسهل 10x     |
| CSS مكرر 400 سطر         | Design Tokens + مكونات مشتركة | مصدر واحد للحقيقة  |
| pagination يعتمد على CSS | محرك تقسيم صفحات حتمي بـ JS   | لا كسر تخطيط أبداً |
| 1,546 سطر InvoiceService | فصل المسؤوليات                | ملفات < 200 سطر    |
| margins متضاربة          | `constants.js` واحد           | سلوك موحّد         |
| لا اختبارات بصرية        | Playwright + pixelmatch       | حماية تلقائية      |

### الأرقام

```
قبل:  ~3,900 سطر معرض للخطر في 3 ملفات ضخمة
بعد:  ~1,200 سطر في 20+ ملف صغير ومُختبر
توفير: 48% أقل كوداً + قابلية صيانة أعلى بكثير
زمن:  10 أسابيع (بدون كسر الإنتاج)
```

---

> **هذا النظام مُصمم للإنتاج لسنوات.** كل قرار معماري مبني على تحليل فعلي للكود الحالي، وكل مرحلة ترحيل محمية بـ Feature Flag و Rollback فوري.
