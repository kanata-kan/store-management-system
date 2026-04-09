# Models Reference

> Complete reference for all database models

**Last Updated:** 2025-01-04  
**Status:** ✅ Complete

---

## Overview

This document provides a complete reference for all database models in the system, including schemas, relationships, and usage guidelines.

---

## Core Models

### SalesTransactionItem (STI)

**Purpose:** Single Source of Truth for all financial and statistical data

**Role:** Financial Truth (Statistics Source)

**Key Fields:**
```javascript
{
  // Identity
  transactionItemId: ObjectId (unique)
  transactionNumber: String
  
  // Source Reference
  sourceType: "SALE" | "ORDER"
  sourceId: ObjectId → Sale or Order
  sourceItemIndex: Number
  
  // Business Event Data (immutable)
  transactionDate: Date
  cashier: ObjectId → User
  
  // Product Snapshot (immutable)
  productSnapshot: {
    productId: ObjectId
    categoryId: ObjectId
    subCategoryId: ObjectId
    name: String
    brand: String
    category: String
    subCategory: String
    purchasePrice: Number
    priceRange: { min, max }
    warranty: { enabled, durationMonths }
  }
  
  // Financial Data (immutable, pre-calculated)
  quantity: Number
  unitPriceHT: Number
  tvaRate: Number
  tvaAmount: Number
  unitPriceTTC: Number
  lineTotalHT: Number
  lineTotalTTC: Number
  lineTvaAmount: Number
  costHT: Number
  profit: Number
  
  // Status (only mutable field)
  status: "active" | "cancelled" | "returned"
  
  // Cancellation Metadata
  cancelledBy: ObjectId → User
  cancelledAt: Date
  cancellationReason: String
  
  // Invoice Link
  invoiceId: ObjectId → Invoice
}
```

**Usage:**
- ✅ All statistics calculations
- ✅ All financial reporting
- ✅ All revenue/profit calculations
- ❌ NOT used for display (use Sale/Order)

**Immutability:**
- Financial fields CANNOT be modified
- Only status can change (for cancellations)

**Location:** `lib/models/SalesTransactionItem.js`

---

### Sale

**Purpose:** Single-product sale workflow document

**Role:** Workflow Document (Display Only)

**Key Fields:**
```javascript
{
  // Product Reference
  product: ObjectId → Product
  
  // Quantity & Pricing
  quantity: Number
  sellingPriceHT: Number
  tvaRate: Number
  tvaAmount: Number
  sellingPriceTTC: Number
  
  // Document Type
  saleDocumentType: "NONE" | "RECEIPT" | "INVOICE"
  
  // Customer (optional)
  customer: {
    name: String
    phone: String
  }
  
  // Staff
  cashier: ObjectId → User
  
  // Status
  status: "active" | "cancelled" | "returned"
  
  // STI Link
  transactionItemId: ObjectId → SalesTransactionItem
  
  // Product Snapshot (historical)
  productSnapshot: {
    productId: ObjectId
    categoryId: ObjectId
    subCategoryId: ObjectId
    name: String
    brand: String
    category: String
    subCategory: String
    purchasePrice: Number
    priceRange: { min, max }
    warranty: { enabled, durationMonths }
  }
  
  // Cancellation
  cancelledBy: ObjectId → User
  cancelledAt: Date
  cancellationReason: String
}
```

**Usage:**
- ✅ Display sale details
- ✅ Business workflow
- ❌ NOT used for statistics (use STI)

**Location:** `lib/models/Sale.js`

---

### Order

**Purpose:** Multi-product order workflow document

**Role:** Workflow Document (Display Only)

**Key Fields:**
```javascript
{
  // Identity
  orderNumber: String (unique)
  
  // Items (embedded documents)
  items: [
    {
      productId: ObjectId → Product
      quantity: Number
      unitPriceHT: Number
      tvaRate: Number
      tvaAmount: Number
      unitPriceTTC: Number
      lineTotalHT: Number
      lineTotalTTC: Number
      lineTvaAmount: Number
      priceOverride: Boolean
      productSnapshot: {
        productId: ObjectId
        categoryId: ObjectId
        subCategoryId: ObjectId
        name: String
        brand: String
        category: String
        subCategory: String
        purchasePrice: Number
        priceRange: { min, max }
        warranty: { enabled, durationMonths }
      }
    }
  ]
  
  // Financial Totals
  subtotalHT: Number
  totalTvaAmount: Number
  totalAmountTTC: Number
  
  // Document Type
  saleDocumentType: "NONE" | "RECEIPT" | "INVOICE"
  
  // Customer (optional)
  customer: {
    name: String
    phone: String
  }
  
  // Staff
  cashier: ObjectId → User
  
  // Status
  status: "active" | "cancelled" | "returned"
  
  // STI Links
  transactionItemIds: [ObjectId] → SalesTransactionItem[]
  
  // Invoice Link
  invoice: ObjectId → Invoice
  
  // Cancellation
  cancelledBy: ObjectId → User
  cancelledAt: Date
  cancellationReason: String
}
```

**Usage:**
- ✅ Display order details
- ✅ Business workflow
- ❌ NOT used for statistics (use STI)

**Location:** `lib/models/Order.js`

---

### Product

**Purpose:** Product catalog and inventory

**Key Fields:**
```javascript
{
  // Basic Information
  name: String
  reference: String (unique, optional)
  description: String
  
  // Relationships
  brand: ObjectId → Brand
  category: ObjectId → Category
  subCategory: ObjectId → SubCategory
  supplier: ObjectId → Supplier
  
  // Pricing
  purchasePrice: Number
  salePrice: Number
  priceRange: { min, max }
  
  // Stock Management
  stock: Number
  lowStockThreshold: Number
  isLowStock: Boolean
  
  // Status
  status: "active" | "inactive" | "discontinued"
  
  // Metadata
  createdBy: ObjectId → User
  updatedBy: ObjectId → User
}
```

**Location:** `lib/models/Product.js`

---

### Invoice

**Purpose:** Legal/accounting documents

**Key Fields:**
```javascript
{
  // Identity
  invoiceNumber: String (unique)
  
  // Document Type
  documentType: "RECEIPT" | "INVOICE"
  
  // Source Reference
  saleId: ObjectId → Sale (optional)
  orderId: ObjectId → Order (optional)
  
  // Customer (snapshot)
  customer: {
    name: String
    phone: String
    email: String (optional)
  }
  
  // Items (snapshot)
  items: [
    {
      productName: String
      quantity: Number
      unitPrice: Number
      subtotal: Number
    }
  ]
  
  // Financial Totals
  subtotalHT: Number
  tvaAmount: Number
  totalAmountTTC: Number
  
  // Staff
  cashier: ObjectId → User
  
  // Status
  status: "active" | "cancelled"
  
  // Cancellation
  cancelledBy: ObjectId → User
  cancelledAt: Date
  cancellationReason: String
}
```

**Usage:**
- ✅ Legal/accounting documents
- ✅ PDF generation
- ❌ NOT used for financial calculations (use STI)

**Location:** `lib/models/Invoice.js`

---

### User

**Purpose:** User accounts and authentication

**Key Fields:**
```javascript
{
  // Identity
  email: String (unique)
  password: String (hashed)
  
  // Profile
  firstName: String
  lastName: String
  phone: String (optional)
  
  // Role
  role: "manager" | "cashier"
  
  // Status
  isSuspended: Boolean
  suspendedBy: ObjectId → User
  suspendedAt: Date
  suspensionReason: String
  
  // Metadata
  lastLogin: Date
}
```

**Location:** `lib/models/User.js`

---

## Reference Models

### Category

**Purpose:** Product category hierarchy (top level)

**Key Fields:**
```javascript
{
  name: String (unique)
  description: String (optional)
}
```

**Location:** `lib/models/Category.js`

---

### SubCategory

**Purpose:** Product subcategory hierarchy (second level)

**Key Fields:**
```javascript
{
  name: String
  category: ObjectId → Category
  description: String (optional)
}
```

**Location:** `lib/models/SubCategory.js`

---

### Brand

**Purpose:** Product brands

**Key Fields:**
```javascript
{
  name: String (unique)
  description: String (optional)
}
```

**Location:** `lib/models/Brand.js`

---

### Supplier

**Purpose:** Product suppliers

**Key Fields:**
```javascript
{
  name: String
  contact: {
    phone: String
    email: String (optional)
    address: String (optional)
  }
}
```

**Location:** `lib/models/Supplier.js`

---

## Monitoring Models

### STIDailySnapshot

**Purpose:** Daily aggregated STI totals for drift detection

**Key Fields:**
```javascript
{
  snapshotDate: Date (unique)
  totalRevenueHT: Number
  totalRevenueTTC: Number
  totalTvaCollected: Number
  totalCostHT: Number
  totalProfit: Number
  transactionCount: Number
}
```

**Usage:**
- ✅ Historical comparison
- ✅ Drift detection
- ❌ NOT used for reporting (use STI directly)

**Location:** `lib/models/STIDailySnapshot.js`

---

### InventoryLog

**Purpose:** Inventory change history

**Key Fields:**
```javascript
{
  product: ObjectId → Product
  type: "supply" | "sale" | "adjustment"
  quantity: Number (positive for supply, negative for sale)
  previousStock: Number
  newStock: Number
  purchasePrice: Number (optional, for supply)
  manager: ObjectId → User
  reason: String
  saleId: ObjectId → Sale (optional)
  orderId: ObjectId → Order (optional)
}
```

**Location:** `lib/models/InventoryLog.js`

---

## Model Relationships

### Sales Flow

```
Sale (workflow)
  └─> SalesTransactionItem (financial truth)
      └─> Used by StatisticsService, FinanceService

Order (workflow)
  └─> N SalesTransactionItem records (one per item)
      └─> Used by StatisticsService, FinanceService
```

### Product Hierarchy

```
Category
  └─> SubCategory
      └─> Product
          └─> Brand (reference)
          └─> Supplier (reference)
```

### Invoice Flow

```
Sale/Order
  └─> Invoice (legal document)
      └─> Contains snapshots (immutable)
```

---

## Key Principles

### 1. Single Sales Truth

- ✅ STI is the ONLY source for statistics
- ✅ Sale/Order are workflow documents only
- ✅ All reports read from STI

### 2. Immutability

- ✅ STI financial data is immutable
- ✅ Product snapshots preserve historical accuracy
- ✅ Only status can change (for cancellations)

### 3. Dual-Write Pattern

- ✅ Sale/Order creation → Creates STI records
- ✅ All in same MongoDB transaction (atomic)

### 4. Workflow vs. Truth

- **Workflow Documents:** Sale, Order (for display)
- **Financial Truth:** STI (for statistics)

---

## Related Documentation

- [STI System](../05-features/sti-system.md) - Single Sales Truth architecture
- [Sales System](../05-features/sales-system.md) - Sales workflow
- [Orders System](../05-features/orders-system.md) - Orders workflow
- [Data Layer](../02-architecture/data-layer.md) - Data layer architecture

---

**Status:** ✅ Complete  
**Last Updated:** 2025-01-04

