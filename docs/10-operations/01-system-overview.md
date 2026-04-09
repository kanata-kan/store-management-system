# System Overview

**Document Type:** Operational Runbook  
**Version:** 1.0  
**Status:** Active  
****Date:** 2025-12-27

---

## Purpose

This document provides an operational view of the Store Management System. It describes what is running in production, what components are critical, and what must never be changed without review.

**This is NOT architectural documentation.** This document is for operators, incident responders, and technical owners who need to understand what runs, what breaks, and what to do.

---

## 1. System Purpose (Operational View)

The Store Management System is a retail operations platform that runs 24/7 to support store business operations.

### Business Functions

- **Inventory Management**: Real-time stock tracking, product catalog management, supplier relationships
- **Sales Processing**: Multi-item sales registration with automatic inventory updates
- **Invoicing**: Automatic invoice generation with PDF export and warranty tracking
- **Financial Reporting**: Revenue, profit, and tax calculations with dashboard visualizations
- **User Management**: Role-based access control for store managers and cashiers

### User Roles

- **Managers**: Full system access (products, inventory, sales, finance, users, settings)
- **Cashiers**: Limited access (sales registration, invoice viewing, daily summary)

### Operational Expectations

- **Availability**: System must be accessible during store operating hours
- **Data Integrity**: All sales and inventory changes must be persisted reliably
- **Performance**: Core operations (sales, inventory) must respond within acceptable timeframes
- **Security**: Authentication required for all access; no anonymous operations

---

## 2. Running Components

The system runs on the following infrastructure:

### Vercel (Application Hosting)

- **Type**: Serverless Next.js hosting
- **Function**: Serves the web application and API routes
- **Deployment**: Automatic on Git push or manual via Vercel dashboard
- **Scaling**: Automatic based on traffic
- **Monitoring**: Vercel dashboard provides deployment logs and metrics

### MongoDB Atlas (Database)

- **Type**: Cloud-managed MongoDB cluster
- **Function**: Stores all application data (products, sales, inventory, users, settings)
- **Connection**: Single connection string per environment (`MONGODB_URI`)
- **Backup**: Managed by MongoDB Atlas (configured per cluster)
- **Network Access**: IP whitelist configured per environment

### JWT Authentication

- **Type**: Token-based authentication (no external auth service)
- **Function**: User authentication and authorization
- **Secret**: `JWT_SECRET` environment variable (32+ characters, different per environment)
- **Storage**: Tokens stored in browser cookies
- **Expiration**: Configurable via `JWT_EXPIRES_IN` (default: 1 day)

### Environment Variables

- **Storage**: Vercel environment variables (encrypted)
- **Validation**: Startup-time validation with fail-fast behavior
- **Required**: `MONGODB_URI`, `NODE_ENV`, `JWT_SECRET`, `APP_ENV` (when `NODE_ENV=production`)
- **Optional**: `SKIP_AUTH`, `JWT_EXPIRES_IN`, `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_URL`

---

## 3. Critical Components (Full Outage)

These components cause complete system failure if they fail. Any failure in these components results in the entire system being unavailable.

### Vercel Hosting

- **Failure Impact**: Entire application unavailable (no web access, no API access)
- **Symptoms**: HTTP 5xx errors, deployment failures, timeout errors
- **Recovery**: Vercel automatically retries; manual rollback via Vercel dashboard if needed
- **Monitoring**: Vercel dashboard deployment status

### MongoDB Atlas

- **Failure Impact**: All data operations fail (no reads, no writes, no authentication)
- **Symptoms**: Connection errors, timeout errors, "MongoDB connection error" in logs
- **Recovery**: MongoDB Atlas manages cluster health; check Atlas dashboard for cluster status
- **Monitoring**: MongoDB Atlas dashboard cluster metrics

### JWT_SECRET

- **Failure Impact**: Application will not start (fail-fast validation)
- **Symptoms**: Application exits immediately on startup with validation error
- **Recovery**: Set valid `JWT_SECRET` (32+ characters) in Vercel environment variables
- **Note**: Changing `JWT_SECRET` invalidates all existing user sessions

### MONGODB_URI

- **Failure Impact**: Application will not start (fail-fast validation)
- **Symptoms**: Application exits immediately on startup with validation error
- **Recovery**: Set valid `MONGODB_URI` in Vercel environment variables
- **Note**: Changing `MONGODB_URI` switches database (requires data migration)

### Authentication System

- **Failure Impact**: No user access (all users locked out)
- **Symptoms**: Login failures, token validation errors, authorization failures
- **Recovery**: Check `JWT_SECRET` is valid, verify authentication middleware is functioning
- **Note**: If `SKIP_AUTH=true` is set in production, application will fail-fast (security violation)

---

## 4. Non-Critical Components (Degraded Service)

These components can fail without causing full system outage. The system continues to operate with reduced functionality.

### PDF Generation (External Service)

- **Failure Impact**: Invoice PDF export fails; sales and inventory operations continue normally
- **Symptoms**: PDF export errors, service unavailable errors
- **Recovery**: Check PDF service health, verify PDF_SERVICE_URL environment variable, check service logs
- **Workaround**: Users can continue sales/inventory operations; PDF export can be retried later

### Excel Export (ExcelJS)

- **Failure Impact**: Excel export feature fails; core operations continue normally
- **Symptoms**: Excel export errors, file generation failures
- **Recovery**: Check ExcelJS dependencies, verify file system permissions (if applicable)
- **Workaround**: Users can continue all operations; exports can be retried later

### Dashboard Charts/Statistics (Recharts)

- **Failure Impact**: Dashboard visualizations fail; data entry and management continue normally
- **Symptoms**: Chart rendering errors, statistics calculation errors
- **Recovery**: Check Recharts dependencies, verify data format, check browser console
- **Workaround**: Users can access all management pages directly; dashboard is informational only

### Optional Environment Variables

- **NEXT_PUBLIC_API_URL**: Auto-detected from request headers if missing
- **NEXT_PUBLIC_APP_URL**: Auto-detected by Vercel in production if missing
- **Failure Impact**: None (auto-detection handles missing values)
- **Recovery**: Not required (optional variables)

---

## 5. Environment Summary

The system operates in three distinct environments:

### Development (Local)

- **Purpose**: Local development and testing
- **Hosting**: Developer machines (localhost)
- **Database**: Local MongoDB or MongoDB Atlas development cluster
- **Configuration**: Local `.env` file
- **Authentication**: `SKIP_AUTH=true` allowed (development only)
- **Validation**: Basic validation (no production safety checks)
- **Access**: Developer machines only

### Staging

- **Purpose**: Pre-production testing and validation
- **Hosting**: Vercel staging project (`[project-name]-staging.vercel.app`)
- **Database**: MongoDB Atlas staging cluster (separate from production)
- **Configuration**: Vercel environment variables
- **Environment Variables**:
  - `NODE_ENV=production`
  - `APP_ENV=staging`
  - `SKIP_AUTH=false` (required)
  - `JWT_SECRET` (strong, 32+ characters)
  - `MONGODB_URI` (staging cluster)
- **Validation**: Full validation (production safety checks enforced)
- **Access**: Internal team and stakeholders

### Production

- **Purpose**: Live system for end users
- **Hosting**: Vercel production project (`[project-name].vercel.app`)
- **Database**: MongoDB Atlas production cluster (separate from staging)
- **Configuration**: Vercel environment variables
- **Environment Variables**:
  - `NODE_ENV=production`
  - `APP_ENV=production`
  - `SKIP_AUTH=false` (required, fail-fast if enabled)
  - `JWT_SECRET` (strong, 32+ characters, different from staging)
  - `MONGODB_URI` (production cluster)
- **Validation**: Strictest validation (all production safety checks enforced)
- **Access**: Public (with authentication)

---

## 6. Things That Must NEVER Be Changed Without Review

These changes require explicit review and coordination. Changing them without proper process can cause system outages, security violations, or data loss.

### Critical Security Violations

**NODE_ENV=production + SKIP_AUTH=true**

- **Impact**: Application will fail-fast (will not start)
- **Reason**: Critical security violation (disabling authentication in production)
- **Review Required**: Yes (architectural review)
- **Process**: Never allow this combination; application enforces fail-fast validation

### Database Connection

**MONGODB_URI**

- **Impact**: Application will fail-fast if invalid; switches database if changed
- **Reason**: All data operations depend on this connection
- **Review Required**: Yes (coordination with database team)
- **Process**: 
  - Verify new connection string is valid
  - Coordinate database migration if switching clusters
  - Test in staging first
  - Update network access whitelist if needed

### Authentication Secret

**JWT_SECRET**

- **Impact**: Invalidates all existing user sessions; application fails-fast if invalid
- **Reason**: All authentication tokens are signed with this secret
- **Review Required**: Yes (security review)
- **Process**:
  - Generate new secret: `openssl rand -base64 32`
  - Coordinate session invalidation (users must re-login)
  - Test in staging first
  - Update in production during low-traffic period

### Business Environment Logic

**APP_ENV**

- **Impact**: Application will fail-fast if missing when `NODE_ENV=production`; affects business logic routing
- **Reason**: Determines staging vs production behavior
- **Review Required**: Yes (deployment review)
- **Process**:
  - Verify correct value (`staging` or `production`)
  - Never change without deployment coordination
  - Test in staging first

### Database Network Access

**MongoDB Atlas IP Whitelist**

- **Impact**: Can block all database access if misconfigured
- **Reason**: Network access controls database connectivity
- **Review Required**: Yes (infrastructure review)
- **Process**:
  - Verify Vercel IP ranges are whitelisted
  - Test connection after changes
  - Never restrict without verifying access
  - Temporary `0.0.0.0/0` allowed only for initial setup/staging

### Production Database

**Schema Changes, Migrations, Seed Scripts**

- **Impact**: Can cause data loss, corruption, or application errors
- **Reason**: Production data is live and critical
- **Review Required**: Yes (database review, architectural review)
- **Process**:
  - Test all migrations in staging first
  - Verify migration scripts are safe (no data loss)
  - Never run seed scripts in production after initial setup
  - Coordinate with development team
  - Backup database before changes

---

## Operational Checklist

When responding to incidents or making changes:

1. **Identify Component**: Is it critical or non-critical?
2. **Check Environment**: Which environment is affected? (dev/staging/production)
3. **Verify Configuration**: Are environment variables correct?
4. **Check Dependencies**: Is the component's dependency available?
5. **Review Logs**: Check Vercel deployment logs and MongoDB Atlas logs
6. **Coordinate Changes**: Never change critical components without review

---

## Related Documentation

- [Deployment Strategy](../08-deployment/DEPLOYMENT_STRATEGY.md) - Deployment process and infrastructure
- [Environment Variables Reference](../../ENV_REFERENCE.md) - Complete ENV variable documentation
- [Architecture Documentation](../../ARCHITECTURE.md) - System architecture (for developers)

---

**Document Version:** 1.0  
**Status:** Active  
**Last Updated:** 2025-12-27


