# Database Architecture

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Purpose

This document defines the complete database architecture: models, schemas, relationships, and design principles. It explains **why** decisions were made, not just **how** things work.

---

## Core Design Philosophy

### 1. Single Sales Truth (STI Pattern)

**Problem:** Two separate sales entry points (`Sale` and `Order`) led to:
- Fragmented statistics
- Inconsistent financial reporting
- Risk of double-counting or missing revenue

**Solution:** `SalesTransactionItem` (STI) as the canonical source.

**Why this works:**
- Normalizes all sales into atomic product-level transactions
- Immutable financial data (only status can change)
- Single aggregation point for all statistics
- Preserves audit trail and traceability

### 2. Workflow vs. Financial Truth Separation

**Workflow Documents:**
- `Sale` - Single-product sale workflow
- `Order` - Multi-product order workflow
- `Invoice` - Legal/accounting document

**Financial Truth:**
- `SalesTransactionItem` - Atomic, immutable transaction records

**Why separate?**
- Workflow documents can be cancelled/returned (status changes)
- Financial truth must be immutable for audit compliance
- Statistics need consistent aggregation regardless of workflow type

### 3. Dual-Write Pattern

**How it works:**
1. Create `Sale` or `Order` (workflow document)
2. Within same MongoDB transaction, create `SalesTransactionItem` records
3. Link workflow document to STI via `transactionItemId` or `transactionItemIds[]`

**Why atomic?**
- Ensures data consistency
- Either both succeed or both fail
- No orphaned records

---

## Model Catalog

### Workflow Documents

#### Sale Model

**Purpose:** Single-product sales workflow document.

**Key Fields:**
```javascript
{
  product: ObjectId,           // Product reference
  quantity: Number,            // Quantity sold
  sellingPriceHT: Number,     // Unit price (HT)
  totalAmountHT: Number,      // Total (HT)
  cashier: ObjectId,          // Cashier who made the sale
  status: String,             // "active" | "cancelled" | "returned"
  transactionItemId: ObjectId, // Link to STI (financial truth)
  invoice: ObjectId            // Optional invoice reference
}
```

**Role:** Workflow document only. **NOT used for statistics.**

**Relationships:**
- `product` → `Product`
- `cashier` → `User`
- `transactionItemId` → `SalesTransactionItem` (1:1)
- `invoice` → `Invoice` (optional)

---

#### Order Model

**Purpose:** Multi-product orders workflow document.

**Key Fields:**
```javascript
{
  items: [{
    product: ObjectId,
    quantity: Number,
    unitPriceHT: Number,
    totalHT: Number
  }],
  totalHT: Number,
  totalTTC: Number,
  tvaAmount: Number,
  cashier: ObjectId,
  customer: {
    name: String,
    email: String,
    phone: String
  },
  status: String,              // "pending" | "completed" | "cancelled" | "returned"
  transactionItemIds: [ObjectId], // Links to STI records (1:N)
  invoice: ObjectId
}
```

**Role:** Workflow document only. **NOT used for statistics.**

**Relationships:**
- `items[].product` → `Product`
- `cashier` → `User`
- `transactionItemIds[]` → `SalesTransactionItem[]` (1:N)
- `invoice` → `Invoice`

---

#### Invoice Model

**Purpose:** Legal/accounting document for tax compliance.

**Key Fields:**
```javascript
{
  invoiceNumber: String,       // Unique invoice number
  order: ObjectId,             // Optional order reference
  sale: ObjectId,              // Optional sale reference
  totalHT: Number,
  totalTTC: Number,
  tvaAmount: Number,
  cashier: ObjectId,
  customer: {
    name: String,
    email: String,
    phone: String
  },
  status: String,              // "draft" | "issued" | "cancelled"
  issuedAt: Date
}
```

**Role:** Legal document. **NOT used for financial calculations.**

**Why separate?**
- Invoices can be cancelled/voided independently
- Legal requirements for invoice numbering
- Tax compliance documentation

---

### Financial Truth

#### SalesTransactionItem (STI)

**Purpose:** Single Source of Truth for all sales statistics and financial calculations.

**Key Fields:**
```javascript
{
  sourceType: String,          // "SALE" | "ORDER"
  sourceId: ObjectId,          // Sale._id or Order._id
  sourceItemIndex: Number,     // For Order items (0, 1, 2...)
  
  productId: ObjectId,
  productSnapshot: {
    name: String,
    sku: String,
    category: String
  },
  
  quantity: Number,
  unitPriceHT: Number,
  lineTotalHT: Number,         // Pre-calculated: quantity * unitPriceHT
  lineTotalTTC: Number,         // Pre-calculated: with TVA
  lineTvaAmount: Number,        // Pre-calculated: TVA amount
  
  cashier: ObjectId,
  transactionDate: Date,
  status: String,               // "active" | "cancelled" | "returned"
  
  // Immutable audit fields
  createdAt: Date,
  createdBy: ObjectId
}
```

**Why immutable?**
- Financial data must be auditable
- Statistics must be consistent over time
- Cancellations/returns change status, not amounts

**Pre-calculated Fields:**
- `lineTotalHT`, `lineTotalTTC`, `lineTvaAmount`
- Calculated at creation time, never modified
- Enables fast aggregation without runtime calculations

**Relationships:**
- `sourceId` → `Sale` or `Order` (polymorphic)
- `productId` → `Product`
- `cashier` → `User`

---

### Reference Data Models

#### Product Model

**Purpose:** Product catalog.

**Key Fields:**
```javascript
{
  name: String,
  sku: String,
  category: ObjectId,
  subCategory: ObjectId,
  brand: ObjectId,
  supplier: ObjectId,
  stock: Number,
  priceHT: Number,
  tvaRate: Number,             // TVA percentage (0-100)
  status: String                // "active" | "discontinued"
}
```

**Relationships:**
- `category` → `Category`
- `subCategory` → `SubCategory`
- `brand` → `Brand`
- `supplier` → `Supplier`

---

#### User Model

**Purpose:** System users (Managers and Cashiers).

**Key Fields:**
```javascript
{
  name: String,
  email: String,
  password: String,             // Hashed with bcrypt
  role: String,                 // "manager" | "cashier"
  status: String                // "active" | "inactive"
}
```

**Security:**
- Passwords hashed with bcrypt (10 rounds)
- Login attempts tracked in `LoginAttempt` model

---

### Monitoring & Audit Models

#### STIDailySnapshot

**Purpose:** Daily aggregated STI totals for drift detection and historical comparison.

**Key Fields:**
```javascript
{
  snapshotDate: Date,           // Date of snapshot (YYYY-MM-DD)
  totalTransactions: Number,
  totalRevenueHT: Number,
  totalRevenueTTC: Number,
  totalTvaAmount: Number,
  createdAt: Date
}
```

**Why this exists:**
- Enables comparison of daily totals over time
- Detects data drift or inconsistencies
- Historical reference point for reconciliation

**Usage:** Monitoring only. **NOT used for reporting.**

---

#### InventoryLog

**Purpose:** Audit trail for stock changes.

**Key Fields:**
```javascript
{
  product: ObjectId,
  changeType: String,            // "sale" | "purchase" | "adjustment" | "return"
  quantityChange: Number,         // Positive or negative
  previousStock: Number,
  newStock: Number,
  performedBy: ObjectId,
  createdAt: Date
}
```

---

## Relationships Diagram

```
User (Cashier/Manager)
  ├── Sale (workflow)
  │     └── SalesTransactionItem (financial truth)
  │
  ├── Order (workflow)
  │     └── N × SalesTransactionItem (one per item)
  │
  └── Invoice (legal document)

Product
  ├── Sale.items
  ├── Order.items
  └── SalesTransactionItem.productSnapshot (immutable)

Category → Product
SubCategory → Product
Brand → Product
Supplier → Product
```

---

## Index Strategy

### Critical Indexes

**SalesTransactionItem:**
- `{ transactionDate: 1, status: 1 }` - Statistics queries
- `{ cashier: 1, transactionDate: 1 }` - Cashier performance
- `{ sourceType: 1, sourceId: 1, sourceItemIndex: 1 }` - Unique constraint (idempotency)

**Sale:**
- `{ cashier: 1, createdAt: -1 }` - Cashier sales list
- `{ status: 1, createdAt: -1 }` - Active sales

**Order:**
- `{ cashier: 1, createdAt: -1 }` - Cashier orders list
- `{ status: 1, createdAt: -1 }` - Active orders
- `{ invoice: 1 }` - Invoice lookup

**Product:**
- `{ sku: 1 }` - Unique SKU lookup
- `{ category: 1, status: 1 }` - Category filtering

---

## Transaction Patterns

### Atomic Operations

**Sale Creation:**
```javascript
const session = await mongoose.startSession();
session.startTransaction();
try {
  const sale = await Sale.create([saleData], { session });
  const sti = await SalesTransactionItem.create([stiData], { session });
  sale.transactionItemId = sti._id;
  await sale.save({ session });
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
}
```

**Order Creation:**
```javascript
const session = await mongoose.startSession();
session.startTransaction();
try {
  const order = await Order.create([orderData], { session });
  const stiRecords = order.items.map(item => createSTIFromItem(item, order));
  const stis = await SalesTransactionItem.create(stiRecords, { session });
  order.transactionItemIds = stis.map(sti => sti._id);
  await order.save({ session });
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
}
```

**Why transactions?**
- Ensures data consistency
- Prevents partial writes
- Rollback on any failure

---

## Data Integrity Rules

### 1. STI Immutability

- Financial fields (`lineTotalHT`, `lineTotalTTC`, `lineTvaAmount`) are **never modified**
- Only `status` can change (for cancellations/returns)
- `createdAt` and `createdBy` are immutable

### 2. Referential Integrity

- `Sale.transactionItemId` must reference existing `SalesTransactionItem`
- `Order.transactionItemIds[]` must reference existing `SalesTransactionItem` records
- Product references must exist (or use snapshots for historical accuracy)

### 3. Idempotency

- STI creation uses `{ sourceType, sourceId, sourceItemIndex }` as unique constraint
- Prevents duplicate STI records from same source
- Enables safe re-runs of migration scripts

---

## Migration History

### Phase 1: Dual-Write Introduction
- Added `SalesTransactionItem` model
- Modified `SaleService.registerSale()` to create STI
- Modified `OrderService.createOrder()` to create STI records

### Phase 2: Historical Backfill
- Migrated all existing `Sale` records to STI
- Migrated all existing `Order` records to STI
- Preserved historical accuracy

### Phase 3: Read Switch
- Switched `StatisticsService` to read from STI
- Switched `FinanceService` to read from STI
- Feature flag: `USE_SALES_TRANSACTION_ITEM_FOR_STATS`

### Phase 4: Validation & Monitoring
- Added `ReconciliationService` for consistency checks
- Added `STIDailySnapshot` for drift detection
- Health check API: `/api/system/health`

### Phase 5: Governance & Lock
- Added explicit comments in all services
- Marked legacy methods as `@deprecated`
- Created operator runbooks

---

## Performance Considerations

### Aggregation Pipelines

**Why use MongoDB aggregation instead of JavaScript loops?**
- Leverages MongoDB's native performance
- Reduces data transfer to application
- Enables index usage
- Scales better with large datasets

**Example:**
```javascript
// ✅ Good: MongoDB aggregation
const result = await SalesTransactionItem.aggregate([
  { $match: { status: "active", transactionDate: { $gte: startDate } } },
  { $group: { _id: null, total: { $sum: "$lineTotalTTC" } } }
]);

// ❌ Bad: JavaScript-side aggregation
const items = await SalesTransactionItem.find({ status: "active" });
const total = items.reduce((sum, item) => sum + item.lineTotalTTC, 0);
```

### Pre-calculated Fields

**Why pre-calculate `lineTotalHT`, `lineTotalTTC`, `lineTvaAmount`?**
- Eliminates runtime calculations in aggregation pipelines
- Enables `$sum` operations directly on fields
- Consistent calculations across all queries
- Better performance for large datasets

---

## Related Documentation

- [00_OVERVIEW.md](./00_OVERVIEW.md) - High-level overview
- [02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md) - Database separation
- [STI System](../05-features/sti-system.md) - Detailed STI architecture
- [Models Reference](../06-database/models-reference.md) - Complete schema reference

---

**This architecture is production-locked. Changes require architectural review.**

