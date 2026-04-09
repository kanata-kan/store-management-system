# Database Documentation

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Single Source of Truth

This directory contains the **complete, authoritative documentation** for the database layer of this Store Management System. It is designed to be understood by:

- Senior engineers onboarding the project
- Mid-level developers working on database features
- AI systems analyzing the codebase
- Future maintainers

---

## Documentation Structure

### Core Documentation (Read in Order)

1. **[00_OVERVIEW.md](./00_OVERVIEW.md)** - High-level overview and principles
2. **[01_DATABASE_ARCHITECTURE.md](./01_DATABASE_ARCHITECTURE.md)** - Models, schemas, relationships
3. **[02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md)** - How prod_db/test_db separation works
4. **[03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md)** - Sacred rules for prod_db
5. **[04_BACKUP_AND_RECOVERY.md](./04_BACKUP_AND_RECOVERY.md)** - Backup strategies and recovery procedures
6. **[05_CLONE_PROD_TO_TEST.md](./05_CLONE_PROD_TO_TEST.md)** - How to clone production data for debugging
7. **[06_WHAT_NOT_TO_DO.md](./06_WHAT_NOT_TO_DO.md)** - Forbidden operations and why
8. **[07_HANDOVER_GUIDE.md](./07_HANDOVER_GUIDE.md)** - Quick onboarding guide

---

## Quick Start

**New to the project?** Start here:

1. Read [07_HANDOVER_GUIDE.md](./07_HANDOVER_GUIDE.md) (5 minutes)
2. Read [00_OVERVIEW.md](./00_OVERVIEW.md) (5 minutes)
3. Read [01_DATABASE_ARCHITECTURE.md](./01_DATABASE_ARCHITECTURE.md) (15 minutes)
4. Read [03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md) (10 minutes)

**Total: ~35 minutes for complete understanding**

---

## Key Principles

### 1. Production Database is Sacred

- `prod_db` is **NEVER** manually modified
- All changes go through application code
- Safety guards prevent accidental access

### 2. Single Sales Truth

- `SalesTransactionItem` (STI) is the **ONLY** source for statistics
- `Sale` and `Order` are workflow documents (not for statistics)
- Feature flag: `USE_SALES_TRANSACTION_ITEM_FOR_STATS=true`

### 3. Environment-Based Separation

- `NODE_ENV=production` → `prod_db`
- `NODE_ENV≠production` → `test_db`
- Automatic selection in `lib/db/connect.js`

### 4. Data Integrity

- Transactions for critical operations
- Soft-delete pattern (never hard-delete)
- Immutable financial data (STI)

---

## Related Documentation

- [Architecture Overview](../02-architecture/system-overview.md) - System-wide architecture
- [STI System](../05-features/sti-system.md) - Single Sales Truth architecture
- [Orders System](../05-features/orders-system.md) - Multi-product orders
- [Sales System](../05-features/sales-system.md) - Single-product sales

---

**This documentation is production-locked. All rules exist for data integrity and operational safety.**

