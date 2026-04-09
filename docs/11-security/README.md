# Security

**Document Type:** Security Runbook  
**Version:** 1.0  
**Status:** Active  
**Last Updated:** 2025-12-27

---

## Overview

This section contains security documentation for the Store Management System. These documents are for operators and technical owners who need to understand security boundaries, non-negotiable security rules, and security procedures.

**This is NOT architectural documentation.** These documents focus on operational security: security boundaries, rules that must never be violated, and security procedures.

---

## Documentation

### [01-security-boundaries.md](./01-security-boundaries.md)

**Purpose:** Security boundaries and non-negotiable security rules

**Contents:**
- What security means in operational terms
- Non-negotiable security rules (things that must NEVER be changed)
- Environment-level security boundaries
- Authentication and authorization boundaries
- Database access boundaries
- Who is allowed to change what (high level)

**Audience:** Operators, technical owners

**When to Read:** Before making security-related changes, when understanding security requirements, when responding to security incidents

### [02-secrets-and-access-management.md](./02-secrets-and-access-management.md)

**Purpose:** Secrets and access management procedures

**Contents:**
- What counts as a secret
- Secret storage rules (where secrets MUST and MUST NOT be stored)
- Access control rules (who can view and modify secrets)
- Environment separation (secrets must be unique per environment)
- Secret generation standards
- Secret rotation policy
- Access revocation procedures
- Incident handling for secret compromise
- Forbidden practices (hard NO)

**Audience:** Technical owners, operators, incident responders

**When to Read:** When managing secrets, rotating secrets, responding to secret compromise, before granting or revoking access

---

## Quick Reference

### What are the non-negotiable security rules?
→ [Non-Negotiable Security Rules](./01-security-boundaries.md#2-non-negotiable-security-rules)

### What are the authentication boundaries?
→ [Authentication Boundaries](./01-security-boundaries.md#4-authentication-and-authorization-boundaries)

### What are the database access boundaries?
→ [Database Access Boundaries](./01-security-boundaries.md#5-database-access-boundaries)

### Who can change security settings?
→ [Who Is Allowed to Change What](./01-security-boundaries.md#6-who-is-allowed-to-change-what)

### How do I manage secrets?
→ [Secrets & Access Management](./02-secrets-and-access-management.md)

### What are the forbidden practices?
→ [Forbidden Practices](./02-secrets-and-access-management.md#9-forbidden-practices-hard-no)

### How do I rotate secrets?
→ [Secret Rotation Policy](./02-secrets-and-access-management.md#6-secret-rotation-policy)

---

## Security Principles

1. **Fail-Fast Security**: Security violations cause application to fail-fast (refuse to start)
2. **Environment Isolation**: Production data and credentials must be isolated from non-production
3. **Strong Secrets**: All secrets must be strong (32+ characters, not default) in production
4. **Restricted Access**: Database access must be restricted to authorized sources only
5. **Review Required**: All security-critical changes require security review

---

## Related Documentation

- [System Overview](../10-operations/01-system-overview.md) - System components including security components
- [Health Checks](../10-operations/02-health-checks.md) - Health monitoring including authentication health
- [Incident Response](../10-operations/03-incident-response.md) - Incident response including security incidents
- [Environment Variables Reference](../../ENV_REFERENCE.md) - ENV variable documentation including security variables
- [Deployment Strategy](../08-deployment/DEPLOYMENT_STRATEGY.md) - Deployment process including security configuration

---

**Status:** Active  
**Version:** 1.0  
**Last Updated:** 2025-12-27


