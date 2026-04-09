# What NOT to Do

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Purpose

This document lists **forbidden operations** and explains **why** they are forbidden. These rules exist to prevent data loss, corruption, and compliance violations.

---

## Production Database (`prod_db`)

### ❌ NEVER Manually Modify Production Data

**Forbidden:**
- Direct MongoDB shell updates
- MongoDB Compass manual edits
- Scripts that modify `prod_db` directly
- Bulk update operations outside application

**Why:**
- Bypasses application validation
- No audit trail
- Risk of data corruption
- Legal compliance issues

**Correct Approach:**
- Use application code
- Go through service layer
- Maintain audit trail
- Test changes in `test_db` first

---

### ❌ NEVER Delete Data from Production

**Forbidden:**
```javascript
// ❌ NEVER do this in production
db.collection.deleteMany({});
db.collection.drop();
db.dropDatabase();
```

**Why:**
- Permanent data loss
- Cannot be recovered (without backup)
- Legal compliance violations
- Financial reporting errors

**Correct Approach:**
- Use soft-delete (status changes)
- Preserve audit trail
- Use application code
- Test in `test_db` first

---

### ❌ NEVER Access Production from Non-Production

**Forbidden:**
- Setting `NODE_ENV=production` locally
- Connecting to `prod_db` from development
- Running test scripts against `prod_db`

**Why:**
- Risk of accidental modification
- No safety guards in development
- Can corrupt production data
- Violates separation of concerns

**Correct Approach:**
- Use `test_db` for all development
- Clone production data to test (see [05_CLONE_PROD_TO_TEST.md](./05_CLONE_PROD_TO_TEST.md))
- Never set `NODE_ENV=production` locally

---

### ❌ NEVER Modify Schema Without Migration

**Forbidden:**
- Adding indexes manually
- Modifying collection structure
- Changing field types
- Renaming collections

**Why:**
- Can break application code
- No version control
- Risk of data loss
- No rollback capability

**Correct Approach:**
- Use migration scripts
- Test migrations in `test_db` first
- Document schema changes
- Version control migrations

---

## Statistics & Finance

### ❌ NEVER Read Statistics from Sale or Order

**Forbidden:**
```javascript
// ❌ NEVER do this
const totalRevenue = await Sale.aggregate([...]);
const stats = await Order.aggregate([...]);
```

**Why:**
- `Sale` and `Order` are workflow documents
- Can be cancelled/returned (status changes)
- Inconsistent statistics
- Risk of double-counting or missing revenue

**Correct Approach:**
```javascript
// ✅ ALWAYS use STI
const totalRevenue = await SalesTransactionItem.aggregate([...]);
const stats = await SalesTransactionItem.aggregate([...]);
```

**Enforcement:**
- Feature flag: `USE_SALES_TRANSACTION_ITEM_FOR_STATS=true`
- Code comments in all services
- Legacy methods marked as `@deprecated`

---

### ❌ NEVER Modify STI Financial Fields

**Forbidden:**
```javascript
// ❌ NEVER modify financial fields
sti.lineTotalHT = newValue;
sti.lineTotalTTC = newValue;
sti.lineTvaAmount = newValue;
```

**Why:**
- STI is immutable for audit compliance
- Financial data must be traceable
- Statistics must be consistent
- Legal compliance requirement

**Correct Approach:**
- Only modify `status` field (for cancellations/returns)
- Create new records for corrections
- Maintain audit trail

---

## Database Operations

### ❌ NEVER Use Direct Database Rename

**Forbidden:**
- Attempting to rename database directly
- Using MongoDB rename operations

**Why:**
- MongoDB doesn't support direct database rename
- Can cause data loss
- Breaks application connections

**Correct Approach:**
- Use `mongodump`/`mongorestore` for cloning
- Create new database
- Migrate data
- Update connection strings

---

### ❌ NEVER Use Snapshot Restore Overwrite

**Forbidden:**
- Attempting to overwrite database with snapshot
- Using Atlas snapshot restore to existing database

**Why:**
- Atlas FLEX tier doesn't allow overwrite
- Can cause data loss
- Not supported operation

**Correct Approach:**
- Restore to new cluster
- Use `mongorestore` for existing database
- Test restore in `test_db` first

---

### ❌ NEVER Run Destructive Scripts Without Safety Checks

**Forbidden:**
```javascript
// ❌ NEVER do this
await Model.deleteMany({});
await Model.drop();
```

**Why:**
- Can accidentally run in production
- No confirmation required
- Permanent data loss

**Correct Approach:**
```javascript
// ✅ ALWAYS add safety checks
function preventDestructiveOperationInProduction() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Destructive operation blocked in production");
  }
}

preventDestructiveOperationInProduction();
await Model.deleteMany({});
```

---

## Environment Variables

### ❌ NEVER Override NODE_ENV in Production

**Forbidden:**
- Setting `NODE_ENV=development` in production
- Overriding `NODE_ENV` in `.env.production.local`

**Why:**
- Can cause connection to wrong database
- Bypasses safety checks
- Risk of data corruption

**Correct Approach:**
- Let Vercel set `NODE_ENV=production` automatically
- Never override in production environment files
- Verify `NODE_ENV` in production logs

---

### ❌ NEVER Hardcode Database Names

**Forbidden:**
```javascript
// ❌ NEVER hardcode database names
const db = mongoose.connection.useDb("prod_db");
```

**Why:**
- Bypasses environment-based selection
- Can cause wrong database access
- Violates separation of concerns

**Correct Approach:**
- Use `lib/db/connect.js` (centralized selection)
- Let system select database based on `NODE_ENV`
- No hardcoded database names

---

## Data Integrity

### ❌ NEVER Modify Historical Data

**Forbidden:**
- Changing `createdAt` dates
- Modifying `transactionDate` after creation
- Updating financial amounts retroactively

**Why:**
- Breaks audit trail
- Legal compliance violations
- Statistics become inconsistent
- Financial reporting errors

**Correct Approach:**
- Create new records for corrections
- Use status changes for cancellations
- Maintain audit trail
- Document all changes

---

### ❌ NEVER Skip Transactions for Critical Operations

**Forbidden:**
```javascript
// ❌ NEVER skip transactions
await Sale.create(saleData);
await SalesTransactionItem.create(stiData);
// If second fails, first is orphaned
```

**Why:**
- Risk of orphaned records
- Data inconsistency
- Broken referential integrity

**Correct Approach:**
```javascript
// ✅ ALWAYS use transactions
const session = await mongoose.startSession();
session.startTransaction();
try {
  await Sale.create([saleData], { session });
  await SalesTransactionItem.create([stiData], { session });
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
}
```

---

## Monitoring & Health

### ❌ NEVER Ignore Health Check Warnings

**Forbidden:**
- Ignoring reconciliation failures
- Dismissing health check warnings
- Skipping daily snapshot creation

**Why:**
- Can indicate data corruption
- May signal system issues
- Can lead to data loss

**Correct Approach:**
- Investigate all warnings immediately
- Run reconciliation regularly
- Monitor health check reports
- Document all issues

---

### ❌ NEVER Disable Safety Guards

**Forbidden:**
- Commenting out safety checks
- Bypassing production guards
- Removing confirmation requirements

**Why:**
- Removes protection layers
- Enables accidental data loss
- Violates operational safety

**Correct Approach:**
- Keep all safety guards active
- Add new guards as needed
- Review guards regularly
- Document guard purposes

---

## Best Practices Summary

### DO

✅ Use application code for all data modifications  
✅ Test all changes in `test_db` first  
✅ Use transactions for critical operations  
✅ Read statistics from `SalesTransactionItem` only  
✅ Use soft-delete pattern  
✅ Maintain audit trail  
✅ Enable automated backups  
✅ Monitor health checks regularly  

### DON'T

❌ Manually modify production data  
❌ Delete data from production  
❌ Access production from non-production  
❌ Read statistics from `Sale` or `Order`  
❌ Modify STI financial fields  
❌ Skip safety checks  
❌ Ignore health warnings  
❌ Disable safety guards  

---

## Related Documentation

- [03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md) - Production database rules
- [02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md) - Database separation
- [01_DATABASE_ARCHITECTURE.md](./01_DATABASE_ARCHITECTURE.md) - Architecture overview

---

**These rules are non-negotiable. They exist to protect data integrity and ensure operational safety.**

