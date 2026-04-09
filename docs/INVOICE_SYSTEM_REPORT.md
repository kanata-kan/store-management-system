# 📋 تقرير شامل: نظام الفواتير والضمان و PDF

> **التاريخ:** 2026-03-25
> **المشروع:** Abidin Électroménager - Store Management System
> **الـ Branch:** `feature/new-invoice-system`
> **الهدف:** توثيق كامل للنظام الحالي قبل إعادة البناء

---

## 1. البنية العامة (Architecture Overview)

```
┌─────────────────────────────────────────────────────────────────┐
│                        FRONTEND (Next.js App Router)            │
│                                                                 │
│  ┌──────────────┐  ┌───────────────┐  ┌──────────────────────┐  │
│  │ Dashboard     │  │ Cashier       │  │ Print Pages          │  │
│  │ /dashboard/   │  │ /cashier/     │  │ /(print)/invoice/    │  │
│  │  invoices/    │  │  invoices/    │  │ /(print)/guarantee/  │  │
│  │  guarantees/  │  │  guarantees/  │  │                      │  │
│  └──────┬───────┘  └──────┬────────┘  └──────────┬───────────┘  │
│         │                  │                      │              │
│  ┌──────▼──────────────────▼──────────────────────▼───────────┐  │
│  │                   PrintService.js                          │  │
│  │  requestInvoicePrint() / requestGuaranteePrint()           │  │
│  │  requestDailySummaryPrint()                                │  │
│  │  → Electron: fetch HTML → IPC printHTML → printToPDF       │  │
│  │  → Browser:  window.open(/invoice/[id]) → Ctrl+P          │  │
│  └────────────────────────────┬───────────────────────────────┘  │
├───────────────────────────────┼──────────────────────────────────┤
│                        API ROUTES                                │
│                                                                  │
│  /api/invoices/               GET     (Manager: قائمة الفواتير)  │
│  /api/invoices/my-invoices    GET     (Cashier: فواتيري)         │
│  /api/invoices/[id]           GET     (تفاصيل فاتورة)            │
│  /api/invoices/[id]/status    PATCH   (Manager: تحديث الحالة)    │
│  /api/invoices/[id]/print-html GET   (HTML للطباعة)              │
│  /api/invoices/[id]/pdf       GET     (PDF عبر Microservice)     │
│  /api/guarantees/             GET     (Manager: قائمة الضمانات)  │
│  /api/guarantees/my-guarantees GET   (Cashier: ضماناتي)          │
│  /api/guarantees/[id]         GET/PATCH (تفاصيل/تحديث ضمان)     │
│  /api/guarantees/[id]/html    GET     (HTML للطباعة)              │
│  /api/guarantees/by-invoice/[invoiceId] GET (ضمانات فاتورة)     │
│  /api/guarantees/stats        GET     (Manager: إحصائيات)        │
├──────────────────────────────────────────────────────────────────┤
│                        SERVICES                                  │
│                                                                  │
│  InvoiceService.js  → createInvoiceFromSale()                    │
│                     → createInvoiceFromOrder()                   │
│                     → getInvoices() / getCashierInvoices()       │
│                     → getManagerInvoices()                       │
│                     → getInvoiceById()                           │
│                     → generatePDF()                              │
│                     → updateInvoiceStatus()                      │
│                     → calculateWarrantyStatus()                  │
│                                                                  │
│  GuaranteeService.js → createGuaranteeFromInvoice()              │
│                      → getGuarantees() / getCashierGuarantees()  │
│                      → getGuaranteeById() / getGuaranteeByNumber │
│                      → updateGuaranteeStatus()                   │
│                      → generateGuaranteePdf()                    │
│                      → getWarrantyStats()                        │
│                                                                  │
│  PrintService.js    → requestInvoicePrint()                      │
│                     → requestGuaranteePrint()                    │
│                     → requestDailySummaryPrint()                 │
├──────────────────────────────────────────────────────────────────┤
│                        MODELS (MongoDB/Mongoose)                 │
│                                                                  │
│  Invoice.js    → invoiceSchema + invoiceItemSchema               │
│  Guarantee.js  → guaranteeSchema + guaranteeItemSchema           │
│  Sale.js       → (Legacy: single-product sale)                   │
│  Order.js      → (New: multi-product order)                      │
├──────────────────────────────────────────────────────────────────┤
│                        EXTERNAL SERVICES                         │
│                                                                  │
│  PdfServiceClient.js → Puppeteer Microservice (PDF_SERVICE_URL)  │
│                       → POST /generate-pdf { html, options }     │
│                       → Returns PDF Buffer                       │
└──────────────────────────────────────────────────────────────────┘
```

---

## 2. نموذج البيانات (Data Models)

### 2.1 Invoice Model (`lib/models/Invoice.js`)

```
Invoice {
  invoiceNumber:  String   (unique, format: INV-YYYYMMDD-XXXX)
  order:          ObjectId → Order   (جديد: طلب متعدد المنتجات)
  sale:           ObjectId → Sale    (قديم: بيع منتج واحد)
  
  // ⚡ قاعدة: يجب أن يكون إما order أو sale (ليس الاثنين معاً)
  
  customer: {
    type:             "PERSON" | "COMPANY"
    name:             String (اختياري)
    phone:            String (اختياري)
    email:            String (اختياري)
    companyName:      String (مطلوب لشركة + TVA)
    legalIdentifier:  String (ICE/RC، مطلوب لشركة + TVA)
    companyAddress:   { street, city, postalCode, country }
    contactPerson:    { name, phone, email }
  }
  
  items: [{
    productSnapshot: {
      reference:    String (المرجع الأساسي)
      designation:  String (التسمية)
      name:         String (الاسم القديم)
      brand:        String
      category:     String
      subCategory:  String
      model, color, capacity: String
    }
    quantity:       Number
    unitPriceHT:    Number (سعر الوحدة بدون ضريبة)
    tvaRate:        Number (0 إلى 1)
    tvaAmount:      Number (مبلغ الضريبة)
    totalPriceHT:   Number
    totalPriceTTC:  Number
    unitPrice:      Number (⚠️ DEPRECATED)
    totalPrice:     Number (⚠️ DEPRECATED)
    warranty: {
      hasWarranty:     Boolean
      durationMonths:  Number
      startDate:       Date
      expirationDate:  Date
      serialNumber:    String
    }
  }]
  
  documentType:   "RECEIPT" | "INVOICE"
  documentTitle:  "FACTURE" | "FACTURE SANS TVA" | "BON DE VENTE"
  
  subtotal:       Number (مجموع HT)
  tvaAmount:      Number (مجموع TVA)
  totalAmount:    Number (مجموع TTC)
  
  cashier:        ObjectId → User
  status:         "active" | "cancelled" | "returned" | "paid"
  cancelledBy:    ObjectId → User
  cancelledAt:    Date
  cancellationReason: String
  
  timestamps:     { createdAt, updatedAt }
}
```

**Virtual Fields:**
- `hasTVA` → `tvaAmount > 0`
- `hasWarranty` → أي عنصر فيه ضمان
- `hasActiveWarranty` → ضمان لم ينتهِ
- `hasExpiredWarranty` → ضمان منتهي
- `warrantyExpiringSoon` → ينتهي خلال 7 أيام

**Indexes:**
- `invoiceNumber` (unique)
- `order`, `sale`
- `customer.name` (text), `customer.phone`, `customer.type`
- `customer.companyName` (text), `customer.legalIdentifier`
- `cashier + createdAt`, `status + createdAt`
- `items.warranty.expirationDate`, `items.warranty.hasWarranty + expirationDate`

---

### 2.2 Guarantee Model (`lib/models/Guarantee.js`)

```
Guarantee {
  guaranteeNumber:  String (unique, format: GAR-YYYY-XXXX)
  sale:             ObjectId → Sale
  order:            ObjectId → Order
  invoice:          ObjectId → Invoice (مطلوب)
  
  customer:         { ... نفس بنية Invoice.customer ... }
  
  items: [{
    productSnapshot: { reference, designation, name, brand, ... }
    quantity:        Number
    warranty: {
      durationMonths:  Number (مطلوب)
      startDate:       Date   (مطلوب)
      expirationDate:  Date   (مطلوب)
      serialNumber:    String
    }
    // ❌ لا يوجد بيانات مالية (أسعار، TVA، مجاميع)
  }]
  
  cashier:           ObjectId → User
  status:            "active" | "claimed" | "expired" | "cancelled"
  cancelledBy, cancelledAt, cancellationReason
  claimedAt:         Date
  claimNotes:        String
  
  timestamps:        { createdAt, updatedAt }
}
```

**Virtual Fields:**
- `hasActiveWarranty`, `hasExpiredWarranty`, `warrantyExpiringSoon`
- `earliestExpiration`, `latestExpiration`

**Static Methods:**
- `generateGuaranteeNumber()` → `GAR-YYYY-XXXX`

---

## 3. مسار إنشاء الفاتورة (Invoice Creation Flow)

```
┌──────────┐     ┌──────────────────┐     ┌─────────────────────┐
│  Sale     │────▶│  InvoiceService  │────▶│  Invoice Document   │
│  أو      │     │                  │     │  (MongoDB)          │
│  Order   │     │  createInvoice   │     └─────────┬───────────┘
└──────────┘     │  FromSale()      │               │
                 │  FromOrder()     │     ┌─────────▼───────────┐
                 └──────────────────┘     │  GuaranteeService   │
                                          │  createGuarantee    │
                                          │  FromInvoice()      │
                                          └─────────┬───────────┘
                                                    │
                                          ┌─────────▼───────────┐
                                          │  Guarantee Document │
                                          │  (إذا كان فيه ضمان)│
                                          └─────────────────────┘
```

### 3.1 المسار من Sale (منتج واحد - Legacy)

1. `InvoiceService.createInvoiceFromSale(data)` يستقبل:
   - `saleId`, `documentType`, `customer`, `productId`, `quantity`, `sellingPriceHT`, `tvaRate`, `cashierId`
2. يتحقق من VAT customer إذا `tvaRate > 0 && documentType === "INVOICE"`
3. يجلب المنتج مع populate (brand, category...)
4. يبني `productSnapshot` + حساب warranty
5. يحسب TVA amounts: `unitPriceHT × tvaRate × quantity`
6. يحدد `documentTitle`:
   - `tvaRate > 0` → `"FACTURE"`
   - `tvaRate = 0 && documentType === "INVOICE"` → `"FACTURE SANS TVA"`
   - `documentType === "RECEIPT"` → `"BON DE VENTE"`
7. يولّد `invoiceNumber`: `INV-YYYYMMDD-XXXX`
8. يحفظ Invoice
9. **تلقائياً** ينشئ Guarantee إذا فيه warranty items

### 3.2 المسار من Order (متعدد المنتجات - جديد)

1. `InvoiceService.createInvoiceFromOrder(data)` يستقبل:
   - `orderId`, `documentType`, `customer`, `cashierId`
2. يجلب Order مع items
3. يبني `invoiceItems[]` من `order.items[]`
4. يحسب المجاميع من Order totals: `subtotalHT`, `totalTvaAmount`, `totalAmountTTC`
5. نفس المنطق للباقي (documentTitle, invoiceNumber, Guarantee)

---

## 4. نظام أنواع المستندات (Document Type System)

| documentType | documentTitle | TVA | الوصف |
|---|---|---|---|
| `INVOICE` | `FACTURE` | > 0 | فاتورة قانونية مع ضريبة |
| `INVOICE` | `FACTURE SANS TVA` | = 0 | فاتورة بدون ضريبة |
| `RECEIPT` | `BON DE VENTE` | = 0 | إيصال بيع |

### قواعد التحقق من العميل (VAT Validation):
- **إذا TVA > 0 و INVOICE:**
  - `COMPANY`: يجب `companyName` + `legalIdentifier` + `companyAddress` (street, city, country)
  - `PERSON`: يجب `name`
- **إذا TVA = 0:** لا تحقق (backward compatible)

---

## 5. نظام العملة والضريبة (Currency & TVA)

| الإعداد | القيمة |
|---|---|
| **العملة** | MAD (درهم مغربي) |
| **Locale** | `fr-MA` |
| **الأرقام العشرية** | 0-2 (الأسعار أعداد صحيحة `Math.round`) |
| **TVA Rate** | `0` إلى `1` (مثال: `0.20` = 20%) |
| **الحساب** | `HT × (1 + tvaRate) = TTC` |

### المعرّفات الضريبية (Tax Identifiers):
- **ICE** - Identifiant Commun de l'Entreprise (15 رقم)
- **IF** - Identifiant Fiscal (9 أرقام)
- **RC** - Registre de Commerce
- **Patente** - (اختياري)

> ⚠️ حالياً قيم placeholder في `storeLegalInfo.js`، يجب استبدالها في الإنتاج.

---

## 6. نظام الترقيم (Numbering System)

| المستند | الصيغة | مثال |
|---|---|---|
| **فاتورة** | `INV-YYYYMMDD-XXXX` | `INV-20260325-0001` |
| **ضمان** | `GAR-YYYY-XXXX` | `GAR-2026-0001` |

> **ملاحظة:** الترقيم الحالي يستعمل `INV` لجميع أنواع المستندات. يوجد كود جاهز (معلّق) لاستعمال prefixes مختلفة (`FAC-`, `BV-`).

---

## 7. نظام الضمان (Warranty System)

### 7.1 دورة حياة الضمان

```
                    إنشاء Invoice
                         │
                    (فيه warranty items?)
                    /              \
                  نعم               لا
                   │                 │
          إنشاء Guarantee        (لا شيء)
          status: "active"
                   │
        ┌──────────┼──────────┐
        ▼          ▼          ▼
    "active"   "claimed"  "expired"   "cancelled"
   (سارية)   (مطالب بها) (منتهية)  (ملغاة)
```

### 7.2 تتبع الضمان

- **حساب الانتهاء:** `startDate + durationMonths`
- **الحالات المحسوبة (Virtual):**
  - `active`: `expirationDate >= today`
  - `expired`: `expirationDate < today`
  - `expiringSoon`: `expirationDate` خلال 7 أيام
- **Serial Number:** اختياري، لتتبع الوحدة المحددة
- **Claims:** `claimedAt` + `claimNotes` لتسجيل المطالبة

### 7.3 Warranty Stats API

```json
{
  "total": 150,
  "active": 120,
  "claimed": 5,
  "expired": 20,
  "cancelled": 5,
  "expiringSoon": 3,
  "expiringIn7Days": 3,
  "expiringIn30Days": 12
}
```

---

## 8. نظام الطباعة و PDF (Print & PDF System)

### 8.1 البنية الحالية

```
┌─────────────────────────────────────────────────────┐
│                   PrintService.js                    │
│                                                     │
│  requestInvoicePrint(invoiceId)                     │
│  requestGuaranteePrint(guaranteeId)                 │
│  requestDailySummaryPrint(summaryData)              │
│                                                     │
│  ┌─────────────────┐  ┌──────────────────────────┐  │
│  │  ELECTRON PATH   │  │  BROWSER PATH            │  │
│  │                  │  │                           │  │
│  │  1. fetch HTML   │  │  1. window.open(          │  │
│  │     from API     │  │     /invoice/[id])        │  │
│  │     (credentials │  │  2. User prints with      │  │
│  │      include)    │  │     Ctrl+P                │  │
│  │  2. IPC printHTML│  │                           │  │
│  │  3. Electron     │  │                           │  │
│  │     printToPDF   │  │                           │  │
│  │  4. shell.open   │  │                           │  │
│  │     (PDF viewer) │  │                           │  │
│  └─────────────────┘  └──────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### 8.2 توليد HTML

| الملف | الدور |
|---|---|
| `lib/utils/pdfHelpers.js` | قالب HTML للفاتورة (inline CSS + template literals) |
| `lib/utils/guaranteeHelpers.js` | قالب HTML للضمان (نفس الهوية البصرية) |
| `lib/utils/storeLegalInfo.js` | بيانات المتجر القانونية |
| `lib/utils/currencyConfig.js` | تهيئة العملة (MAD) |
| `lib/utils/dateFormatters.js` | تنسيق التواريخ |

**بنية القالب (A4 Print-First):**
```
┌─────────────────────────────────────┐
│ HEADER (fixed: 45mm)               │
│ - اسم المتجر + شعار + badge       │
├─────────────────────────────────────┤
│ INFO GRID (min: 25mm)              │
│ - بيانات العميل + تفاصيل الفاتورة │
├─────────────────────────────────────┤
│ PRODUCTS TABLE (flexible)          │
│ - المنتجات مع الأسعار والضريبة    │
├─────────────────────────────────────┤
│ TOTALS (fixed: 25mm)               │
│ - HT, TVA, TTC                     │
├─────────────────────────────────────┤
│ WARRANTY CONDITIONS (flexible)     │
│ - شروط الضمان (FR/AR ثنائي اللغة) │
├─────────────────────────────────────┤
│ SIGNATURE ZONE (fixed: 40mm)       │
├─────────────────────────────────────┤
│ FOOTER (fixed: 15mm)               │
│ - معرّفات ضريبية + عنوان + هاتف   │
└─────────────────────────────────────┘
```

### 8.3 نظام PDF عبر Microservice

```
Next.js API ──▶ PdfServiceClient ──▶ External Puppeteer Service
                                      (PDF_SERVICE_URL)
                                      POST /generate-pdf
                                      { html, options }
                                      ◀── PDF Buffer
```

**إعدادات PDF:**
- `format: "A4"`
- `margin: { top: 40px, right: 40px, bottom: 40px, left: 40px }`
- `printBackground: true`
- `timeout: 30s`

**متغيرات البيئة:**
- `PDF_SERVICE_URL` (مطلوب في الإنتاج، default: `http://localhost:3001`)

### 8.4 صفحات الطباعة (Print Pages)

| المسار | الملف | الوصف |
|---|---|---|
| `/(print)/invoice/[id]` | Server Component | يجلب بيانات الفاتورة ويعرض HTML |
| `/(print)/guarantee/[id]` | Server Component | يجلب بيانات الضمان ويعرض HTML |
| `/invoices/[id]/print` | Legacy print page | (قديم، فيه `print.css`) |

> **ملاحظة:** صفحات `(print)` تستعمل `dangerouslySetInnerHTML` وlayout مبسط بدون app shell.

### 8.5 Electron Integration

| الملف | الدور |
|---|---|
| `electron/main.js` | IPC handlers: `print:url`, `print:html`, `pdf:open` |
| `electron/preload.js` | Bridge APIs: `electronAPI.print.*`, `electronAPI.pdf.*` |

**مسار الطباعة في Electron:**
1. Renderer يجلب HTML من API مع `credentials: "include"`
2. يرسل HTML عبر IPC → `print:html`
3. Main process ينشئ hidden BrowserWindow
4. يحمّل HTML كـ `data:text/html;base64,...`
5. يولّد PDF عبر `printToPDF()`
6. يفتح PDF في viewer الافتراضي

---

## 9. نظام الصلاحيات (Authorization)

| العملية | الصلاحية | الملاحظة |
|---|---|---|
| قائمة جميع الفواتير | Manager فقط | `GET /api/invoices` |
| فواتيري | Cashier + Manager | `GET /api/invoices/my-invoices` |
| تفاصيل فاتورة | Cashier (ملكه فقط) / Manager (الكل) | `GET /api/invoices/[id]` |
| تحديث حالة فاتورة | Manager فقط | `PATCH /api/invoices/[id]/status` |
| HTML طباعة فاتورة | Cashier + Manager | `GET /api/invoices/[id]/print-html` |
| PDF فاتورة | Cashier + Manager | `GET /api/invoices/[id]/pdf` |
| قائمة جميع الضمانات | Manager فقط | `GET /api/guarantees` |
| ضماناتي | Cashier + Manager | `GET /api/guarantees/my-guarantees` |
| تفاصيل ضمان | Cashier + Manager | `GET /api/guarantees/[id]` |
| تحديث حالة ضمان | Manager فقط | `PATCH /api/guarantees/[id]` |
| إحصائيات الضمان | Manager فقط | `GET /api/guarantees/stats` |

**آلية المصادقة:**
- HTTP-Only Cookie: `session_token` (JWT)
- `extractTokenFromRequest()` → `cookies()` أو `request.headers.get("cookie")`
- Client fetch: `credentials: "include"`

---

## 10. ملفات الواجهة الأمامية (Frontend Components)

### 10.1 Dashboard (Manager)

| الملف | الوصف |
|---|---|
| `app/dashboard/invoices/InvoicesPageClient.js` | صفحة إدارة الفواتير (بحث، تصفية، pagination) |
| `app/dashboard/invoices/InvoiceTable.js` | جدول عرض الفواتير |
| `app/dashboard/invoices/InvoiceDetailModal.js` | نافذة تفاصيل الفاتورة |
| `app/dashboard/guarantees/GuaranteesPageClient.js` | صفحة إدارة الضمانات |
| `app/dashboard/guarantees/[id]/GuaranteeDetailClient.js` | تفاصيل ضمان واحد |

### 10.2 Cashier

| الملف | الوصف |
|---|---|
| `app/cashier/invoices/CashierInvoicesPageClient.js` | صفحة فواتير الكاشير |
| `app/cashier/invoices/CashierInvoiceTable.js` | جدول فواتير الكاشير |
| `app/cashier/guarantees/CashierGuaranteesClient.js` | صفحة ضمانات الكاشير |
| `app/cashier/guarantees/CashierGuaranteeTable.js` | جدول ضمانات الكاشير |

### 10.3 Sale Flow

| الملف | الوصف |
|---|---|
| `components/domain/sale/SaleSuccessMessage.js` | رسالة نجاح البيع مع زر الطباعة |

---

## 11. المشاكل المعروفة والديون التقنية (Known Issues & Tech Debt)

### 🔴 مشاكل حرجة

1. **401 Unauthorized عند تحميل PDF في Electron**
   - السبب: Electron hidden window لا يملك session cookies
   - الحل المقترح: fetch PDF في renderer (مع cookies) ثم إرسال عبر IPC

2. **Footer لا يثبت في أسفل الصفحة عند الطباعة**
   - السبب: `min-height: auto` في `@media print` بدل `min-height: 277mm`
   - الموقع: `pdfHelpers.js` → INVOICE_HTML_TEMPLATE → print CSS

3. **Duplicate filter logic في `getInvoices()`**
   - `customerType`, `hasVat`, `companyName`, `legalIdentifier` filters مكررة مرتين
   - الموقع: `InvoiceService.js` lines ~724-775

### 🟡 ديون تقنية

4. **Deprecated fields:** `unitPrice` و `totalPrice` في invoiceItemSchema
   - يجب حذفها بعد التأكد من عدم استعمالها في الواجهة

5. **Warranty filtering بعد الـ query (client-side)**
   - `warrantyStatus` يتم تصفيته بعد `find()` (في الذاكرة)
   - السبب: حالة الضمان محسوبة (virtual) وليست مخزنة
   - يؤثر على دقة pagination عند استعمال warranty filters

6. **Status route inconsistency**
   - `PATCH /api/invoices/[id]/status` يستدعي `updateInvoiceStatus(invoiceId, status, user)` بـ 3 args
   - لكن `updateInvoiceStatus()` يتوقع 4 args: `(invoiceId, status, managerId, reason)`
   - ⚠️ هذا قد يسبب خطأ في وقت التشغيل

7. **Print CSS مزدوج**
   - CSS موجود داخل HTML template (`pdfHelpers.js`) + ملف خارجي (`print.css`)
   - يجب توحيد المصدر

8. **PDF Service URL hardcoded fallback**
   - `localhost:3001` كـ default في development
   - في production يرمي خطأ إذا غير معرّف (جيد)

9. **No retry logic في PdfServiceClient**
   - Timeout فقط (30s)، بدون retry عند فشل مؤقت

---

## 12. خريطة الملفات (File Map)

```
lib/
├── models/
│   ├── Invoice.js              ← نموذج الفاتورة
│   ├── Guarantee.js            ← نموذج الضمان
│   ├── Sale.js                 ← نموذج البيع (legacy)
│   └── Order.js                ← نموذج الطلب (جديد)
├── services/
│   ├── InvoiceService.js       ← خدمة الفاتورة (1546 سطر)
│   ├── GuaranteeService.js     ← خدمة الضمان (654 سطر)
│   └── PrintService.js         ← خدمة الطباعة (429 سطر)
├── utils/
│   ├── pdfHelpers.js           ← قالب HTML الفاتورة (1375 سطر)
│   ├── guaranteeHelpers.js     ← قالب HTML الضمان (903 سطر)
│   ├── pdfServiceClient.js     ← عميل PDF Microservice (164 سطر)
│   ├── storeLegalInfo.js       ← بيانات المتجر القانونية (127 سطر)
│   ├── vatCustomerValidator.js ← تحقق عميل VAT (169 سطر)
│   ├── currencyConfig.js       ← تهيئة العملة MAD (71 سطر)
│   └── dateFormatters.js       ← تنسيق التواريخ
├── validation/
│   └── invoice.validation.js   ← Zod validation schemas
└── auth/
    └── middleware.js            ← JWT auth middleware

app/
├── (print)/
│   ├── layout.js               ← Layout مبسط للطباعة
│   ├── invoice/[id]/page.js    ← صفحة طباعة الفاتورة
│   └── guarantee/[id]/page.js  ← صفحة طباعة الضمان
├── api/
│   ├── invoices/
│   │   ├── route.js            ← GET /api/invoices
│   │   ├── my-invoices/route.js ← GET /api/invoices/my-invoices
│   │   └── [id]/
│   │       ├── route.js        ← GET /api/invoices/[id]
│   │       ├── status/route.js ← PATCH /api/invoices/[id]/status
│   │       ├── print-html/route.js ← GET (HTML للطباعة)
│   │       └── pdf/route.js    ← GET (PDF عبر microservice)
│   └── guarantees/
│       ├── route.js            ← GET /api/guarantees
│       ├── my-guarantees/route.js ← GET /api/guarantees/my-guarantees
│       ├── stats/route.js      ← GET /api/guarantees/stats
│       ├── by-invoice/[invoiceId]/route.js
│       └── [id]/
│           ├── route.js        ← GET/PATCH /api/guarantees/[id]
│           └── html/route.js   ← GET (HTML للطباعة)
├── dashboard/
│   ├── invoices/               ← واجهة Manager للفواتير
│   └── guarantees/             ← واجهة Manager للضمانات
├── cashier/
│   ├── invoices/               ← واجهة Cashier للفواتير
│   └── guarantees/             ← واجهة Cashier للضمانات
└── invoices/[id]/print/        ← Legacy print page

electron/
├── main.js                     ← IPC handlers (print:url, print:html, pdf:open)
├── preload.js                  ← Bridge APIs (electronAPI.print.*, electronAPI.pdf.*)
├── config.js                   ← Build configuration
├── PRINTING_SYSTEM.md          ← توثيق نظام الطباعة
└── PRINTING_API.md             ← توثيق API الطباعة
```

---

## 13. متغيرات البيئة المطلوبة (Environment Variables)

| المتغير | الوصف | مطلوب |
|---|---|---|
| `PDF_SERVICE_URL` | رابط خدمة PDF (Puppeteer) | ✅ Production |
| `MONGODB_URI` | رابط قاعدة البيانات | ✅ |
| `JWT_SECRET` | مفتاح JWT | ✅ |
| `NODE_ENV` | `development` / `production` | ✅ |

---

## 14. ملخص تنفيذي (Executive Summary)

### ما هو موجود ويعمل ✅
- إنشاء فواتير من Sale (منتج واحد) و Order (متعدد)
- 3 أنواع مستندات: FACTURE, FACTURE SANS TVA, BON DE VENTE
- نظام TVA كامل (HT/TTC) مع تحقق من بيانات العميل
- دعم عملاء PERSON و COMPANY
- نظام ضمان تلقائي مرتبط بالفاتورة
- تتبع حالة الضمان (active/claimed/expired/cancelled)
- طباعة HTML في Browser و Electron
- PDF عبر Puppeteer microservice
- نظام صلاحيات (Manager/Cashier)
- ترقيم تلقائي (INV-/GAR-)
- بحث وتصفية متقدمة مع pagination

### ما يحتاج تحسين 🔧
- إصلاح 401 PDF في Electron
- توحيد print CSS (inline vs external)
- إصلاح duplicate filters في getInvoices
- إصلاح status route parameter mismatch
- حذف deprecated fields
- تحسين warranty filtering (post-query → in-query)
- إضافة retry logic لـ PdfServiceClient
- استبدال placeholder tax identifiers

---

> **هذا التقرير يمثل الحالة الدقيقة للنظام على `main` branch بتاريخ 2026-03-25.**
> **أي تعديل جديد يجب أن ينطلق من هذا الأساس.**
