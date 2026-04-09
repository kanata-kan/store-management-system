# Security Boundaries

**Document Type:** Security Runbook  
**Version:** 1.0  
**Status:** Active  
****Date:** 2025-12-27

---

## Purpose

This document defines security boundaries and non-negotiable security rules for the Store Management System. These boundaries must never be violated, and these rules must never be changed without explicit security review.

**This is NOT architectural documentation.** This document is for operators and technical owners who need to understand what security rules are absolute and what boundaries must be maintained.

---

## 1. What Security Means in Operational Terms

Security in operational terms means:

### System Protection

- **Unauthorized Access Prevention**: Only authenticated users can access the system
- **Role-Based Access Control**: Users can only access features appropriate to their role
- **Data Protection**: Sensitive data (sales, inventory, financial) is protected from unauthorized access
- **Credential Security**: Authentication secrets and database credentials are protected

### Operational Security

- **Environment Isolation**: Production data is isolated from development and staging
- **Configuration Security**: Security-critical configuration cannot be bypassed or disabled
- **Network Security**: Database access is restricted to authorized sources only
- **Audit Trail**: Security-relevant actions are logged and traceable

### Security Violations

A security violation occurs when:

- **Authentication is bypassed**: Users can access the system without authentication
- **Authorization is bypassed**: Users can access features they shouldn't have access to
- **Credentials are exposed**: Secrets or passwords are exposed or accessible
- **Environment boundaries are violated**: Production data is accessible from non-production environments
- **Network security is compromised**: Database access is open to unauthorized sources

---

## 2. Non-Negotiable Security Rules

These rules are absolute and must NEVER be violated. Violating these rules will cause the application to fail-fast (refuse to start).

### Rule 1: Authentication Cannot Be Disabled in Production

**Rule:** `SKIP_AUTH=true` is NEVER allowed when `NODE_ENV=production`

**Enforcement:** Application fails-fast (refuses to start) if this combination is detected

**Consequence:** Application will not start. This is a critical security violation.

**Allowed Only:** Development environment (`NODE_ENV=development`)

**Why:** Disabling authentication in production would allow anyone to access the system without credentials, exposing all data and functionality.

**Who Can Change:** No one. This rule is enforced by application code and cannot be bypassed.

### Rule 2: JWT Secret Must Be Strong in Production

**Rule:** `JWT_SECRET` must be at least 32 characters long and cannot be the default value in production

**Enforcement:** Application fails-fast if:
- `JWT_SECRET` is missing or empty
- `JWT_SECRET` is less than 32 characters
- `JWT_SECRET` is the default value (`your-secret-key-change-in-production`) when `NODE_ENV=production`

**Consequence:** Application will not start. Weak secrets allow token forgery.

**Allowed Only:** Strong random secrets (32+ characters, generated with `openssl rand -base64 32`)

**Why:** Weak or default secrets allow attackers to forge authentication tokens, bypassing authentication entirely.

**Who Can Change:** Technical owner only, with security review. Must coordinate session invalidation.

### Rule 3: Environment Credentials Must Be Unique

**Rule:** Each environment (development, staging, production) must use different credentials

**Enforcement:** Manual process (not automated, but mandatory)

**Required Separation:**
- Different `MONGODB_URI` for each environment
- Different `JWT_SECRET` for each environment
- Different MongoDB Atlas users for each environment

**Consequence:** Violating this rule risks:
- Production data exposure to non-production environments
- Staging changes affecting production
- Credential compromise affecting multiple environments

**Why:** Shared credentials create a single point of failure. If one environment is compromised, all environments are at risk.

**Who Can Change:** Technical owner only, with security review. Must verify environment isolation.

### Rule 4: Production Database Access Must Be Restricted

**Rule:** MongoDB Atlas network access for production must be restricted to authorized IP ranges

**Enforcement:** Manual configuration in MongoDB Atlas (not automated, but mandatory)

**Allowed Temporarily:** `0.0.0.0/0` (allow from anywhere) only for:
- Initial setup
- Staging environment

**Required for Production:** IP whitelist restricted to:
- Vercel IP ranges (if known)
- Specific authorized IP addresses
- Never `0.0.0.0/0` in production

**Consequence:** Open network access (`0.0.0.0/0`) in production allows anyone on the internet to attempt database access.

**Why:** Unrestricted database access allows attackers to attempt brute-force attacks, credential theft, or direct database access.

**Who Can Change:** Technical owner only, with security review. Must verify IP whitelist is correct.

### Rule 5: Production Seeding Must Be One-Time Only

**Rule:** Seed scripts must never be run in production after initial setup

**Enforcement:** Manual process (not automated, but mandatory)

**Allowed:** One-time initial setup only (e.g., creating first manager user)

**Forbidden:** Re-running seed scripts in production after initial setup

**Consequence:** Re-running seed scripts can:
- Overwrite production data
- Create duplicate or test data in production
- Corrupt production database

**Why:** Seed scripts are designed for development and testing. Running them in production risks data loss or corruption.

**Who Can Change:** No one. This is a policy rule, not a technical rule. Violations require immediate review.

---

## 3. Environment-Level Security Boundaries

Each environment has distinct security boundaries that must be maintained.

### Development Environment

**Security Level:** Lowest (development only)

**Authentication:**
- `SKIP_AUTH=true` is allowed (development convenience)
- `JWT_SECRET` can be default value (development only)
- Authentication can be bypassed for testing

**Database:**
- Can use local MongoDB or MongoDB Atlas development cluster
- Network access can be unrestricted (`0.0.0.0/0`)
- Test data is acceptable

**Credentials:**
- Can use weak or default secrets
- Can share credentials with other developers (if needed)
- No production data

**Boundary:** Development environment must NEVER access production data or credentials.

### Staging Environment

**Security Level:** Medium (pre-production testing)

**Authentication:**
- `SKIP_AUTH=false` is REQUIRED (authentication must be enabled)
- `JWT_SECRET` must be strong (32+ characters, not default)
- Authentication cannot be bypassed

**Database:**
- Must use MongoDB Atlas staging cluster (separate from production)
- Network access can be unrestricted (`0.0.0.0/0`) temporarily
- Test data is acceptable

**Credentials:**
- Must use strong secrets (different from production)
- Must use different MongoDB credentials than production
- No production data

**Boundary:** Staging environment must NEVER access production data or use production credentials.

### Production Environment

**Security Level:** Highest (live system)

**Authentication:**
- `SKIP_AUTH=false` is REQUIRED (authentication must be enabled)
- `JWT_SECRET` must be strong (32+ characters, not default, different from staging)
- Authentication cannot be bypassed (fail-fast if attempted)

**Database:**
- Must use MongoDB Atlas production cluster (separate from staging)
- Network access MUST be restricted (IP whitelist, never `0.0.0.0/0`)
- Only production data

**Credentials:**
- Must use strong secrets (different from staging and development)
- Must use different MongoDB credentials than staging
- Must never be shared with non-production environments

**Boundary:** Production environment must NEVER share credentials or data with non-production environments.

### Environment Isolation Rules

**Rule 1:** Production credentials must never be used in non-production environments

**Rule 2:** Non-production environments must never access production data

**Rule 3:** Production environment must never use non-production credentials

**Rule 4:** Environment variables must be set per environment (no sharing)

**Consequence of Violation:** Risk of:
- Production data exposure
- Credential compromise affecting multiple environments
- Staging changes affecting production
- Development access to production data

---

## 4. Authentication and Authorization Boundaries

### Authentication Boundaries

**Boundary 1: Authentication is Required**

- **Rule:** All API routes (except login) require authentication
- **Enforcement:** Server-side middleware (`requireUser`, `requireManager`, `requireCashier`)
- **Exception:** Login endpoint (creates authentication)
- **Violation Consequence:** Unauthorized access to system data and functionality

**Boundary 2: Authentication Cannot Be Bypassed in Production**

- **Rule:** `SKIP_AUTH=true` is forbidden when `NODE_ENV=production`
- **Enforcement:** Application fails-fast (refuses to start)
- **Exception:** Development environment only
- **Violation Consequence:** Application will not start (critical security violation)

**Boundary 3: JWT Tokens Must Be Valid**

- **Rule:** All authentication tokens must be valid JWT tokens signed with `JWT_SECRET`
- **Enforcement:** Server-side token validation
- **Exception:** None
- **Violation Consequence:** Invalid tokens are rejected (401 Unauthorized)

**Boundary 4: Token Secrets Must Be Strong**

- **Rule:** `JWT_SECRET` must be at least 32 characters and not default in production
- **Enforcement:** Application fails-fast if weak or default
- **Exception:** Development environment can use default
- **Violation Consequence:** Application will not start (security violation)

### Authorization Boundaries

**Boundary 1: Role-Based Access Control**

- **Rule:** Users can only access features appropriate to their role
- **Roles:**
  - **Manager**: Full system access (all features)
  - **Cashier**: Limited access (sales, invoices, daily summary)
- **Enforcement:** Server-side authorization middleware (`requireManager`, `requireCashier`)
- **Violation Consequence:** Unauthorized access attempts are rejected (403 Forbidden)

**Boundary 2: Manager-Only Features**

- **Rule:** Certain features require manager role (user management, settings, finance)
- **Enforcement:** `requireManager` middleware
- **Exception:** None
- **Violation Consequence:** Cashiers cannot access manager-only features (403 Forbidden)

**Boundary 3: Cashier Features**

- **Rule:** Cashier features require cashier or manager role
- **Enforcement:** `requireCashier` middleware (allows both cashier and manager)
- **Exception:** Managers can perform cashier operations (hierarchical permissions)
- **Violation Consequence:** Unauthorized users cannot access cashier features (403 Forbidden)

**Boundary 4: Authorization is Server-Side Only**

- **Rule:** Frontend authorization checks are for UX only; server always validates
- **Enforcement:** All API routes enforce authorization server-side
- **Exception:** None
- **Violation Consequence:** Frontend checks can be bypassed, but server will reject unauthorized requests

### Authentication and Authorization Change Rules

**Who Can Change:**
- **Authentication Rules**: No one (enforced by application code, fail-fast)
- **Authorization Rules**: Technical owner only, with security review
- **Role Definitions**: Technical owner only, with security review
- **JWT_SECRET**: Technical owner only, with security review and session invalidation coordination

**Change Process:**
1. Security review required
2. Test in staging first
3. Coordinate session invalidation (if changing JWT_SECRET)
4. Deploy to production after staging validation

---

## 5. Database Access Boundaries

### Network Access Boundaries

**Boundary 1: Production Database Access Must Be Restricted**

- **Rule:** MongoDB Atlas network access for production must use IP whitelist (never `0.0.0.0/0`)
- **Enforcement:** Manual configuration in MongoDB Atlas
- **Allowed Temporarily:** `0.0.0.0/0` only for initial setup or staging
- **Required for Production:** IP whitelist restricted to authorized sources
- **Violation Consequence:** Open access allows internet-wide attack attempts

**Boundary 2: Environment Database Isolation**

- **Rule:** Each environment must use a separate MongoDB Atlas cluster
- **Enforcement:** Manual configuration (different `MONGODB_URI` per environment)
- **Exception:** None
- **Violation Consequence:** Risk of data exposure or cross-environment contamination

**Boundary 3: Database Credentials Must Be Unique**

- **Rule:** Each environment must use different MongoDB Atlas user credentials
- **Enforcement:** Manual configuration (different credentials per environment)
- **Exception:** None
- **Violation Consequence:** Credential compromise affects multiple environments

### Database Access Change Rules

**Who Can Change:**
- **Network Access**: Technical owner only, with security review
- **Database Credentials**: Technical owner only, with security review
- **Connection Strings**: Technical owner only, with security review and coordination

**Change Process:**
1. Security review required
2. Verify IP whitelist is correct before changing
3. Test connection after changes
4. Coordinate with deployment team if changing connection strings
5. Never change production database access without review

### Database Access Violations

**Violation 1: Open Network Access in Production**

- **What:** `0.0.0.0/0` network access in production
- **Consequence:** Anyone on the internet can attempt database access
- **Action:** Restrict to IP whitelist immediately

**Violation 2: Shared Credentials Across Environments**

- **What:** Same MongoDB credentials used in multiple environments
- **Consequence:** Credential compromise affects multiple environments
- **Action:** Create separate credentials for each environment immediately

**Violation 3: Production Data in Non-Production**

- **What:** Production data accessible from staging or development
- **Consequence:** Production data exposure risk
- **Action:** Verify environment isolation, ensure separate clusters

---

## 6. Who Is Allowed to Change What

### Security-Critical Changes (Require Security Review)

**Authentication Configuration:**
- **Who:** Technical owner only
- **Review Required:** Yes (security review)
- **Examples:** Changing `JWT_SECRET`, modifying authentication rules
- **Process:** Security review → Staging test → Production deployment

**Authorization Rules:**
- **Who:** Technical owner only
- **Review Required:** Yes (security review)
- **Examples:** Changing role definitions, modifying authorization middleware
- **Process:** Security review → Staging test → Production deployment

**Database Access:**
- **Who:** Technical owner only
- **Review Required:** Yes (security review)
- **Examples:** Changing network access, modifying connection strings, changing credentials
- **Process:** Security review → Verify IP whitelist → Test connection → Production deployment

**Environment Variables (Security-Related):**
- **Who:** Technical owner only
- **Review Required:** Yes (security review for security-related variables)
- **Examples:** `JWT_SECRET`, `MONGODB_URI`, `SKIP_AUTH`
- **Process:** Security review → Staging test → Production deployment

### Non-Security Changes (Standard Process)

**Application Code:**
- **Who:** Developers (with code review)
- **Review Required:** Code review (not security review)
- **Process:** Code review → Staging deployment → Production deployment

**Non-Security Environment Variables:**
- **Who:** Technical owner or authorized operator
- **Review Required:** Standard review (not security review)
- **Examples:** `JWT_EXPIRES_IN`, `NEXT_PUBLIC_API_URL`
- **Process:** Standard review → Staging test → Production deployment

**Deployment:**
- **Who:** Technical owner or authorized operator
- **Review Required:** Standard review (not security review)
- **Process:** Staging deployment → Validation → Production deployment

### Change Prohibition Rules

**No One Can Change:**
- **Fail-Fast Security Rules**: Rules enforced by application code (e.g., `SKIP_AUTH` in production)
- **Production Seeding Policy**: Policy that seed scripts must never run in production after initial setup

**These rules are enforced by:**
- Application code (fail-fast validation)
- Policy and process (manual enforcement)

---

## Security Violation Response

### Immediate Actions

**If Security Violation Detected:**

1. **Assess Impact**
   - What was violated?
   - What data or access is at risk?
   - How severe is the violation?

2. **Contain the Violation**
   - Disable affected functionality if necessary
   - Revoke affected credentials if necessary
   - Isolate affected systems if necessary

3. **Notify Technical Owner**
   - Immediate notification for critical violations
   - Document violation details
   - Coordinate response

4. **Remediate**
   - Fix the violation immediately
   - Verify fix is effective
   - Document remediation steps

5. **Review and Prevent**
   - Conduct security review
   - Identify prevention measures
   - Update security boundaries if needed

### Security Violation Classification

**Critical Violation:**
- Authentication bypassed in production
- Production credentials exposed
- Production database access unrestricted
- Production data accessible from non-production

**Major Violation:**
- Weak secrets in production
- Shared credentials across environments
- Authorization rules bypassed
- Network access misconfigured

**Minor Violation:**
- Non-production security misconfiguration
- Development-only security issues
- Policy violations without immediate risk

---

## Security Boundaries Checklist

### Pre-Deployment Security Check

- [ ] `SKIP_AUTH=false` in staging and production
- [ ] `JWT_SECRET` is strong (32+ characters) and not default in production
- [ ] Environment credentials are unique (not shared)
- [ ] Production database network access is restricted (not `0.0.0.0/0`)
- [ ] Environment isolation is maintained (separate clusters, separate credentials)
- [ ] Authentication is enabled and working
- [ ] Authorization rules are enforced

### Security Review Checklist

- [ ] Security review conducted for security-critical changes
- [ ] Changes tested in staging first
- [ ] Impact assessment completed
- [ ] Remediation plan documented (if needed)
- [ ] Prevention measures identified

---

## Related Documentation

- [System Overview](../10-operations/01-system-overview.md) - System components and critical dependencies
- [Health Checks](../10-operations/02-health-checks.md) - Health monitoring including authentication health
- [Incident Response](../10-operations/03-incident-response.md) - Incident response including security incidents
- [Environment Variables Reference](../../ENV_REFERENCE.md) - ENV variable documentation including security variables
- [Deployment Strategy](../08-deployment/DEPLOYMENT_STRATEGY.md) - Deployment process including security configuration

---

**Document Version:** 1.0  
**Status:** Active  
**Last Updated:** 2025-12-27


