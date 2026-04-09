# Database Documentation (Legacy)

**⚠️ DEPRECATED: This directory is maintained for backward compatibility.**

**👉 NEW DOCUMENTATION:** See [`/docs/database/`](../database/) for the complete, authoritative database documentation.

---

## Overview

This directory contains legacy documentation files. For the most up-to-date and comprehensive database documentation, please refer to:

**[📚 /docs/database/ - Complete Database Documentation](../database/)**

---

## Legacy Files (Still Useful)

| File | Description | Status |
|------|-------------|--------|
| [setup-guide.md](./setup-guide.md) | Database setup | ✅ Available |
| [seeding-guide.md](./seeding-guide.md) | Seed scripts documentation | ✅ Available |
| [seed-data-examples.md](./seed-data-examples.md) | Data examples | ✅ Available |
| [models-reference.md](./models-reference.md) | Complete model schemas | ✅ Available |

---

## Models

### Core Models
- **User** - Users (Manager/Cashier)
- **Product** - Products
- **Sale** - Sales (Vente rapide - workflow document)
- **Order** - Orders (Commandes - workflow document)
- **SalesTransactionItem** - STI (Single Source of Truth for statistics/finance)
- **Invoice** - Invoices
- **InventoryLog** - Inventory log
- **STIDailySnapshot** - Daily STI snapshots (monitoring)

### Reference Models
- **Category** - Categories
- **SubCategory** - Subcategories
- **Brand** - Brands
- **Supplier** - Suppliers

### Security Models
- **LoginAttempt** - Login attempts

### Model Roles

**Workflow Documents (Display Only):**
- `Sale` - Single-product sales workflow
- `Order` - Multi-product orders workflow
- ❌ NOT used for statistics or financial calculations

**Financial Truth (Statistics Source):**
- `SalesTransactionItem` - Single Source of Truth
- ✅ Used for all statistics and financial calculations
- ✅ Includes both Sale and Order transactions

---

## Database Technology

- **Database:** MongoDB (NoSQL)
- **ODM:** Mongoose
- **Transactions:** MongoDB Transactions
- **Hosting:** MongoDB Atlas (recommended)

---

## Schema Design Principles

### 1. Soft Delete
```javascript
// No actual deletion - change status only
sale.status = "cancelled";
sale.cancelledAt = new Date();
await sale.save();
```

### 2. Audit Trail
```javascript
// All changes are logged
{
  createdAt: Date,
  updatedAt: Date,
  createdBy: ObjectId,
  cancelledBy: ObjectId,
  cancellationReason: String
}
```

### 3. Transactions
```javascript
// Critical operations are atomic
const session = await mongoose.startSession();
session.startTransaction();
// ... operations
await session.commitTransaction();
```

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

### Key Principles

1. **Dual-Write Pattern:**
   - Sale/Order creation → Creates STI records
   - Both in same MongoDB transaction (atomic)

2. **Single Source of Truth:**
   - All statistics read from STI
   - Sale/Order are workflow documents only

3. **Immutability:**
   - STI financial data is immutable
   - Only status can change (for cancellations)

---

## Migration to New Documentation

**All database documentation has been consolidated into:**

**[📚 /docs/database/](../database/)**

**New documentation includes:**
- Complete architecture overview
- Environment-based database separation
- Production rules and safety guidelines
- Backup and recovery procedures
- Clone procedures
- Forbidden operations
- Handover guide for new engineers

---

## Next Steps

- **[📚 New Database Documentation](../database/)** - Complete, authoritative database docs
- [Architecture](../02-architecture/) - Understand system architecture
- [Features](../05-features/) - Features
- [STI System](../05-features/sti-system.md) - Single Sales Truth
- [Orders System](../05-features/orders-system.md) - Multi-product orders
- [Models Reference](./models-reference.md) - Complete model schemas
- [API Documentation](../04-api/) - APIs

---

**Status:** Legacy (maintained for backward compatibility)  
**Last Updated:** 2025-01-05

