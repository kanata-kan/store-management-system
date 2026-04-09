# Environment-Based Database Separation

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Purpose

This document explains **why** and **how** the system uses two databases (`prod_db` and `test_db`) within a single MongoDB cluster, and how this separation is enforced at the code level.

---

## The Problem We Solve

### Without Separation

- Developers accidentally modify production data during testing
- Production data exposed to development scripts
- No clear boundary between production and development
- Risk of data corruption or loss

### With Separation

- **Physical isolation:** Production data cannot be accessed in development
- **Code-level enforcement:** Application prevents accidental production access
- **Clear boundaries:** Explicit rules about what can be modified
- **Cost-effective:** Single cluster, multiple databases

---

## How It Works

### Database Selection Logic

**Location:** `lib/db/connect.js`

```javascript
function getDatabaseName() {
  const nodeEnv = process.env.NODE_ENV;
  
  if (nodeEnv === "production") {
    return "prod_db";
  }
  
  return "test_db";
}
```

**Rules:**
- `NODE_ENV === "production"` → `prod_db`
- `NODE_ENV !== "production"` → `test_db` (development, test, or any other value)

### Connection URI Construction

**Process:**
1. Read `MONGODB_URI` from environment
2. Parse URI to extract base connection string
3. Replace database name with environment-appropriate database
4. Connect using modified URI

**Example:**
```
Input:  mongodb+srv://user:pass@cluster.mongodb.net/any_db?retryWrites=true&w=majority
Output (production): mongodb+srv://user:pass@cluster.mongodb.net/prod_db?retryWrites=true&w=majority
Output (development): mongodb+srv://user:pass@cluster.mongodb.net/test_db?retryWrites=true&w=majority
```

**Why replace database name?**
- `MONGODB_URI` may contain any database name (or none)
- System automatically selects correct database based on environment
- No manual configuration needed per environment

---

## Safety Mechanisms

### 1. Code-Level Safety Check

**Location:** `lib/db/connect.js`

```javascript
// Safety check: Log database selection for transparency
if (dbName === "prod_db" && nodeEnv !== "production") {
  console.error("❌ CRITICAL: Attempting to access production database in non-production environment!");
  throw new Error("Database safety violation: Production database can only be accessed when NODE_ENV=production");
}
```

**What it does:**
- Detects attempts to access `prod_db` when `NODE_ENV !== "production"`
- Throws error immediately (fail-fast)
- Prevents connection to production database

**Why this works:**
- Check happens before connection is established
- No way to bypass without modifying code
- Clear error message for debugging

### 2. Service-Level Safety Guards

**Location:** `lib/utils/safetyGuards.js`

**Purpose:** Prevent destructive operations in production.

**Protected Operations:**
- `deleteUser()` - User deletion
- `deleteProduct()` - Product deletion
- `deleteBrand()` - Brand deletion
- `deleteCategory()` - Category deletion
- `deleteSubCategory()` - Subcategory deletion
- `deleteSupplier()` - Supplier deletion

**Implementation:**
```javascript
function preventDestructiveOperationInProduction() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Destructive operation blocked in production environment");
  }
}
```

**Why this exists:**
- Even if database connection is correct, destructive operations should be blocked
- Defense in depth: multiple layers of protection
- Prevents accidental data loss

### 3. Environment Variable Validation

**Location:** `lib/config/env.js`

**What it does:**
- Validates required environment variables on startup
- Ensures `MONGODB_URI` is set
- Validates `NODE_ENV` if provided

**Why this matters:**
- Fail-fast if configuration is incorrect
- Clear error messages for missing variables
- Prevents runtime errors

---

## MongoDB Atlas Configuration

### Cluster Setup

**Tier:** FLEX (Flexible)

**Why FLEX tier?**
- Supports multiple databases in single cluster
- Cost-effective for development/production separation
- No need for separate clusters

**Limitations:**
- No direct database rename operation
- No snapshot restore overwrite allowed
- Must use `mongodump`/`mongorestore` for cloning

### Database Creation

**Production Database (`prod_db`):**
- Created manually in MongoDB Atlas
- Used only when `NODE_ENV=production`
- Protected by code-level checks

**Test Database (`test_db`):**
- Created manually in MongoDB Atlas
- Used for all non-production environments
- Can be dropped and recreated safely

**Why manual creation?**
- Ensures databases exist before application starts
- Prevents connection errors
- Allows pre-configuration (indexes, initial data)

---

## Environment Variable Setup

### Required Variables

```env
# MongoDB Connection
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/any_db?retryWrites=true&w=majority

# Environment (determines database selection)
NODE_ENV=production  # or "development", "test", etc.
```

### Important Notes

1. **Database name in `MONGODB_URI` is ignored**
   - System replaces it with `prod_db` or `test_db`
   - You can use any database name (or none) in the URI

2. **`NODE_ENV` must be set correctly**
   - `production` → `prod_db`
   - Anything else → `test_db`

3. **Vercel Production Deployment**
   - Vercel sets `NODE_ENV=production` automatically
   - No manual configuration needed
   - System will connect to `prod_db`

---

## Common Scenarios

### Scenario 1: Local Development

**Setup:**
```env
NODE_ENV=development
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/test_db?retryWrites=true&w=majority
```

**Result:**
- Connects to `test_db`
- Can modify data safely
- Production data is not accessible

### Scenario 2: Production Deployment (Vercel)

**Setup:**
```env
NODE_ENV=production  # Set automatically by Vercel
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/prod_db?retryWrites=true&w=majority
```

**Result:**
- Connects to `prod_db`
- Production data is accessible
- Destructive operations are blocked

### Scenario 3: Local Testing with Production Data

**Setup:**
```env
NODE_ENV=development
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/prod_db?retryWrites=true&w=majority
```

**Result:**
- ❌ **BLOCKED** by safety check
- Error: "Database safety violation: Production database can only be accessed when NODE_ENV=production"
- Prevents accidental production access

**Why this is blocked:**
- Prevents accidental modification of production data
- Forces explicit decision to access production
- Requires setting `NODE_ENV=production` (which triggers other safety checks)

### Scenario 4: Cloning Production to Test

**Process:**
1. Use clone script: `scripts/clone-prod-to-test.js`
2. Script runs in `NODE_ENV=development`
3. Script uses `mongodump` to read from `prod_db` (read-only)
4. Script uses `mongorestore` to write to `test_db`
5. Production database is never modified

**Why this works:**
- Clone script uses MongoDB Database Tools (not application code)
- `mongodump` is read-only operation
- Application safety checks don't apply to external tools
- Script has its own safety checks (see [05_CLONE_PROD_TO_TEST.md](./05_CLONE_PROD_TO_TEST.md))

---

## Hidden Risks & Mitigations

### Risk 1: `npm start` Local = `prod_db`

**Problem:**
- If `NODE_ENV=production` is set locally, `npm start` will connect to `prod_db`
- Developer might accidentally modify production data

**Mitigation:**
- Code-level safety check prevents this
- Service-level guards block destructive operations
- Clear logging shows which database is being used

**Best Practice:**
- Use `npm run dev` for local development (always uses `test_db`)
- Only use `npm start` for production simulation (with caution)

### Risk 2: Vercel = `prod_db` (but check `.env.production.local`)

**Problem:**
- If `.env.production.local` overrides `NODE_ENV=development`, Vercel might use `test_db`

**Mitigation:**
- Vercel sets `NODE_ENV=production` automatically
- Don't override `NODE_ENV` in `.env.production.local`
- System logs database selection on startup

**Best Practice:**
- Never override `NODE_ENV` in production environment files
- Verify database selection in production logs

### Risk 3: Dangerous Scripts

**Problem:**
- Scripts like `deleteMany({})` or `dropDatabase()` are dangerous
- Could accidentally run in production

**Mitigation:**
- Service-level guards block destructive operations in production
- Scripts should check `NODE_ENV` before running
- Use confirmation variables for dangerous operations

**Best Practice:**
- Never write scripts that modify production data
- Always add safety checks to destructive operations
- Use confirmation variables for one-time operations

---

## Troubleshooting

### Issue: Wrong Database Selected

**Symptoms:**
- Application connects to wrong database
- Data appears in unexpected database

**Diagnosis:**
1. Check `NODE_ENV` value: `echo $NODE_ENV`
2. Check application logs for database selection message
3. Verify `MONGODB_URI` is correct

**Solution:**
- Set `NODE_ENV` correctly
- Restart application
- Verify connection in logs

### Issue: Production Access Blocked in Development

**Symptoms:**
- Error: "Database safety violation: Production database can only be accessed when NODE_ENV=production"

**Diagnosis:**
- Safety check is working correctly
- Attempting to access `prod_db` when `NODE_ENV !== "production"`

**Solution:**
- This is **expected behavior** (safety feature)
- Use clone script to copy production data to test database
- Don't try to bypass safety checks

### Issue: Connection Fails

**Symptoms:**
- MongoDB connection error
- Application fails to start

**Diagnosis:**
1. Check `MONGODB_URI` is valid
2. Check IP whitelist in MongoDB Atlas
3. Check username/password are correct
4. Verify database exists in cluster

**Solution:**
- Fix `MONGODB_URI`
- Add IP address to MongoDB Atlas whitelist
- Verify credentials
- Create database in MongoDB Atlas if missing

---

## Best Practices

### For Developers

1. **Always use `npm run dev` for local development**
   - Ensures `NODE_ENV=development`
   - Connects to `test_db` automatically
   - Safe for experimentation

2. **Never set `NODE_ENV=production` locally**
   - Prevents accidental production access
   - Use clone script if you need production data

3. **Check logs on startup**
   - Verify database selection
   - Confirm correct environment

4. **Use test database for all development**
   - Can be dropped and recreated
   - No risk to production data

### For Operations

1. **Verify `NODE_ENV=production` in production**
   - Check Vercel environment variables
   - Verify in application logs

2. **Monitor database selection logs**
   - Ensure correct database is used
   - Alert on unexpected selections

3. **Never override `NODE_ENV` in production**
   - Vercel sets it automatically
   - Don't override in `.env.production.local`

---

## Related Documentation

- [00_OVERVIEW.md](./00_OVERVIEW.md) - High-level overview
- [03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md) - Sacred rules for prod_db
- [05_CLONE_PROD_TO_TEST.md](./05_CLONE_PROD_TO_TEST.md) - How to clone production data
- [06_WHAT_NOT_TO_DO.md](./06_WHAT_NOT_TO_DO.md) - Forbidden operations

---

**This separation is non-negotiable. It exists for data integrity and operational safety.**

