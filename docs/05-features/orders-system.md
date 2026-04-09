# 📦 Orders System

> Multi-product order management with TVA support

**Last Updated:** 2025-01-04  
**Status:** ✅ Implemented with STI Architecture

---

## Overview

The Orders system allows cashiers to create multi-product transactions (orders) for customers buying multiple items at once. Each order can contain multiple products with different quantities and prices.

**Key Features:**
- Multi-product orders
- TVA support (applies to entire order)
- Customer information (optional, required if TVA enabled)
- Automatic invoice generation
- Stock management (atomic updates)
- Dual-write to SalesTransactionItem (STI)

---

## Architecture

### Order as Workflow Document

**Order model is a workflow document:**
- ✅ Used for display and business process
- ✅ Contains order-level information (customer, totals, document type)
- ✅ Links to multiple SalesTransactionItem records
- ❌ NOT used for statistics or financial calculations

**Financial truth:**
- ✅ Each order item creates one SalesTransactionItem record
- ✅ All statistics and financial calculations read from STI
- ✅ Complete and accurate reporting

---

## Key Features

### 1. Order Creation

**Process:**
1. Search and add products to cart
2. Set quantity for each product
3. Set unit price (defaults to product price, can be overridden)
4. Configure TVA (applies to entire order)
5. Add customer info (if TVA enabled)
6. Review summary
7. Confirm order

**Result:**
- `Order` record created (workflow document)
- N `SalesTransactionItem` records created (one per item) (financial truth)
- Stock updated for all products (atomic)
- Invoice generated (if requested)

**UI Location:** `/cashier/orders`

---

### 2. Multi-Product Support

**Features:**
- Add unlimited products to one order
- Different quantities per product
- Custom unit prices per product (manager override)
- Automatic totals calculation

**Example:**
```json
{
  "items": [
    {
      "productId": "product1",
      "quantity": 2,
      "sellingPriceHT": 1500,
      "tvaRate": 0.20
    },
    {
      "productId": "product2",
      "quantity": 1,
      "sellingPriceHT": 2500,
      "tvaRate": 0.20
    }
  ],
  "subtotalHT": 5500,
  "totalTvaAmount": 1100,
  "totalAmountTTC": 6600
}
```

---

### 3. TVA Handling

**Order-Level TVA:**
- TVA toggle applies to entire order
- If TVA enabled → customer info required
- All items use same TVA rate
- Document type determined automatically (INVOICE if TVA, RECEIPT if no TVA)

**Calculation:**
- Each item calculates: `lineTvaAmount = quantity * unitPriceHT * tvaRate`
- Order total: `totalTvaAmount = sum of all lineTvaAmount`
- Order total TTC: `totalAmountTTC = subtotalHT + totalTvaAmount`

---

### 4. Customer Information

**Optional Fields:**
- Customer name
- Customer phone

**Required When:**
- TVA is enabled (for invoice generation)

**Storage:**
- Stored in Order document
- Included in invoice (if generated)

---

### 5. Stock Management

**Atomic Updates:**
- All stock updates happen in one transaction
- If any product has insufficient stock → entire order rejected
- Stock restored on cancellation

**Validation:**
- Check stock before order creation
- Prevent overselling
- Clear error messages

---

### 6. Invoice Generation

**Automatic:**
- Created when order is confirmed (if `saleDocumentType !== "NONE"`)
- PDF generation available
- Contains all order items with details

**Document Types:**
- `NONE` - No document
- `RECEIPT` - Bon de vente (no TVA)
- `INVOICE` - Facture (with TVA)

---

## Data Model

### Order Schema

```javascript
Order {
  _id: ObjectId
  orderNumber: String (unique, auto-generated)
  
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
  
  // Financial Totals (calculated from items)
  subtotalHT: Number
  totalTvaAmount: Number
  totalAmountTTC: Number
  
  // Document Type
  saleDocumentType: "NONE" | "RECEIPT" | "INVOICE"
  
  // Customer (optional, required if TVA enabled)
  customer: {
    name: String
    phone: String
  }
  
  // Staff
  cashier: ObjectId → User
  
  // Status
  status: "active" | "cancelled" | "returned"
  
  // STI Links (one per item)
  transactionItemIds: [ObjectId] → SalesTransactionItem[]
  
  // Invoice Link
  invoice: ObjectId → Invoice
  
  // Cancellation
  cancelledBy: ObjectId → User
  cancelledAt: Date
  cancellationReason: String
  
  // Timestamps
  createdAt: Date
  updatedAt: Date
}
```

---

## Transaction Flow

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
    
    // 2. Validate cashier
    const cashier = await validateUser(data.cashierId, session);
    
    // 3. Build order items with snapshots
    const orderItems = [];
    for (const item of data.items) {
      const product = await Product.findById(item.productId)
        .populate(productPopulateConfig)
        .session(session)
        .lean();
      
      // Calculate TVA amounts
      const tvaRate = data.withTva ? DEFAULT_TVA_RATE : 0;
      const tvaAmount = item.sellingPriceHT * tvaRate;
      const unitPriceTTC = item.sellingPriceHT * (1 + tvaRate);
      
      orderItems.push({
        productId: item.productId,
        quantity: item.quantity,
        unitPriceHT: item.sellingPriceHT,
        tvaRate,
        tvaAmount,
        unitPriceTTC,
        lineTotalHT: item.quantity * item.sellingPriceHT,
        lineTotalTTC: item.quantity * unitPriceTTC,
        lineTvaAmount: item.quantity * tvaAmount,
        priceOverride: item.priceOverride || false,
        productSnapshot: {
          productId: product._id,
          categoryId: product.subCategory?.category?._id,
          subCategoryId: product.subCategory?._id,
          name: product.name,
          brand: product.brand?.name || "",
          category: product.subCategory?.category?.name || "",
          subCategory: product.subCategory?.name || "",
          purchasePrice: product.purchasePrice,
          priceRange: product.priceRange,
          warranty: product.warranty,
        },
      });
    }
    
    // 4. Calculate order totals
    const subtotalHT = orderItems.reduce((sum, item) => sum + item.lineTotalHT, 0);
    const totalTvaAmount = orderItems.reduce((sum, item) => sum + item.lineTvaAmount, 0);
    const totalAmountTTC = orderItems.reduce((sum, item) => sum + item.lineTotalTTC, 0);
    
    // 5. Determine document type
    const saleDocumentType = data.withTva ? "INVOICE" : (data.customer ? "RECEIPT" : "NONE");
    
    // 6. Create Order (workflow document)
    const order = await Order.create([{
      orderNumber: generateOrderNumber(),
      items: orderItems,
      subtotalHT,
      totalTvaAmount,
      totalAmountTTC,
      saleDocumentType,
      customer: data.customer || null,
      cashier: data.cashierId,
      status: "active",
    }], { session });
    
    // 7. Update stock for all products
    for (const item of data.items) {
      await ProductService.adjustStock(item.productId, -item.quantity, session);
    }
    
    // 8. Create SalesTransactionItem records (one per item) - DUAL-WRITE
    const stiRecords = [];
    for (let i = 0; i < orderItems.length; i++) {
      const orderItem = orderItems[i];
      const product = await Product.findById(orderItem.productId).session(session).lean();
      
      const sti = await SalesTransactionItem.create([{
        sourceType: "ORDER",
        sourceId: order[0]._id,
        sourceItemIndex: i,
        transactionNumber: generateTransactionNumber(),
        transactionDate: new Date(),
        cashier: data.cashierId,
        productSnapshot: orderItem.productSnapshot,
        quantity: orderItem.quantity,
        unitPriceHT: orderItem.unitPriceHT,
        tvaRate: orderItem.tvaRate,
        tvaAmount: orderItem.tvaAmount,
        unitPriceTTC: orderItem.unitPriceTTC,
        lineTotalHT: orderItem.lineTotalHT,
        lineTotalTTC: orderItem.lineTotalTTC,
        lineTvaAmount: orderItem.lineTvaAmount,
        costHT: orderItem.quantity * product.purchasePrice,
        profit: orderItem.lineTotalHT - (orderItem.quantity * product.purchasePrice),
        status: "active",
      }], { session });
      
      stiRecords.push(sti[0]._id);
    }
    
    // 9. Link Order to STI records
    order[0].transactionItemIds = stiRecords;
    await order[0].save({ session });
    
    // 10. Create invoice (if requested)
    let invoice = null;
    if (saleDocumentType !== "NONE") {
      invoice = await InvoiceService.createInvoiceFromOrder({
        orderId: order[0]._id,
        documentType: saleDocumentType,
        customer: data.customer,
        cashierId: data.cashierId,
      }, session);
    }
    
    // All succeeded
    await session.commitTransaction();
    
    return {
      order: order[0],
      invoice,
      stiRecords,
    };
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
Before order creation:
- Check each product has sufficient stock
- If any item has insufficient stock → reject entire order
- Clear error: "Stock insuffisant pour [Product]. Disponible: X"
```

### 2. Atomicity

```
All operations in one transaction:
- Create Order record
- Create N SalesTransactionItem records (one per item)
- Update stock for all products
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
Order-level TVA:
- TVA toggle applies to entire order
- If TVA enabled → customer info required
- All items use same TVA rate
- Document type: INVOICE (if TVA), RECEIPT (if no TVA but customer), NONE (if no customer)
```

### 5. Cancellation

```
Who: Manager only
When: Anytime after order
Effect:
- Order status → cancelled
- All STI records status → cancelled
- Stock restored for all items
- Invoice marked cancelled
- Reason recorded
- History preserved
```

---

## User Interface

### Order Creation Interface

**Layout:**
```
┌─────────────────────────────────────┐
│  Search Products                    │
│  [Search bar]                       │
│  [Results list with Add button]     │
├─────────────────────────────────────┤
│  Cart (Items Added)                 │
│  - Product name                     │
│  - Quantity [input]                 │
│  - Unit price [input]               │
│  - Line total                       │
│  - [Remove] button                  │
├─────────────────────────────────────┤
│  Summary & Options                  │
│  - Subtotal HT                      │
│  - TVA amount                       │
│  - Total TTC                        │
│  - [TVA Toggle]                    │
│  - Customer Info (if TVA)          │
│    - Name [input]                  │
│    - Phone [input]                 │
├─────────────────────────────────────┤
│  [Confirm Order] [Clear]            │
└─────────────────────────────────────┘
```

### Order History Interface

**Features:**
- List of cashier's orders
- Filter by date range, status
- View order details
- Cancel order (manager only)
- Print invoice

---

## API Endpoints

```
GET    /api/orders                 # List orders (workflow documents)
POST   /api/orders                 # Create order
GET    /api/orders/:id             # Get single order
POST   /api/orders/:id/cancel      # Cancel order (Manager)
GET    /api/orders/my-orders       # Cashier's orders
```

See [API Reference](../04-api/api-reference.md) for details.

---

## Statistics & Financial Reporting

### Single Source of Truth

**All statistics and financial calculations read from SalesTransactionItem (STI):**

- ✅ Order items are represented as individual STI records
- ✅ Statistics include both Sale and Order transactions
- ✅ Complete and accurate reporting
- ✅ No double-counting or missing data

**Order model is NOT used for statistics** - it is a workflow document only.

---

## Authorization

**Cashier:**
- Create orders
- View own orders
- View own statistics

**Manager:**
- Create orders
- View all orders
- Cancel orders
- View all statistics
- Full access

---

## Related Features

- [Sales System](sales-system.md) - Single-product sales
- [STI System](sti-system.md) - Single Sales Truth architecture
- [Invoice System](invoice-system.md) - Invoice details

---

**Status:** ✅ Implemented  
**Priority:** Core Feature  
**Last Updated:** 2025-01-04

