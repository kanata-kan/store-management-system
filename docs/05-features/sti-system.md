# 📊 STI System (Single Sales Truth)

> SalesTransactionItem - The canonical source for all financial and statistical data

**Last Updated:** 2025-01-04  
**Status:** ✅ Implemented - Production Ready

---

## Overview

**SalesTransactionItem (STI)** is the **Single Source of Truth** for all financial calculations, statistics, and reporting in the system. It normalizes individual product sales from both "Vente rapide" (Sale) and "Commandes" (Order) into a unified, immutable financial record.

**Core Principle:**
- ✅ STI is the ONLY source for statistics and financial calculations
- ✅ Sale and Order are workflow documents only
- ✅ All reports read from STI
- ✅ Complete and accurate data (includes both Sale and Order transactions)

---

## Architecture

### Single Sales Truth Pattern

```
┌─────────────────────────────────────────┐
│         Entry Points                    │
├─────────────────────────────────────────┤
│  "Vente rapide" (Sale)                  │
│  └─> Creates 1 STI record               │
│                                         │
│  "Commandes" (Order)                   │
│  └─> Creates N STI records (one/item)  │
└─────────────┬───────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│   SalesTransactionItem (STI)            │
│   ⭐ SINGLE SOURCE OF TRUTH             │
│                                         │
│   - Immutable financial data            │
│   - Pre-calculated totals               │
│   - Complete audit trail                │
└─────────────┬───────────────────────────┘
              │
              ▼
┌─────────────────────────────────────────┐
│         Statistics & Finance            │
├─────────────────────────────────────────┤
│  StatisticsService                      │
│  FinanceService                         │
│  Cashier Statistics                     │
│  Dashboard KPIs                         │
│  Revenue Reports                        │
│  Profit Calculations                    │
│  TVA Monitoring                         │
└─────────────────────────────────────────┘
```

---

## Key Concepts

### 1. Immutability

**Financial data in STI is immutable:**
- ✅ Prices cannot be modified
- ✅ Quantities cannot be modified
- ✅ Totals cannot be modified
- ✅ Transaction date cannot be modified
- ✅ Product snapshot cannot be modified

**Only mutable fields:**
- Status (active → cancelled/returned)
- Cancellation metadata (cancelledBy, cancelledAt, reason)
- Invoice link (invoiceId)

**Why immutability matters:**
- Historical accuracy preserved
- Audit trail complete
- Tax compliance maintained
- Financial reports reproducible

---

### 2. Dual-Write Pattern

**When a sale or order is created:**

1. **Sale Registration:**
   ```
   Sale created → 1 STI record created
   (Both in same MongoDB transaction)
   ```

2. **Order Creation:**
   ```
   Order created → N STI records created (one per item)
   (All in same MongoDB transaction)
   ```

**Benefits:**
- ✅ Atomic operations (all or nothing)
- ✅ Data consistency guaranteed
- ✅ No missing records
- ✅ No duplicate records

---

### 3. Pre-Calculated Fields

**STI stores pre-calculated financial fields:**

```javascript
{
  // Line-level totals (pre-calculated)
  lineTotalHT: quantity * unitPriceHT,
  lineTotalTTC: quantity * unitPriceTTC,
  lineTvaAmount: quantity * tvaAmount,
  
  // Cost and profit (pre-calculated)
  costHT: quantity * purchasePrice,
  profit: lineTotalHT - costHT,
}
```

**Benefits:**
- ✅ Fast aggregation queries
- ✅ No calculation errors
- ✅ Consistent results
- ✅ Efficient reporting

---

### 4. Product Snapshots

**STI stores immutable product snapshots:**

```javascript
productSnapshot: {
  // Identity fields (for aggregations)
  productId: ObjectId,
  categoryId: ObjectId,
  subCategoryId: ObjectId,
  
  // Display fields (for display only)
  name: String,
  brand: String,
  category: String,
  subCategory: String,
  
  // Business fields (for historical accuracy)
  purchasePrice: Number,
  priceRange: { min, max },
  warranty: { enabled, durationMonths },
}
```

**Why snapshots:**
- Product data may change over time
- Snapshots preserve exact state at transaction time
- Historical accuracy maintained
- Aggregations use stable identity fields

---

## Data Model

### SalesTransactionItem Schema

```javascript
SalesTransactionItem {
  _id: ObjectId
  transactionItemId: ObjectId (unique)
  transactionNumber: String
  
  // Source Reference (which entry point created this)
  sourceType: "SALE" | "ORDER"
  sourceId: ObjectId → Sale or Order
  sourceItemIndex: Number
  // For Sale: always 0
  // For Order: index of item in Order.items[] array
  
  // Business Event Data (immutable)
  transactionDate: Date
  cashier: ObjectId → User
  
  // Product Snapshot (immutable)
  productSnapshot: {
    // Identity fields
    productId: ObjectId
    categoryId: ObjectId
    subCategoryId: ObjectId
    
    // Display fields
    name: String
    brand: String
    category: String
    subCategory: String
    
    // Business fields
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
  
  // Timestamps
  createdAt: Date
  updatedAt: Date
}
```

---

## Usage in Services

### StatisticsService

**All statistics methods read from STI:**

```javascript
// Get sales today
static async getSalesToday() {
  const useSTI = shouldUseSTIForStats();
  
  if (useSTI) {
    return await this._getSalesTodayFromSTI();
  }
  
  // Legacy fallback (deprecated)
  return await this._getSalesTodayFromSale();
}

static async _getSalesTodayFromSTI() {
  const today = startOfDay(new Date());
  const tomorrow = startOfDay(addDays(today, 1));
  
  const items = await SalesTransactionItem.find({
    status: "active",
    transactionDate: {
      $gte: today,
      $lt: tomorrow,
    },
  }).lean();
  
  // Aggregate using pre-calculated fields
  const revenueHT = items.reduce((sum, item) => sum + (item.lineTotalHT || 0), 0);
  const revenueTTC = items.reduce((sum, item) => sum + (item.lineTotalTTC || 0), 0);
  const tvaCollected = items.reduce((sum, item) => sum + (item.lineTvaAmount || 0), 0);
  const costHT = items.reduce((sum, item) => sum + (item.costHT || 0), 0);
  const profit = items.reduce((sum, item) => sum + (item.profit || 0), 0);
  
  return {
    revenueHT,
    revenueTTC,
    tvaCollected,
    costHT,
    profit,
    count: items.length,
  };
}
```

---

### FinanceService

**All financial methods read from STI:**

```javascript
// Get financial overview
static async getFinancialOverview(options = {}) {
  const useSTI = shouldUseSTIForStats();
  
  if (useSTI) {
    return await this._getFinancialOverviewFromSTI(options);
  }
  
  // Legacy fallback (deprecated)
  return await this._getFinancialOverviewFromSale(options);
}

static async _getFinancialOverviewFromSTI(options = {}) {
  const { startDate, endDate } = options;
  
  // MongoDB aggregation pipeline
  const pipeline = [
    {
      $match: {
        status: "active",
        transactionDate: {
          $gte: startDate,
          $lte: endDate,
        },
      },
    },
    {
      $group: {
        _id: null,
        revenueHT: { $sum: "$lineTotalHT" },
        revenueTTC: { $sum: "$lineTotalTTC" },
        tvaCollected: { $sum: "$lineTvaAmount" },
        costHT: { $sum: "$costHT" },
        profit: { $sum: "$profit" },
      },
    },
  ];
  
  const result = await SalesTransactionItem.aggregate(pipeline);
  return result[0] || { revenueHT: 0, revenueTTC: 0, tvaCollected: 0, costHT: 0, profit: 0 };
}
```

---

## Feature Flag

### Control Read Source

The system uses a feature flag to control which data source is used:

**Environment Variable:** `USE_SALES_TRANSACTION_ITEM_FOR_STATS`

**Values:**
- `"true"` or `"1"` → Use STI (recommended for production)
- `"false"` or `"0"` or unset → Use Sale (legacy, deprecated)
- `"verify"` → Use STI + run parallel verification

**Production Requirement:**
- ✅ MUST be set to `"true"` in production
- ✅ Legacy Sale-based statistics are incomplete (missing Order transactions)
- ✅ STI provides complete and accurate statistics (includes Sale + Order)

---

## Migration Strategy

### Phase 1: Dual-Write (Completed)

**Objective:** Introduce STI without breaking existing functionality

**Implementation:**
- ✅ Sale registration creates STI record
- ✅ Order creation creates N STI records
- ✅ All existing behavior unchanged
- ✅ No statistics read from STI yet

---

### Phase 2: Historical Backfill (Completed)

**Objective:** Populate STI with all historical Sale and Order data

**Implementation:**
- ✅ Migration script created
- ✅ All historical Sale records → 1 STI each
- ✅ All historical Order records → N STI each
- ✅ Idempotent (safe to re-run)

---

### Phase 3: Read Switch (Completed)

**Objective:** Switch statistics reads from Sale/Order to STI

**Implementation:**
- ✅ Feature flag introduced
- ✅ All StatisticsService methods use STI
- ✅ All FinanceService methods use STI
- ✅ Legacy methods kept as fallback
- ✅ Parallel verification support

---

### Phase 4: Validation & Monitoring (Completed)

**Objective:** Protect STI integrity and detect inconsistencies

**Implementation:**
- ✅ ReconciliationService extended
- ✅ Health report engine
- ✅ Daily snapshots
- ✅ Read-only validation

---

### Phase 5: Governance & Lock (Completed)

**Objective:** Finalize system for production readiness

**Implementation:**
- ✅ Explicit governance comments
- ✅ @deprecated tags on legacy methods
- ✅ @workflow-only tags on display methods
- ✅ Documentation updated
- ✅ Operator runbook created

---

## Business Rules

### 1. Immutability

```
Financial fields CANNOT be modified:
- Prices, quantities, totals
- Transaction date
- Product snapshot

Only status can change:
- active → cancelled/returned
```

### 2. Cancellation

```
If correction needed:
1. Create cancellation record (status → cancelled)
2. Create new sale/order
3. Both records preserved
4. Audit trail intact
```

### 3. Statistics

```
All statistics MUST read from STI:
- Revenue calculations
- Profit calculations
- TVA collected
- Sales counts
- Cashier performance
- Product performance
```

### 4. Feature Flag

```
Production requirement:
- USE_SALES_TRANSACTION_ITEM_FOR_STATS=true
- Legacy statistics are incomplete
- STI provides complete data
```

---

## API Endpoints

### Transactions (STI-based)

```
GET    /api/transactions/my-transactions  # Cashier's unified transactions (STI)
```

### Statistics (STI-based)

```
GET    /api/statistics/dashboard          # Dashboard statistics (STI)
GET    /api/sales/my-sales/statistics     # Cashier statistics (STI)
```

### Finance (STI-based)

```
GET    /api/finance/overview              # Financial overview (STI)
GET    /api/finance/charts                # Financial charts (STI)
GET    /api/finance/tva-monitoring        # TVA monitoring (STI)
```

---

## Validation & Monitoring

### Health Checks

**ReconciliationService validates:**
- ✅ STI ↔ Sale consistency
- ✅ STI ↔ Order consistency
- ✅ STI ↔ Invoice consistency
- ✅ Financial drift detection
- ✅ Referential integrity

**Health Status:**
- 🟢 HEALTHY - All checks pass
- 🟡 WARNING - Minor issues detected
- 🔴 CRITICAL - Serious issues detected

**API Endpoint:**
```
GET    /api/system/health                 # System health report
```

---

## Best Practices

### 1. Always Use STI for Statistics

```javascript
// ✅ CORRECT: Read from STI
const stats = await StatisticsService.getSalesToday();

// ❌ WRONG: Read from Sale
const sales = await Sale.find({ ... });
const revenue = sales.reduce(...);
```

### 2. Never Modify STI Financial Data

```javascript
// ✅ CORRECT: Create cancellation
sti.status = "cancelled";
sti.cancelledBy = managerId;
sti.cancelledAt = new Date();
await sti.save();

// ❌ WRONG: Modify financial data
sti.lineTotalHT = newAmount; // NEVER DO THIS
```

### 3. Use Pre-Calculated Fields

```javascript
// ✅ CORRECT: Use pre-calculated fields
const revenue = items.reduce((sum, item) => sum + item.lineTotalHT, 0);

// ❌ WRONG: Recalculate
const revenue = items.reduce((sum, item) => sum + (item.quantity * item.unitPriceHT), 0);
```

---

## Related Features

- [Sales System](sales-system.md) - Single-product sales
- [Orders System](orders-system.md) - Multi-product orders
- [Database Models](../06-database/models-reference.md) - STI schema details

---

**Status:** ✅ Production Ready  
**Priority:** Core Architecture  
**Last Updated:** 2025-01-04

