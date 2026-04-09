# 💰 Sales System

> Complete sales management with invoices and orders

**Last Updated:** 2025-01-04  
**Status:** ✅ Implemented with STI Architecture

---

## Overview

The sales system supports two types of transactions:

1. **"Vente rapide" (Quick Sale)** - Single-product sales
2. **"Commandes" (Orders)** - Multi-product orders

Both transaction types create financial records in **SalesTransactionItem (STI)**, which is the **Single Source of Truth** for all statistics and financial calculations.

---

## Architecture: Single Sales Truth (STI)

### Core Principle

**SalesTransactionItem (STI) is the canonical source for:**
- ✅ All statistics calculations
- ✅ All financial reporting
- ✅ All revenue calculations
- ✅ All profit calculations
- ✅ All TVA calculations
- ✅ All cashier performance tracking

**Sale and Order models are:**
- ✅ Workflow documents only (for display and business process)
- ❌ NOT used for statistics or financial calculations
- ✅ Create STI records via dual-write pattern

### Dual-Write Pattern

When a sale or order is created:

1. **Sale Registration:**
   - Creates `Sale` document (workflow)
   - Creates 1 `SalesTransactionItem` record (financial truth)
   - Both in same MongoDB transaction (atomic)

2. **Order Creation:**
   - Creates `Order` document (workflow)
   - Creates N `SalesTransactionItem` records (one per item) (financial truth)
   - All in same MongoDB transaction (atomic)

---

## Key Features

### 1. "Vente rapide" (Quick Sale)

**Purpose:** Fast single-product sales for walk-in customers

**Process:**
1. Search/select product
2. Set quantity
3. Set unit price (defaults to product price)
4. Optional: Enable TVA
5. Optional: Add customer info (if TVA enabled)
6. Save sale

**Result:**
- `Sale` record created (workflow document)
- `SalesTransactionItem` created (financial truth)
- Stock updated (atomic)
- Invoice generated (if requested)

**UI Location:** `/cashier/sales`

---

### 2. "Commandes" (Orders)

**Purpose:** Multi-product orders for customers buying multiple items

**Process:**
1. Search and add multiple products
2. Set quantities and prices for each
3. Configure TVA (applies to entire order)
4. Add customer info (if TVA enabled)
5. Save order

**Result:**
- `Order` record created (workflow document)
- N `SalesTransactionItem` records created (one per item) (financial truth)
- Stock updated for all products (atomic)
- Invoice generated (if requested)

**UI Location:** `/cashier/orders`

---

### 3. Stock Updates

**Automatic:**
- Stock decreased on sale/order registration
- Transaction ensures atomicity
- Rollback if any step fails

**Validation:**
- Check sufficient stock before sale/order
- Prevent overselling
- Clear error messages

---

### 4. Invoice Generation

**Automatic:**
- Created when sale/order is registered (if requested)
- PDF generation available
- Contains:
  - Invoice number
  - Date & time
  - Customer info (if provided)
  - Items list (name, qty, price)
  - Total amount (HT, TTC, TVA)
  - Cashier info

---

### 5. Sale/Order Cancellation

**Process:**
1. Manager only
2. Provide cancellation reason
3. Update sale/order status to "cancelled"
4. Update corresponding STI records status to "cancelled"
5. Restore stock for all items
6. Mark invoice as cancelled

**Result:**
- Sale/Order status → cancelled
- STI records status → cancelled
- Stock restored (in transaction)
- History preserved
- Audit trail maintained

---

## Data Models

### Sale Model (Workflow Document)

```javascript
Sale {
  _id: ObjectId
  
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
  
  // Timestamps
  createdAt: Date
  updatedAt: Date
}
```

### Order Model (Workflow Document)

```javascript
Order {
  _id: ObjectId
  orderNumber: String (unique)
  
  // Items (embedded)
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
      productSnapshot: { ... } // Historical data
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
  
  // Cancellation
  cancelledBy: ObjectId → User
  cancelledAt: Date
  cancellationReason: String
  
  // Timestamps
  createdAt: Date
  updatedAt: Date
}
```

### SalesTransactionItem Model (Single Source of Truth)

```javascript
SalesTransactionItem {
  _id: ObjectId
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
  
  // Timestamps
  createdAt: Date
  updatedAt: Date
}
```

---

## Transaction Flow

### Sale Registration Flow

```javascript
async registerSale(data) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    // 1. Validate product and stock
    const product = await validateProduct(productId, session);
    if (product.stock < quantity) {
      throw new Error("Insufficient stock");
    }
    
    // 2. Create Sale (workflow document)
    const sale = await Sale.create([{
      product: productId,
      quantity,
      sellingPriceHT,
      tvaRate,
      tvaAmount,
      sellingPriceTTC,
      cashier: cashierId,
      productSnapshot: { ... },
      // ... other fields
    }], { session });
    
    // 3. Update stock
    await ProductService.adjustStock(productId, -quantity, session);
    
    // 4. Create SalesTransactionItem (financial truth) - DUAL-WRITE
    const sti = await SalesTransactionItem.create([{
      sourceType: "SALE",
      sourceId: sale[0]._id,
      sourceItemIndex: 0,
      transactionDate: new Date(),
      cashier: cashierId,
      productSnapshot: { ... },
      quantity,
      unitPriceHT: sellingPriceHT,
      tvaRate,
      tvaAmount,
      unitPriceTTC: sellingPriceTTC,
      lineTotalHT: quantity * sellingPriceHT,
      lineTotalTTC: quantity * sellingPriceTTC,
      lineTvaAmount: quantity * tvaAmount,
      costHT: quantity * product.purchasePrice,
      profit: (quantity * sellingPriceHT) - (quantity * product.purchasePrice),
      status: "active",
    }], { session });
    
    // 5. Link Sale to STI
    sale[0].transactionItemId = sti[0]._id;
    await sale[0].save({ session });
    
    // 6. Create invoice (if requested)
    if (saleDocumentType !== "NONE") {
      await InvoiceService.createInvoiceFromSale({ ... }, session);
    }
    
    // All succeeded
    await session.commitTransaction();
    
    return { sale: sale[0], sti: sti[0] };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
```

### Order Creation Flow

```javascript
async createOrder(data) {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    // 1. Validate all products and stock
    for (const item of data.items) {
      const product = await validateProduct(item.productId, session);
      if (product.stock < item.quantity) {
        throw new Error(`Insufficient stock for ${product.name}`);
      }
    }
    
    // 2. Create Order (workflow document)
    const order = await Order.create([{
      orderNumber: generateOrderNumber(),
      items: data.items.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        unitPriceHT: item.sellingPriceHT,
        tvaRate: item.tvaRate,
        // ... calculate totals
        productSnapshot: { ... },
      })),
      subtotalHT: calculateSubtotalHT(data.items),
      totalTvaAmount: calculateTotalTVA(data.items),
      totalAmountTTC: calculateTotalTTC(data.items),
      cashier: cashierId,
      // ... other fields
    }], { session });
    
    // 3. Update stock for all products
    for (const item of data.items) {
      await ProductService.adjustStock(item.productId, -item.quantity, session);
    }
    
    // 4. Create SalesTransactionItem records (one per item) - DUAL-WRITE
    const stiRecords = [];
    for (let i = 0; i < data.items.length; i++) {
      const item = data.items[i];
      const product = await Product.findById(item.productId).session(session);
      
      const sti = await SalesTransactionItem.create([{
        sourceType: "ORDER",
        sourceId: order[0]._id,
        sourceItemIndex: i,
        transactionDate: new Date(),
        cashier: cashierId,
        productSnapshot: { ... },
        quantity: item.quantity,
        unitPriceHT: item.sellingPriceHT,
        tvaRate: item.tvaRate,
        // ... calculate totals
        costHT: item.quantity * product.purchasePrice,
        profit: (item.quantity * item.sellingPriceHT) - (item.quantity * product.purchasePrice),
        status: "active",
      }], { session });
      
      stiRecords.push(sti[0]._id);
    }
    
    // 5. Link Order to STI records
    order[0].transactionItemIds = stiRecords;
    await order[0].save({ session });
    
    // 6. Create invoice (if requested)
    if (saleDocumentType !== "NONE") {
      await InvoiceService.createInvoiceFromOrder({ ... }, session);
    }
    
    // All succeeded
    await session.commitTransaction();
    
    return { order: order[0], stiRecords };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
}
```

---

## Business Rules

### 1. Stock Validation

```
Before sale/order:
- Check each product has sufficient stock
- If any item has insufficient stock → reject entire sale/order
- Clear error: "Stock insuffisant pour [Product]. Disponible: X"
```

### 2. Atomicity

```
All operations in one transaction:
- Create Sale/Order record
- Create SalesTransactionItem record(s)
- Update stock for all items
- Create invoice (if requested)

If any step fails → rollback everything
```

### 3. Pricing

```
Default: Use product's current sale price
Allow override: Manager can change unit price (with priceOverride flag)
Minimum: Unit price > 0
Price range: Validated unless manager override
```

### 4. TVA Handling

```
"Vente rapide":
- TVA toggle applies to entire sale
- If TVA enabled → customer info required
- Document type determined automatically

"Commandes":
- TVA toggle applies to entire order
- If TVA enabled → customer info required
- Document type determined automatically
```

### 5. Cancellation

```
Who: Manager only
When: Anytime after sale/order
Effect:
- Sale/Order status → cancelled
- STI record(s) status → cancelled
- Stock restored
- Invoice marked cancelled
- Reason recorded
- History preserved
```

---

## Statistics & Financial Reporting

### Single Source of Truth

**All statistics and financial calculations read from SalesTransactionItem (STI):**

- ✅ Revenue calculations (HT, TTC)
- ✅ Profit calculations
- ✅ TVA collected
- ✅ Sales counts
- ✅ Cashier performance
- ✅ Product performance
- ✅ Category performance
- ✅ Time series data

**Sale and Order models are NOT used for statistics** - they are workflow documents only.

### Feature Flag

The system uses a feature flag to control the read source:

- `USE_SALES_TRANSACTION_ITEM_FOR_STATS=true` → Use STI (recommended)
- `USE_SALES_TRANSACTION_ITEM_FOR_STATS=false` → Use Sale (legacy, deprecated)

**In production, this flag MUST be set to `true`.**

---

## API Endpoints

### Sales (Vente rapide)

```
GET    /api/sales                  # List sales (workflow documents)
POST   /api/sales                  # Create sale
GET    /api/sales/:id              # Get single sale
POST   /api/sales/:id/cancel       # Cancel sale (Manager)
GET    /api/sales/my-sales         # Cashier's sales
GET    /api/sales/my-sales/statistics  # Cashier statistics (STI-based)
```

### Orders (Commandes)

```
GET    /api/orders                 # List orders (workflow documents)
POST   /api/orders                 # Create order
GET    /api/orders/:id            # Get single order
POST   /api/orders/:id/cancel     # Cancel order (Manager)
GET    /api/orders/my-orders      # Cashier's orders
```

### Transactions (STI-based)

```
GET    /api/transactions/my-transactions  # Cashier's unified transactions (STI)
```

### Statistics (STI-based)

```
GET    /api/statistics/dashboard   # Dashboard statistics (STI-based)
```

### Finance (STI-based)

```
GET    /api/finance/overview      # Financial overview (STI-based)
GET    /api/finance/charts        # Financial charts (STI-based)
GET    /api/finance/tva-monitoring # TVA monitoring (STI-based)
```

See [API Reference](../04-api/api-reference.md) for details.

---

## Authorization

**Cashier:**
- Create sales and orders
- View own sales and orders
- View own statistics

**Manager:**
- Create sales and orders
- View all sales and orders
- Cancel sales and orders
- View all statistics
- Full access

---

## Related Features

- [Orders System](orders-system.md) - Multi-product orders details
- [STI System](sti-system.md) - Single Sales Truth architecture
- [Invoice System](invoice-system.md) - Invoice details
- [Product Management](product-management.md) - Manage products

---

**Status:** ✅ Implemented  
**Priority:** Core Feature  
**Last Updated:** 2025-01-04
