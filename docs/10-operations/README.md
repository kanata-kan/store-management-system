# Operations

**Document Type:** Operational Runbook  
**Version:** 1.0  
**Status:** Active  
**Last Updated:** 2025-12-27

---

## Overview

This section contains operational documentation for the Store Management System. These documents are for operators, incident responders, and technical owners who need to understand what runs in production, what breaks, and what to do.

**This is NOT architectural documentation.** These documents focus on operational concerns: running components, critical dependencies, incident response, and things that must never be changed without review.

---

## Documentation

### [01-system-overview.md](./01-system-overview.md)

**Purpose:** Operational view of the system

**Contents:**
- System purpose (operational view)
- Running components (Vercel, MongoDB Atlas, Auth)
- Critical components (what causes full outage)
- Non-critical components (what can fail without outage)
- Environment summary (dev / staging / production)
- Things that must NEVER be changed without review

**Audience:** Operators, incident responders, technical owners

**When to Read:** Before making operational changes, during incident response, when understanding production dependencies

### [02-health-checks.md](./02-health-checks.md)

**Purpose:** Health monitoring and incident response

**Contents:**
- What "healthy" means for the system
- Application health checks (Vercel)
- Database health checks (MongoDB Atlas)
- Authentication health indicators
- Early warning signs
- What to check first during an incident

**Audience:** Operators, incident responders

**When to Read:** During routine health checks, when responding to incidents, when monitoring system health

### [03-incident-response.md](./03-incident-response.md)

**Purpose:** Incident response procedures

**Contents:**
- What qualifies as an incident
- Incident severity levels (minor / major / critical)
- Immediate actions (first 5 minutes)
- Communication rules (who to notify, when)
- Decision rules (rollback vs hotfix)
- Post-incident actions (review, documentation)

**Audience:** Operators, incident responders, technical owners

**When to Read:** When responding to incidents, during incident management, for post-incident reviews

### [04-monitoring-and-alerts.md](./04-monitoring-and-alerts.md)

**Purpose:** Comprehensive monitoring and alerting guide

**Contents:**
- Health endpoint (`GET /api/system/health`)
- Real-time monitoring instrumentation
- Email alert system architecture
- Monitoring signals reference (13 signals)
- Alert triggers and thresholds
- Troubleshooting guide
- Production deployment checklist

**Audience:** Engineers, DevOps, Operations Team, Technical Owners

**When to Read:** When setting up monitoring, configuring alerts, troubleshooting issues, or understanding system health signals

### [07-alert-system-setup.md](./07-alert-system-setup.md)

**Purpose:** Email alert system configuration and setup (detailed)

**Contents:**
- Alert system overview and architecture
- Environment variables configuration
- Gmail App Password setup
- Testing procedures
- Production deployment checklist
- Troubleshooting guide

**Audience:** Operators, DevOps, technical owners

**When to Read:** When setting up alert system, configuring email notifications, troubleshooting alert delivery

**Note:** See [Monitoring and Alerts](./04-monitoring-and-alerts.md) for comprehensive monitoring overview.

---

## Quick Reference

### What runs in production?
→ [System Overview](./01-system-overview.md#2-running-components)

### What causes full outage?
→ [Critical Components](./01-system-overview.md#3-critical-components-full-outage)

### What can fail without outage?
→ [Non-Critical Components](./01-system-overview.md#4-non-critical-components-degraded-service)

### What must never be changed?
→ [Things That Must Never Be Changed](./01-system-overview.md#6-things-that-must-never-be-changed-without-review)

### How do I check system health?
→ [Health Checks](./02-health-checks.md)

### What do I check first during an incident?
→ [Incident Response Checks](./02-health-checks.md#6-what-to-check-first-during-an-incident)

### How do I respond to an incident?
→ [Incident Response](./03-incident-response.md)

### What qualifies as an incident?
→ [Incident Definition](./03-incident-response.md#1-what-qualifies-as-an-incident)

### When should I rollback vs hotfix?
→ [Decision Rules](./03-incident-response.md#5-decision-rules-rollback-vs-hotfix)

### How does monitoring and alerting work?
→ [Monitoring and Alerts](./04-monitoring-and-alerts.md)

### How do I set up email alerts?
→ [Alert System Setup](./07-alert-system-setup.md)

### How do I configure Vercel environment variables?
→ [Vercel Environment Variables](../08-deployment/vercel-environment-variables.md)

---

## Operational Principles

1. **Fail-Fast**: Application validates environment variables at startup and exits immediately if invalid
2. **Critical First**: Always check critical components first during incidents
3. **Review Required**: Never change critical components without explicit review
4. **Staging First**: Test all changes in staging before production
5. **Document Changes**: All operational changes must be documented

---

## Related Documentation

- [Deployment Strategy](../08-deployment/DEPLOYMENT_STRATEGY.md) - Deployment process
- [Environment Variables Reference](../../ENV_REFERENCE.md) - ENV variable documentation
- [Architecture Documentation](../../ARCHITECTURE.md) - System architecture (for developers)

---

**Status:** Active  
**Version:** 1.1  
**Last Updated:** 2025-01-04


