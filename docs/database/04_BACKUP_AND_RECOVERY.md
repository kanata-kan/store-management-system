# Backup and Recovery

**Last Updated:** 2025-01-05  
**Status:** Production Locked  
**Version:** 1.0

---

## Purpose

This document defines backup strategies and recovery procedures for the production database. It explains **why** backups are critical and **how** to recover from data loss or corruption.

---

## Why Backups Matter

### Business Impact

- **Data Loss:** Can result in financial reporting errors, legal compliance issues, and loss of customer trust
- **Data Corruption:** Can cause incorrect statistics, broken reports, and system instability
- **Accidental Deletion:** Can result in permanent loss of business data

### Legal & Compliance

- **Audit Requirements:** Financial data must be recoverable for audit purposes
- **Data Retention:** Legal requirements may mandate data retention periods
- **Compliance:** Industry regulations may require backup and recovery procedures

---

## Backup Strategy

### MongoDB Atlas Automated Backups

**Recommended Approach:** Use MongoDB Atlas automated backups.

**Configuration:**
- **Frequency:** Continuous (point-in-time recovery)
- **Retention:** 7 days (configurable)
- **Storage:** Atlas-managed storage

**Why this is recommended:**
- Zero maintenance required
- Point-in-time recovery available
- Automatic and reliable
- Integrated with Atlas dashboard

**How to enable:**
1. Open MongoDB Atlas dashboard
2. Navigate to cluster settings
3. Enable "Backup" feature
4. Configure retention period

### Manual Backups (mongodump)

**When to use:**
- Before major migrations
- Before running dangerous scripts
- For long-term archival
- For cross-cluster migration

**Command:**
```bash
mongodump \
  --uri="mongodb+srv://user:pass@cluster.mongodb.net/prod_db?retryWrites=true&w=majority" \
  --out=./backup-$(date +%Y%m%d)
```

**Why use mongodump:**
- Full database backup
- Preserves indexes
- Can be restored to any MongoDB instance
- Portable format

**Best Practices:**
- Store backups in secure location
- Encrypt backups if containing sensitive data
- Test restore procedures regularly
- Document backup locations

---

## Recovery Procedures

### Point-in-Time Recovery (Atlas)

**When to use:**
- Data corruption detected
- Accidental deletion
- Need to restore to specific time

**Process:**
1. Open MongoDB Atlas dashboard
2. Navigate to cluster → Backup
3. Select point in time
4. Create restore job
5. Restore to new cluster or existing cluster

**Why this works:**
- Continuous backup enables point-in-time recovery
- No data loss (within retention period)
- Automated process

### Manual Restore (mongorestore)

**When to use:**
- Restoring from mongodump backup
- Cross-cluster migration
- Test database restoration

**Command:**
```bash
mongorestore \
  --uri="mongodb+srv://user:pass@cluster.mongodb.net/prod_db?retryWrites=true&w=majority" \
  --drop \
  ./backup-20250105/prod_db
```

**⚠️ Warning:**
- `--drop` flag deletes existing collections before restore
- Only use in test database or after approval for production
- Verify backup before restoring

**Why use mongorestore:**
- Restores from mongodump format
- Preserves indexes
- Can restore specific collections
- Cross-platform compatible

---

## Recovery Scenarios

### Scenario 1: Data Corruption

**Symptoms:**
- Reconciliation checks fail
- Statistics show incorrect values
- Financial reports don't match

**Recovery Process:**
1. **Identify corruption:**
   - Run reconciliation: `/api/admin/reconciliation`
   - Check health report: `/api/system/health`
   - Review error logs

2. **Assess impact:**
   - Determine scope of corruption
   - Identify affected collections
   - Estimate data loss

3. **Recovery:**
   - Restore from backup (point-in-time or manual)
   - Re-run reconciliation to fix inconsistencies
   - Verify data integrity

4. **Prevention:**
   - Review what caused corruption
   - Update safety guards
   - Document lessons learned

### Scenario 2: Accidental Deletion

**Symptoms:**
- Collections missing
- Records deleted
- Data not found

**Recovery Process:**
1. **Stop operations:**
   - Prevent further data loss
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

### Scenario 3: Schema Corruption

**Symptoms:**
- Indexes missing
- Collections not accessible
- Query errors

**Recovery Process:**
1. **Identify issue:**
   - Check index health
   - Review collection structure
   - Test queries

2. **Recovery:**
   - Restore from backup
   - Rebuild indexes if needed
   - Verify schema integrity

3. **Prevention:**
   - Use migrations for schema changes
   - Test migrations in test database first
   - Document schema changes

---

## Backup Verification

### Regular Testing

**Rule:** Test restore procedures regularly.

**Frequency:**
- Monthly (recommended)
- Before major migrations
- After backup system changes

**Process:**
1. Create test database
2. Restore backup to test database
3. Verify data integrity
4. Test application against restored data
5. Document results

**Why this matters:**
- Ensures backups are working
- Verifies restore procedures
- Identifies issues before they're needed

### Backup Integrity Checks

**What to check:**
- Backup file size (not zero or suspiciously small)
- Backup completion (no errors in logs)
- Backup date (recent and expected)
- Backup location (accessible and secure)

**How to verify:**
```bash
# Check backup directory
ls -lh ./backup-20250105/

# Verify backup contents
mongorestore --dry-run --uri="..." ./backup-20250105/prod_db
```

---

## Backup Retention Policy

### Production Backups

**Retention Period:** 7 days (configurable in Atlas)

**Why 7 days:**
- Balances storage cost with recovery needs
- Most issues are detected within 7 days
- Point-in-time recovery available within retention

**Long-term Archival:**
- Monthly full backups for long-term storage
- Store in separate location (S3, etc.)
- Encrypt if containing sensitive data

### Test Database Backups

**Retention Period:** 3 days (or as needed)

**Why shorter:**
- Test database can be recreated
- Lower priority than production
- Reduces storage costs

---

## Disaster Recovery

### Complete Cluster Failure

**Scenario:** MongoDB Atlas cluster is unavailable or corrupted.

**Recovery Process:**
1. **Assess situation:**
   - Determine cause of failure
   - Check Atlas status page
   - Contact MongoDB support

2. **Recovery:**
   - Restore from latest backup
   - Create new cluster if needed
   - Restore data to new cluster
   - Update connection strings

3. **Verification:**
   - Test application connectivity
   - Verify data integrity
   - Run reconciliation checks

### Data Center Failure

**Scenario:** MongoDB Atlas data center is unavailable.

**Recovery Process:**
1. **Failover:**
   - Atlas may automatically failover to secondary region
   - Check cluster status
   - Verify connectivity

2. **Manual Recovery:**
   - If automatic failover fails, restore from backup
   - Create cluster in different region
   - Restore data
   - Update connection strings

---

## Best Practices

### For Operations

1. **Enable automated backups:**
   - Use MongoDB Atlas automated backups
   - Configure appropriate retention
   - Monitor backup status

2. **Test restore procedures:**
   - Test monthly
   - Document results
   - Update procedures as needed

3. **Monitor backup health:**
   - Check backup completion
   - Verify backup size
   - Review backup logs

4. **Document backup locations:**
   - Keep backup locations documented
   - Ensure backups are accessible
   - Secure backup access

### For Developers

1. **Backup before major changes:**
   - Before migrations
   - Before running dangerous scripts
   - Before schema changes

2. **Test in test database first:**
   - Always test changes in test database
   - Verify backup/restore procedures
   - Document any issues

3. **Use transactions:**
   - Ensure atomicity
   - Enable rollback on failure
   - Prevent partial writes

---

## Related Documentation

- [03_PRODUCTION_RULES.md](./03_PRODUCTION_RULES.md) - Production database rules
- [05_CLONE_PROD_TO_TEST.md](./05_CLONE_PROD_TO_TEST.md) - Cloning production data
- [06_WHAT_NOT_TO_DO.md](./06_WHAT_NOT_TO_DO.md) - Forbidden operations

---

**Backups are not optional. They are a critical component of data protection and business continuity.**

