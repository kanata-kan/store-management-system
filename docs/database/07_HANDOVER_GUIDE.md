# Database Handover Guide

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Purpose

This guide is for **new engineers, developers, or AI systems** onboarding this project. It provides a quick, structured path to understanding the database architecture and operational rules.

---

## Quick Start (5 Minutes)

### 1. Understand the Basics

**Two databases in one cluster:**
- `prod_db` - Production data (sacred, never modify manually)
- `test_db` - Development/testing data (can be dropped/recreated)

**Selection is automatic:**
- `NODE_ENV=production` → `prod_db`
- `NODE_ENV≠production` → `test_db`

**Location:** `lib/db/connect.js`

### 2. Know the Sacred Rules

1. **`prod_db` is NEVER manually modified**
2. **Statistics read from `SalesTransactionItem` (STI) only**
3. **`Sale` and `Order` are workflow documents (not for statistics)**
4. **Always use transactions for critical operations**

### 3. Read These Documents (In Order)

1. [00_OVERVIEW.md](./00_OVERVIEW.md) - High-level overview (5 min)
2. [01_DATABASE_ARCHITECTURE.md](./01_DATABASE_ARCHITECTURE.md) - Models and relationships (15 min)
3. [02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md) - How separation works (10 min)
4. [03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md) - Sacred rules (10 min)
5. [06_WHAT_NOT_TO_DO.md](./06_WHAT_NOT_TO_DO.md) - Forbidden operations (10 min)

**Total time: ~50 minutes for complete understanding**

---

## For Senior Engineers

### What You Need to Know

**Architecture:**
- Single Sales Truth (STI) pattern
- Dual-write pattern for data consistency
- Environment-based database separation
- Transaction-based critical operations

**Key Files:**
- `lib/db/connect.js` - Database connection and selection
- `lib/models/SalesTransactionItem.js` - Financial truth model
- `lib/services/StatisticsService.js` - Statistics (reads from STI)
- `lib/services/FinanceService.js` - Finance (reads from STI)

**Safety Mechanisms:**
- Code-level production access prevention
- Service-level destructive operation guards
- Feature flag: `USE_SALES_TRANSACTION_ITEM_FOR_STATS`

**Operational:**
- Health checks: `/api/system/health`
- Reconciliation: `/api/admin/reconciliation`
- Daily snapshots: `STIDailySnapshot` model

### Common Tasks

**Adding a new model:**
1. Create model in `lib/models/`
2. Add to [01_DATABASE_ARCHITECTURE.md](./01_DATABASE_ARCHITECTURE.md)
3. Create service in `lib/services/`
4. Add API routes if needed

**Modifying statistics:**
1. **ONLY** modify `StatisticsService` or `FinanceService`
2. **ONLY** read from `SalesTransactionItem`
3. **NEVER** read from `Sale` or `Order`
4. Test in `test_db` first

**Debugging production issues:**
1. Clone production to test: [05_CLONE_PROD_TO_TEST.md](./05_CLONE_PROD_TO_TEST.md)
2. Reproduce issue in test database
3. Fix and test in test database
4. Deploy to production

---

## For Mid-Level Developers

### What You Need to Know

**Models:**
- `Sale` - Single-product sales (workflow document)
- `Order` - Multi-product orders (workflow document)
- `SalesTransactionItem` - Financial truth (statistics source)
- `Invoice` - Legal documents

**Services:**
- `SaleService` - Sale operations
- `OrderService` - Order operations
- `StatisticsService` - Statistics (STI-based)
- `FinanceService` - Finance (STI-based)

**Rules:**
- Always use transactions for critical operations
- Never modify production data manually
- Always test in `test_db` first
- Read statistics from STI only

### Common Tasks

**Creating a sale:**
```javascript
// Use SaleService (creates Sale + STI in transaction)
const sale = await SaleService.registerSale(saleData);
```

**Creating an order:**
```javascript
// Use OrderService (creates Order + STI records in transaction)
const order = await OrderService.createOrder(orderData);
```

**Reading statistics:**
```javascript
// Use StatisticsService (reads from STI)
const stats = await StatisticsService.getSalesToday();
```

**Never do this:**
```javascript
// ❌ NEVER read statistics from Sale or Order
const stats = await Sale.aggregate([...]);
```

---

## For AI Systems

### System Understanding

**Database Architecture:**
- MongoDB (NoSQL) with Mongoose ODM
- Two databases: `prod_db` (production), `test_db` (development)
- Environment-based selection: `NODE_ENV` determines database

**Data Model:**
- Workflow documents: `Sale`, `Order`, `Invoice`
- Financial truth: `SalesTransactionItem` (STI)
- Reference data: `Product`, `User`, `Brand`, `Category`, etc.

**Key Principles:**
- Single Sales Truth (STI pattern)
- Dual-write for consistency
- Immutable financial data
- Soft-delete pattern

**Safety Mechanisms:**
- Code-level production access prevention
- Service-level destructive operation guards
- Feature flag enforcement

### Code Patterns

**Database Connection:**
```javascript
// lib/db/connect.js automatically selects database
import connectDB from "@/lib/db/connect";
await connectDB();
```

**Transaction Pattern:**
```javascript
const session = await mongoose.startSession();
session.startTransaction();
try {
  // Operations
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
}
```

**Statistics Reading:**
```javascript
// ✅ Correct: Read from STI
const stats = await SalesTransactionItem.aggregate([...]);

// ❌ Wrong: Read from Sale or Order
const stats = await Sale.aggregate([...]);
```

### Documentation Structure

**Location:** `/docs/database/`

**Files:**
- `00_OVERVIEW.md` - System overview
- `01_DATABASE_ARCHITECTURE.md` - Models and relationships
- `02_ENVIRONMENT_SEPARATION.md` - Database separation
- `03_PRODUCTION_RULES.md` - Production rules
- `04_BACKUP_AND_RECOVERY.md` - Backup strategies
- `05_CLONE_PROD_TO_TEST.md` - Cloning procedures
- `06_WHAT_NOT_TO_DO.md` - Forbidden operations
- `07_HANDOVER_GUIDE.md` - This file

---

## Critical Knowledge

### Must-Know Facts

1. **`prod_db` is sacred** - Never manually modify
2. **STI is single source of truth** - All statistics read from `SalesTransactionItem`
3. **Environment determines database** - `NODE_ENV` selects `prod_db` or `test_db`
4. **Transactions are mandatory** - Critical operations must be atomic
5. **Soft-delete only** - Never hard-delete data

### Must-Read Code

1. `lib/db/connect.js` - Database connection logic
2. `lib/models/SalesTransactionItem.js` - Financial truth model
3. `lib/services/StatisticsService.js` - Statistics service (STI-based)
4. `lib/utils/safetyGuards.js` - Safety guard utilities

### Must-Understand Patterns

1. **Dual-Write Pattern:**
   - Create workflow document (`Sale`/`Order`)
   - Create STI records in same transaction
   - Link documents via `transactionItemId` or `transactionItemIds[]`

2. **Single Sales Truth:**
   - All sales normalized into `SalesTransactionItem`
   - Statistics aggregate from STI only
   - Workflow documents are display-only

3. **Environment Separation:**
   - Automatic database selection
   - Code-level safety checks
   - Service-level guards

---

## Troubleshooting Guide

### Issue: Wrong Database Selected

**Check:**
- `NODE_ENV` value
- Application startup logs
- `MONGODB_URI` format

**Fix:**
- Set `NODE_ENV` correctly
- Restart application
- Verify logs

### Issue: Statistics Show Zero

**Check:**
- `USE_SALES_TRANSACTION_ITEM_FOR_STATS` feature flag
- STI records exist
- Statistics service reads from STI

**Fix:**
- Set feature flag to `true`
- Verify STI records
- Check service implementation

### Issue: Production Access Blocked

**Check:**
- `NODE_ENV` value
- Safety check error message

**Fix:**
- This is expected (safety feature)
- Use clone script if you need production data
- Don't bypass safety checks

---

## Quick Reference

### Environment Variables

```env
NODE_ENV=production  # or "development"
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/db?options
USE_SALES_TRANSACTION_ITEM_FOR_STATS=true
```

### Database Selection

```
NODE_ENV === "production" → prod_db
NODE_ENV !== "production" → test_db
```

### Statistics Source

```
✅ SalesTransactionItem (STI)
❌ Sale or Order
```

### Safety Checks

```
✅ Code-level: lib/db/connect.js
✅ Service-level: lib/utils/safetyGuards.js
✅ Feature flag: USE_SALES_TRANSACTION_ITEM_FOR_STATS
```

---

## Next Steps

1. **Read the documentation** (in order):
   - [00_OVERVIEW.md](./00_OVERVIEW.md)
   - [01_DATABASE_ARCHITECTURE.md](./01_DATABASE_ARCHITECTURE.md)
   - [02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md)
   - [03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md)
   - [06_WHAT_NOT_TO_DO.md](./06_WHAT_NOT_TO_DO.md)

2. **Explore the code:**
   - `lib/db/connect.js`
   - `lib/models/SalesTransactionItem.js`
   - `lib/services/StatisticsService.js`

3. **Test in test database:**
   - Set `NODE_ENV=development`
   - Run application
   - Verify database selection

4. **Understand safety mechanisms:**
   - Review safety guards
   - Understand feature flags
   - Learn transaction patterns

---

## Related Documentation

- [00_OVERVIEW.md](./00_OVERVIEW.md) - System overview
- [01_DATABASE_ARCHITECTURE.md](./01_DATABASE_ARCHITECTURE.md) - Architecture details
- [02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md) - Database separation
- [03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md) - Production rules
- [06_WHAT_NOT_TO_DO.md](./06_WHAT_NOT_TO_DO.md) - Forbidden operations

---

**Welcome to the project. This documentation is your single source of truth for database operations.**

