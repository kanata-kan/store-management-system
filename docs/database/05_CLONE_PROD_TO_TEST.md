# Clone Production to Test Database

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Purpose

This document explains how to safely clone production data (`prod_db`) into the test database (`test_db`) for debugging, testing, or development purposes. This operation is **READ-ONLY** for production and **DESTRUCTIVE** for test database.

---

## When to Use This

### Valid Use Cases

1. **Debugging Production Issues:**
   - Reproduce production bugs locally
   - Test fixes against real production data structure
   - Investigate data inconsistencies

2. **Testing with Real Data:**
   - Test new features with production-like data
   - Verify performance with realistic data volumes
   - Validate queries against production data structure

3. **Emergency Data Recovery:**
   - Recover test database from production
   - Restore test database after corruption
   - Rebuild test database from production

### When NOT to Use This

- ❌ Regular development workflow (use seed data instead)
- ❌ Testing new features (use test data)
- ❌ Performance testing (use generated test data)
- ❌ Training or demos (use anonymized data)

---

## How It Works

### Process Overview

```
1. Safety Checks
   ↓
2. Dump prod_db (READ-ONLY)
   ↓
3. Restore to test_db (DROPS existing data)
   ↓
4. Verify restoration
   ↓
5. Cleanup temporary files
```

### Key Principles

1. **Production is READ-ONLY:**
   - `mongodump` only reads from `prod_db`
   - No modifications to production data
   - Safe operation

2. **Test Database is DESTRUCTIVE:**
   - `mongorestore` uses `--drop` flag
   - All existing data in `test_db` is deleted
   - Cannot be undone

3. **Namespace Remapping:**
   - `--nsFrom="prod_db.*"`
   - `--nsTo="test_db.*"`
   - Preserves collection names

---

## Prerequisites

### 1. MongoDB Database Tools

**Installation:**

**Windows:**
```bash
# Download from: https://www.mongodb.com/try/download/database-tools
# Install and add to PATH
```

**macOS:**
```bash
brew install mongodb-database-tools
```

**Linux:**
```bash
# Ubuntu/Debian
wget https://fastdl.mongodb.org/tools/db/mongodb-database-tools-ubuntu2004-x86_64-100.9.4.tgz
tar -xzf mongodb-database-tools-*.tgz
export PATH=$PATH:$(pwd)/mongodb-database-tools-*/bin
```

**Verification:**
```bash
mongodump --version
mongorestore --version
```

### 2. Environment Variables

**Required in `.env`:**
```env
NODE_ENV=development
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/prod_db?retryWrites=true&w=majority
```

**Note:** Database name in `MONGODB_URI` is ignored. System uses it to connect to cluster.

### 3. Safety Confirmation

**Required:** `CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING`

**Why this exists:**
- Prevents accidental execution
- Forces explicit confirmation
- Documents operator intent

---

## Usage

### Command

**Linux/macOS:**
```bash
CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING node --require dotenv/config scripts/clone-prod-to-test.js
```

**Windows (PowerShell):**
```powershell
$env:CONFIRM_CLONE="YES_I_KNOW_WHAT_I_AM_DOING"; node --require dotenv/config scripts/clone-prod-to-test.js
```

**Windows (CMD):**
```cmd
set CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING && node --require dotenv/config scripts/clone-prod-to-test.js
```

### What Happens

1. **Safety Checks:**
   - Verifies `NODE_ENV=development`
   - Checks `CONFIRM_CLONE` variable
   - Validates `MONGODB_URI`

2. **Warning Display:**
   - Shows what will happen
   - Waits 10 seconds
   - Can be cancelled with Ctrl+C

3. **Dump Production:**
   - Uses `mongodump` to read from `prod_db`
   - Creates temporary dump files
   - No modifications to production

4. **Restore to Test:**
   - Uses `mongorestore` with `--drop` flag
   - Deletes all existing data in `test_db`
   - Restores from dump files
   - Uses namespace remapping

5. **Verification:**
   - Checks dump directory exists
   - Verifies restoration completed

6. **Cleanup:**
   - Removes temporary dump files
   - Cleans up `.clone-temp` directory

---

## Safety Features

### 1. Environment Check

**Rule:** Script only runs when `NODE_ENV=development`.

**Why:**
- Prevents accidental execution in production
- Ensures test database is target
- Enforces development environment

### 2. Explicit Confirmation

**Rule:** Requires `CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING`.

**Why:**
- Prevents accidental execution
- Forces operator to acknowledge risk
- Documents intent

### 3. Production Protection

**Rule:** Production database is never modified.

**How:**
- `mongodump` is read-only operation
- No write operations to `prod_db`
- Script uses MongoDB Database Tools (not application code)

### 4. Warning Delay

**Rule:** 10-second delay before execution.

**Why:**
- Gives operator time to cancel
- Displays clear warning
- Prevents accidental execution

---

## Troubleshooting

### Issue: Confirmation Not Set

**Error:**
```
❌ CONFIRMATION REQUIRED
This script requires explicit confirmation!
```

**Solution:**
```bash
CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING node --require dotenv/config scripts/clone-prod-to-test.js
```

### Issue: NODE_ENV Not Development

**Error:**
```
❌ CRITICAL SAFETY CHECK FAILED
NODE_ENV must be 'development' to run this script!
```

**Solution:**
```bash
# Set NODE_ENV in .env
echo "NODE_ENV=development" >> .env
```

### Issue: mongodump Not Found

**Error:**
```
Command execution failed: mongodump not found
```

**Solution:**
- Install MongoDB Database Tools
- Add to PATH
- Verify installation: `mongodump --version`

### Issue: Connection Failed

**Error:**
```
Failed to connect to MongoDB
```

**Solution:**
- Check `MONGODB_URI` is correct
- Verify IP whitelist in MongoDB Atlas
- Check username/password
- Verify cluster is accessible

---

## Best Practices

### Before Cloning

1. **Backup test database (if needed):**
   ```bash
   mongodump --uri="..." --out=./backup-test-$(date +%Y%m%d)
   ```

2. **Verify prerequisites:**
   - MongoDB Database Tools installed
   - Environment variables set
   - Confirmation variable ready

3. **Review what will happen:**
   - Understand that `test_db` will be dropped
   - Know that production is read-only
   - Be prepared for 10-second delay

### After Cloning

1. **Verify data:**
   - Check collections exist
   - Verify record counts
   - Test application connectivity

2. **Test application:**
   - Run application against test database
   - Verify features work correctly
   - Check for data issues

3. **Clean up:**
   - Remove temporary dump files (if script didn't)
   - Document what was cloned
   - Note any issues encountered

---

## Technical Details

### Namespace Remapping

**How it works:**
```bash
--nsFrom="prod_db.*"
--nsTo="test_db.*"
```

**What it does:**
- Maps collections from `prod_db` to `test_db`
- Preserves collection names
- Only changes database name

**Example:**
```
prod_db.users → test_db.users
prod_db.products → test_db.products
prod_db.sales → test_db.sales
```

### Index Preservation

**How it works:**
- `mongodump` preserves indexes
- `mongorestore` restores indexes automatically
- No manual index creation needed

**Why this matters:**
- Ensures query performance
- Maintains data integrity
- Preserves unique constraints

### Temporary Files

**Location:** `.clone-temp/` (project root)

**Contents:**
- Dump files from `mongodump`
- Organized by database name
- Removed after restoration

**Why temporary:**
- Reduces disk usage
- Prevents accidental reuse
- Keeps project clean

---

## Related Documentation

- [02_ENVIRONMENT_SEPARATION.md](./02_ENVIRONMENT_SEPARATION.md) - Database separation
- [03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md) - Production database rules
- [04_BACKUP_AND_RECOVERY.md](./04_BACKUP_AND_RECOVERY.md) - Backup strategies

---

**This operation is for EMERGENCY/DEBUGGING only. Use with caution.**

