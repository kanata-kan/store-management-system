# Production Database Rules

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Purpose

This document defines the **sacred, non-negotiable rules** for the production database (`prod_db`). These rules exist to protect data integrity, ensure audit compliance, and prevent catastrophic data loss.

---

## The Sacred Rule

### `prod_db` is SACRED

**Rule:** The production database (`prod_db`) must **NEVER** be manually modified, deleted, or directly accessed outside of production application code.

**Why this exists:**
- Production data is the source of truth for business operations
- Financial data must be auditable and traceable
- Legal compliance requires data integrity
- Customer trust depends on data accuracy

**Consequences of violation:**
- Data corruption or loss
- Financial reporting errors
- Legal compliance issues
- Loss of customer trust

---

## What You CAN Do

### ✅ Allowed Operations

1. **Read operations via application code**
   - Application reads from `prod_db` in production environment
   - Statistics and reports read from `prod_db`
   - UI displays data from `prod_db`

2. **Write operations via application code**
   - Sales transactions create records in `prod_db`
   - Orders create records in `prod_db`
   - All operations go through application services

3. **Backup operations**
   - Use MongoDB Atlas automated backups
   - Use `mongodump` for manual backups (read-only)
   - Export data for analysis (read-only)

4. **Monitoring operations**
   - Health checks read from `prod_db`
   - Reconciliation checks read from `prod_db`
   - Performance monitoring reads from `prod_db`

---

## What You CANNOT Do

### ❌ Forbidden Operations

1. **Manual database modifications**
   - ❌ Direct MongoDB shell updates
   - ❌ MongoDB Compass manual edits
   - ❌ Scripts that modify `prod_db` directly
   - ❌ Bulk update operations outside application

2. **Deletion operations**
   - ❌ `db.collection.deleteMany({})`
   - ❌ `db.collection.drop()`
   - ❌ `db.dropDatabase()`
   - ❌ Any operation that removes data

3. **Schema modifications**
   - ❌ Adding indexes manually (use migrations)
   - ❌ Modifying collection structure
   - ❌ Changing field types
   - ❌ Renaming collections

4. **Data migration without review**
   - ❌ Running migration scripts without testing
   - ❌ Bulk data transformations
   - ❌ Data corrections without audit trail

5. **Access from non-production environments**
   - ❌ Setting `NODE_ENV=production` locally
   - ❌ Connecting to `prod_db` from development
   - ❌ Running test scripts against `prod_db`

---

## Code-Level Protection

### Safety Guards

**Location:** `lib/utils/safetyGuards.js`

**Protected Operations:**
```javascript
// User deletion
deleteUser() {
  preventDestructiveOperationInProduction();
  // ... deletion logic
}

// Product deletion
deleteProduct() {
  preventDestructiveOperationInProduction();
  // ... deletion logic
}
```

**What it does:**
- Throws error if `NODE_ENV === "production"`
- Prevents destructive operations in production
- Forces use of soft-delete or status changes

**Why this exists:**
- Defense in depth: multiple layers of protection
- Prevents accidental data loss
- Enforces soft-delete pattern

### Connection Safety

**Location:** `lib/db/connect.js`

**Protection:**
```javascript
if (dbName === "prod_db" && nodeEnv !== "production") {
  throw new Error("Database safety violation");
}
```

**What it does:**
- Prevents connection to `prod_db` in non-production
- Fail-fast if misconfigured
- Clear error message

---

## Service-Level Rules

### Statistics & Finance Services

**Rule:** Statistics and finance services **MUST** read from `SalesTransactionItem` (STI), **NEVER** from `Sale` or `Order`.

**Why:**
- `Sale` and `Order` are workflow documents (can be cancelled/returned)
- STI is the single source of truth for financial data
- Ensures consistent statistics regardless of workflow type

**Enforcement:**
- Feature flag: `USE_SALES_TRANSACTION_ITEM_FOR_STATS=true` (must be set)
- Code comments in all services
- Legacy methods marked as `@deprecated`

**Location:**
- `lib/services/StatisticsService.js`
- `lib/services/FinanceService.js`

### Workflow Documents

**Rule:** `Sale` and `Order` are workflow documents only. They are **NOT** used for statistics or financial calculations.

**Why:**
- Workflow documents can change status (cancelled/returned)
- Financial truth must be immutable for audit compliance
- Statistics need consistent aggregation

**Enforcement:**
- Explicit comments in service methods
- `@workflow-only` JSDoc tags
- Code reviews enforce this rule

---

## Data Modification Rules

### Soft Delete Pattern

**Rule:** Never hard-delete data. Always use soft-delete (status changes).

**Implementation:**
```javascript
// ✅ Good: Soft delete
sale.status = "cancelled";
sale.cancelledAt = new Date();
sale.cancellationReason = "Customer request";
await sale.save();

// ❌ Bad: Hard delete
await Sale.deleteOne({ _id: saleId });
```

**Why:**
- Preserves audit trail
- Enables data recovery
- Maintains referential integrity
- Legal compliance requirement

### Status Changes

**Rule:** Only status fields can be modified after creation. Financial fields are immutable.

**Allowed:**
- `status: "active" → "cancelled"`
- `status: "active" → "returned"`
- `cancelledAt`, `cancellationReason` (audit fields)

**Forbidden:**
- Modifying `totalAmountHT`, `totalAmountTTC`
- Changing `quantity` after creation
- Modifying `transactionDate`

**Why:**
- Financial data must be auditable
- Changes must be traceable
- Prevents data manipulation

---

## Backup & Recovery Rules

### Backup Strategy

**Rule:** Production database must have automated backups enabled.

**Implementation:**
- MongoDB Atlas automated backups (recommended)
- Daily snapshots
- Point-in-time recovery enabled

**Why:**
- Enables recovery from data corruption
- Protects against accidental deletion
- Legal compliance requirement

### Recovery Procedures

**Rule:** Recovery operations must be reviewed and approved before execution.

**Process:**
1. Identify data loss or corruption
2. Assess impact and scope
3. Review recovery plan
4. Test recovery in `test_db` first
5. Execute recovery with monitoring
6. Verify data integrity after recovery

**Why:**
- Prevents further data loss
- Ensures recovery is correct
- Maintains audit trail

---

## Monitoring & Alerting

### Health Checks

**Rule:** System must monitor `prod_db` health continuously.

**Implementation:**
- Health check API: `/api/system/health`
- Reconciliation checks: `ReconciliationService`
- Daily snapshots: `STIDailySnapshot`

**What to monitor:**
- Data consistency (STI ↔ Sale, STI ↔ Order)
- Financial drift detection
- Referential integrity
- Index health

### Alerting

**Rule:** Critical issues must trigger alerts immediately.

**Alert Conditions:**
- Data inconsistency detected
- Financial drift exceeds threshold
- Referential integrity violations
- Connection failures

**Why:**
- Enables rapid response to issues
- Prevents data corruption from spreading
- Maintains system reliability

---

## Audit Trail Requirements

### Immutable Audit Fields

**Rule:** All records must have immutable audit fields.

**Required Fields:**
- `createdAt` - When record was created
- `createdBy` - Who created the record
- `updatedAt` - When record was last updated (if applicable)
- `cancelledAt` - When record was cancelled (if applicable)
- `cancellationReason` - Why record was cancelled (if applicable)

**Why:**
- Legal compliance requirement
- Enables audit investigations
- Provides traceability

### Change Logging

**Rule:** All modifications must be logged.

**Implementation:**
- `InventoryLog` for stock changes
- Status changes logged in records
- Reconciliation logs for consistency checks

**Why:**
- Enables audit trail reconstruction
- Helps identify data issues
- Supports compliance requirements

---

## Emergency Procedures

### Data Corruption

**If data corruption is detected:**

1. **Immediate Actions:**
   - Stop all write operations (if possible)
   - Document the corruption (what, when, where)
   - Assess impact and scope

2. **Investigation:**
   - Review logs for cause
   - Check reconciliation reports
   - Identify affected records

3. **Recovery:**
   - Restore from backup (if available)
   - Re-run reconciliation to fix inconsistencies
   - Verify data integrity

4. **Prevention:**
   - Review what caused corruption
   - Update safety guards if needed
   - Document lessons learned

### Accidental Deletion

**If data is accidentally deleted:**

1. **Immediate Actions:**
   - Stop all operations
   - Document what was deleted
   - Assess impact

2. **Recovery:**
   - Restore from backup
   - Re-run any missing operations
   - Verify data integrity

3. **Prevention:**
   - Review deletion process
   - Strengthen safety guards
   - Add confirmation steps

---

## Best Practices

### For Developers

1. **Never modify `prod_db` directly**
   - Always use application code
   - Test changes in `test_db` first
   - Use soft-delete pattern

2. **Always test in `test_db`**
   - Clone production data to test
   - Test all changes before production
   - Verify data integrity

3. **Use transactions for critical operations**
   - Ensure atomicity
   - Prevent partial writes
   - Enable rollback on failure

### For Operations

1. **Monitor health continuously**
   - Check health reports daily
   - Review reconciliation results
   - Investigate anomalies immediately

2. **Maintain backups**
   - Verify backups are working
   - Test recovery procedures
   - Document backup strategy

3. **Document all changes**
   - Log all modifications
   - Maintain change log
   - Review changes regularly

---

## Related Documentation

- [00_OVERVIEW.md](./00_OVERVIEW.md) - High-level overview
- [02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md) - Database separation
- [04_BACKUP_AND_RECOVERY.md](./04_BACKUP_AND_RECOVERY.md) - Backup strategies
- [06_WHAT_NOT_TO_DO.md](./06_WHAT_NOT_TO_DO.md) - Forbidden operations

---

**These rules are non-negotiable. They exist to protect data integrity and ensure operational safety.**

