# Database Overview

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Purpose

This document serves as the **single source of truth** for all database-related knowledge in this Store Management System. It is designed to be understood by:

- Senior engineers onboarding the project
- Mid-level developers working on database features
- AI systems analyzing the codebase
- Future maintainers

---

## Database Technology Stack

- **Database:** MongoDB (NoSQL Document Database)
- **Hosting:** MongoDB Atlas (FLEX tier)
- **ODM:** Mongoose 9.x
- **Connection Pattern:** Singleton with environment-based database selection
- **Transaction Support:** MongoDB Multi-Document Transactions

---

## Core Principle: Environment-Based Separation

This system uses **two databases** within a **single MongoDB cluster**:

| Database | Environment | Purpose | Modifiable |
|----------|-------------|---------|------------|
| `prod_db` | `NODE_ENV=production` | Production data | ❌ **NEVER** manually modified |
| `test_db` | `NODE_ENV≠production` | Development & testing | ✅ Can be dropped/recreated |

**Why this design?**

1. **Safety:** Production data is physically isolated from development operations
2. **Cost:** Single cluster, multiple databases (MongoDB Atlas FLEX tier)
3. **Simplicity:** No need for separate clusters or complex routing
4. **Enforcement:** Code-level guards prevent accidental production access

---

## Architecture Overview

### Data Flow

```
Application Layer
    ↓
lib/db/connect.js (Database Selection)
    ↓
MongoDB Atlas Cluster
    ├── prod_db (Production)
    └── test_db (Development/Test)
```

### Model Categories

**Workflow Documents (Display Only):**
- `Sale` - Single-product sales workflow
- `Order` - Multi-product orders workflow
- `Invoice` - Legal/accounting documents
- ❌ **NOT used for statistics or financial calculations**

**Financial Truth (Statistics Source):**
- `SalesTransactionItem` (STI) - Single Source of Truth
- ✅ **ONLY source for statistics and financial calculations**
- ✅ Includes both Sale and Order transactions

**Reference Data:**
- `Product`, `User`, `Brand`, `Category`, `SubCategory`, `Supplier`
- Used across workflows and statistics

**Monitoring & Audit:**
- `STIDailySnapshot` - Daily aggregated totals for drift detection
- `InventoryLog` - Stock change history
- `LoginAttempt` - Security audit trail

---

## Non-Negotiable Rules

### 1. Production Database (`prod_db`)

- **NEVER** manually modified
- **NEVER** accessed when `NODE_ENV !== "production"`
- **NEVER** used for testing or experimentation
- **ONLY** modified through application code in production environment

### 2. Test Database (`test_db`)

- Can be dropped and recreated
- Used for all development and testing
- Can be cloned from production for debugging (see [05_CLONE_PROD_TO_TEST.md](./05_CLONE_PROD_TO_TEST.md))

### 3. Statistics & Finance

- **ONLY** read from `SalesTransactionItem` (STI)
- **NEVER** read from `Sale` or `Order` for financial calculations
- Feature flag: `USE_SALES_TRANSACTION_ITEM_FOR_STATS=true` (must be set in production)

### 4. MongoDB Limitations

- **NO** direct database rename operation exists
- **NO** snapshot restore overwrite allowed (Atlas FLEX tier)
- **MUST** use `mongodump`/`mongorestore` for cloning operations

---

## Documentation Structure

This documentation is organized as follows:

1. **[00_OVERVIEW.md](./00_OVERVIEW.md)** (this file) - High-level overview
2. **[01_DATABASE_ARCHITECTURE.md](./01_DATABASE_ARCHITECTURE.md)** - Models, schemas, relationships
3. **[02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md)** - How prod_db/test_db separation works
4. **[03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md)** - Sacred rules for prod_db
5. **[04_BACKUP_AND_RECOVERY.md](./04_BACKUP_AND_RECOVERY.md)** - Backup strategies and recovery procedures
6. **[05_CLONE_PROD_TO_TEST.md](./05_CLONE_PROD_TO_TEST.md)** - How to clone production data for debugging
7. **[06_WHAT_NOT_TO_DO.md](./06_WHAT_NOT_TO_DO.md)** - Forbidden operations and why
8. **[07_HANDOVER_GUIDE.md](./07_HANDOVER_GUIDE.md)** - Quick onboarding for new engineers

---

## Quick Reference

### Connection

```javascript
// lib/db/connect.js automatically selects database based on NODE_ENV
import connectDB from "@/lib/db/connect";
await connectDB();
```

### Database Selection Logic

```javascript
NODE_ENV === "production" → prod_db
NODE_ENV !== "production" → test_db
```

### Safety Guards

- Code-level checks prevent production access in non-production
- Service-level guards prevent destructive operations in production
- Environment variable validation on startup

---

## Related Documentation

- [Architecture Overview](../02-architecture/system-overview.md) - System-wide architecture
- [STI System](../05-features/sti-system.md) - Single Sales Truth architecture
- [Orders System](../05-features/orders-system.md) - Multi-product orders
- [Sales System](../05-features/sales-system.md) - Single-product sales

---

**This is a production-grade system. All rules exist for data integrity and operational safety.**

