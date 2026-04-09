# Monitoring and Alerts

**Document Type:** Operational Runbook  
**Version:** 1.0  
**Status:** Active  
**Last Updated:** 2025-01-09

---

## Purpose

This document provides a comprehensive guide to the Store Management System's monitoring infrastructure, alert system, and operational signals. It is designed for engineers and operators who need to understand, maintain, and troubleshoot the monitoring and alerting systems.

**Audience:** Engineers, DevOps, Operations Team, Technical Owners  
**When to Read:** When setting up monitoring, configuring alerts, troubleshooting issues, or understanding system health signals

---

## Overview

The Store Management System implements a multi-layered monitoring and alerting architecture:

1. **Health Endpoint** (`GET /api/system/health`) - Scheduled health checks and system status reporting
2. **Real-time Monitoring** - In-memory counters and structured logging for operational signals
3. **Email Alert System** - Automated email notifications for CRITICAL incidents

**System Context:**
- Private production system for a single retail store
- Expected load: ~30 sales/day (LOW traffic)
- Infrastructure: Vercel (serverless) + MongoDB Atlas
- Monitoring Philosophy: SIMPLE, SMART, LOW-NOISE
- Failure Mode: Over-monitoring is considered a failure

---

## Architecture

### Monitoring Layers

#### Layer 1: System Trust
**Question:** "Is the system alive and reachable?"

- Application HTTP Status (External monitoring)
- MongoDB Connection Status (`/api/system/health`)
- Database Connection Error Rate (Real-time instrumentation)

#### Layer 2: Operational Trust
**Question:** "Can the cashier actually work right now?"

- Transaction Abort Rate (SALE, ORDER, INVENTORY)
- STI Creation Failures
- Sale Registration Time
- Critical API Response Time

#### Layer 3: Business Trust
**Question:** "Is the financial data accurate and complete?"

- Missing STI (Sales, Orders)
- Orphaned STI
- STI Status Mismatch
- Stock Mismatch
- Broken References (Orders, Invoices)
- Stale Invoices

---

## Health Endpoint

### Endpoint

```
GET /api/system/health
```

**Authorization:** Public (for monitoring tools)  
**HTTP Status Mapping:**
- `200 OK` - System is HEALTHY or WARNING
- `503 Service Unavailable` - System is CRITICAL

### Response Structure

```json
{
  "status": "HEALTHY" | "WARNING" | "CRITICAL",
  "score": 0-100,
  "timestamp": "2025-01-09T17:10:03.352Z",
  "summary": {
    "totalSTI": 0,
    "anomalies": 0,
    "criticalIssues": 0,
    "warningIssues": 0,
    "infoIssues": 0
  },
  "checks": {
    "connection": {
      "status": "OK" | "WARNING" | "CRITICAL",
      "readyState": 0-3,
      "disconnectedDuration": null,
      "errorCount": 0
    },
    "missingSTI": {
      "sales": 0,
      "orders": 0,
      "items": []
    },
    "orphanedSTI": {
      "count": 0,
      "items": []
    },
    "statusMismatch": {
      "count": 0,
      "items": []
    },
    "stockMismatch": {
      "count": 0,
      "items": []
    },
    "brokenReferences": {
      "total": 0,
      "items": {
        "orders": [],
        "invoices": []
      }
    },
    "staleInvoices": {
      "count": 0,
      "items": []
    }
  }
}
```

### Status Calculation

**Global Status Determination:**
- **CRITICAL:** If any CRITICAL issues exist (connection failures, missing STI, orphaned STI, status mismatches, broken references)
- **WARNING:** If WARNING issues exist but no CRITICAL issues (stale invoices, performance degradation)
- **HEALTHY:** No issues detected

**HTTP Status Code:**
- `200` - HEALTHY or WARNING (system operational)
- `503` - CRITICAL (system unavailable or data integrity compromised)

### Implementation

**File:** `app/api/system/health/route.js`  
**Service:** `lib/services/ReconciliationService.getSystemHealth()`

The health endpoint:
1. Checks MongoDB connection state
2. Aggregates STI validation results
3. Runs reconciliation checks (missing invoices, broken references, status mismatches, stale invoices)
4. Calculates global status based on severity counts
5. Returns structured health report

---

## Real-time Monitoring

### Instrumentation

**File:** `lib/utils/monitoring.js`

Real-time monitoring uses in-memory rolling window counters and structured logging.

#### Rolling Window Counter

Tracks events in a 15-minute rolling window:
- Automatically cleans old events outside the window
- Thread-safe for serverless environments (single request execution)
- Memory-efficient (only stores timestamps)

#### Monitored Signals

**1. Transaction Abort Rate (CRITICAL)**

**Monitoring:**
- Tracks all transaction attempts (SALE, ORDER, INVENTORY)
- Tracks transaction aborts
- Calculates abort rate over 15-minute window

**Threshold:** > 1% abort rate

**Alert Trigger:**
- When abort rate exceeds 1% in any 15-minute period
- Alert sent via email (if enabled)

**Instrumentation Points:**
- `lib/services/SaleService.js` - Before `session.startTransaction()`
- `lib/services/OrderService.js` - Before `session.startTransaction()`
- `lib/services/InventoryService.js` - Before `session.startSession()`

**2. STI Creation Failures (CRITICAL)**

**Monitoring:**
- Tracks failures when creating SalesTransactionItem
- Immediate alert on first failure (no threshold)

**Alert Trigger:**
- Immediate alert on any STI creation failure

**Instrumentation Points:**
- `lib/services/SaleService.js` - In STI creation catch block
- `lib/services/OrderService.js` - In STI creation catch block

**3. Database Connection Errors (CRITICAL)**

**Monitoring:**
- Tracks all connection attempts
- Tracks connection errors
- Calculates error rate over 15-minute window

**Threshold:** > 1% error rate

**Alert Trigger:**
- When error rate exceeds 1% in any 15-minute period
- Alert sent via email (if enabled)

**Instrumentation Points:**
- `lib/db/connect.js` - In connection error handlers

**4. Sale Registration Time (WARNING)**

**Monitoring:**
- Measures execution time of `SaleService.registerSale()`
- Logs WARNING if duration > 5000ms

**Threshold:** > 5000ms

**Alert:** Logged only (no email alert)

**Instrumentation Points:**
- `app/api/sales/route.js` - Before and after `SaleService.registerSale()`

**5. Critical API Response Time (WARNING)**

**Monitoring:**
- Measures execution time of critical API endpoints
- Logs WARNING if duration > 3000ms

**Threshold:** > 3000ms

**Endpoints Monitored:**
- `POST /api/sales`
- `POST /api/orders`
- `POST /api/inventory-in`

**Alert:** Logged only (no email alert)

**Instrumentation Points:**
- `app/api/sales/route.js` - Before handler start and before response
- `app/api/orders/route.js` - Before handler start and before response
- `app/api/inventory-in/route.js` - Before handler start and before response

### Structured Logging

All monitoring events are logged in structured JSON format:

```json
{
  "level": "CRITICAL" | "WARNING" | "INFO",
  "type": "TRANSACTION_ABORT" | "STI_CREATION_FAILED" | "DB_CONNECTION_ERROR" | "SLOW_OPERATION",
  "timestamp": "2025-01-09T17:10:03.352Z",
  "transactionType": "SALE" | "ORDER" | "INVENTORY",
  "operationType": "SALE_REGISTRATION" | "API_RESPONSE_TIME",
  "duration": 5234,
  "errorMessage": "...",
  "sourceType": "SALE" | "ORDER",
  "sourceId": "..."
}
```

**Log Levels:**
- `console.error()` - CRITICAL events
- `console.warn()` - WARNING events
- `console.log()` - INFO events

---

## Email Alert System

### Overview

The email alert system automatically sends HTML email notifications for CRITICAL incidents only. WARNING and INFO signals are logged but not alerted.

**Alert Types:**
- Transaction Abort Rate > 1%
- STI Creation Failures (immediate)
- Database Connection Errors > 1%

**Delivery:** SMTP (Gmail or custom SMTP server)  
**Language:** Bilingual (English technical + Moroccan Darija explanatory)  
**Severity:** CRITICAL only

### Architecture

**Components:**

1. **Email Templates** (`lib/alerts/templates/`)
   - `critical.js` - CRITICAL alert template (red theme)
   - `warning.js` - WARNING alert template (orange theme) - not used for alerts
   - `info.js` - INFO alert template (blue theme) - not used for alerts

2. **Email Renderer** (`lib/alerts/renderEmail.js`)
   - Renders appropriate template based on severity
   - Populates dynamic content (title, messages, actions, metadata)

3. **Email Sender** (`lib/alerts/sendEmail.js`)
   - SMTP configuration and validation
   - Email sending via Nodemailer
   - Only sends CRITICAL alerts (filters out WARNING/INFO)

4. **Alert Service** (`lib/alerts/alertService.js`)
   - Maps monitoring signal types to alert templates
   - Provides `sendAlert()` and `sendCustomAlert()` functions
   - Integrates with monitoring instrumentation

### Configuration

#### Environment Variables

```env
# Email Configuration
ALERT_EMAIL_FROM=electroabidine.system@gmail.com
ALERT_EMAIL_TO=kanata10kan@gmail.com

# SMTP Settings (Gmail)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=electroabidine.system@gmail.com
SMTP_PASS=uaveppxrvtdthafe

# Alert System Control
ALERTS_ENABLED=true
ALERTS_TEST_MODE=false

# Test Mode Secret (optional, only if using test endpoint)
ALERT_TEST_SECRET=your-secure-random-token-here
```

#### Gmail App Password Setup

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable **2-Step Verification**
3. Go to **App Passwords**
4. Generate new App Password for "Mail"
5. Use the generated password in `SMTP_PASS` (spaces are automatically removed)

**Important:** You cannot use your regular Gmail password. App Password is required.

### Alert Email Format

All alert emails follow this structure:

**Subject Line:**
```
🚨 CRITICAL – {{Alert Title}}
```

**Email Body Sections:**

1. **🔴 Technical Summary** (English)
   - Clear technical explanation of the issue
   - Includes error details and context

2. **🟡 شرح مبسّط** (Moroccan Darija)
   - Simple explanation in Arabic/Darija
   - Non-technical description of the problem

3. **🛠️ Action Required**
   - Step-by-step actions to resolve the issue
   - Ordered list of troubleshooting steps

4. **ℹ️ Metadata**
   - Timestamp (ISO-8601)
   - Environment (production/preview/development)
   - Service name

**Email Styling:**
- **CRITICAL:** Red theme (#d32f2f)
- **WARNING:** Orange theme (#ff9800) - template only, not sent
- **INFO:** Blue theme (#2196f3) - template only, not sent

### Alert Triggers

#### 1. Transaction Abort Rate Exceeded

**Condition:** Transaction abort rate > 1% (15-minute rolling window)

**Triggered By:** Monitoring instrumentation in `lib/utils/monitoring.js`

**Example:**
- 50 transactions attempted
- 2 transactions aborted
- Abort rate: 4% (> 1% threshold)
- Alert sent

#### 2. STI Creation Failure

**Condition:** SalesTransactionItem creation fails

**Triggered By:** `SaleService.registerSale()` or `OrderService.createOrder()`

**Example:**
- Sale created successfully
- STI creation fails (validation error, database error, etc.)
- Alert sent immediately

#### 3. Database Connection Error Rate Exceeded

**Condition:** DB connection error rate > 1% (15-minute rolling window)

**Triggered By:** `lib/db/connect.js` connection error handlers

**Example:**
- 100 connection attempts
- 3 connection errors
- Error rate: 3% (> 1% threshold)
- Alert sent

### Testing

#### Test Mode

Test the alert system without triggering real incidents:

1. **Enable Test Mode:**
   ```env
   ALERTS_TEST_MODE=true
   ALERT_TEST_SECRET=test-secret-12345
   ```

2. **Send Test Alert:**
   ```bash
   curl -X POST http://localhost:3000/api/system/alerts/test \
     -H "Authorization: Bearer test-secret-12345" \
     -H "Content-Type: application/json" \
     -d '{
       "severity": "CRITICAL",
       "title": "Test Alert",
       "technicalMessage": "This is a test alert.",
       "darijaMessage": "هاد غير تنبيه تجريبي.",
       "actions": ["Verify email delivery"]
     }'
   ```

3. **Check Email:** Verify alert email is received at configured address

**Important:** Set `ALERTS_TEST_MODE=false` in production.

#### Test Endpoint

**Endpoint:** `POST /api/system/alerts/test`

**Authorization:** Bearer token via `ALERT_TEST_SECRET`

**Request Body:**
```json
{
  "severity": "CRITICAL" | "WARNING" | "INFO",
  "title": "Alert Title",
  "technicalMessage": "Technical explanation",
  "darijaMessage": "Explanation in Darija",
  "actions": ["Action 1", "Action 2"]
}
```

**Response:**
```json
{
  "status": "success",
  "data": {
    "message": "Test alert triggered successfully",
    "alertSent": true,
    "severity": "CRITICAL",
    "result": {
      "sent": true,
      "messageId": "<...@gmail.com>",
      "recipients": ["kanata10kan@gmail.com"]
    }
  }
}
```

---

## Monitoring Signals Reference

### Complete Signal List

| Signal Name | Layer | Severity | Execution Type | Frequency | Component |
|------------|-------|----------|---------------|-----------|-----------|
| Application HTTP Status | System | CRITICAL | External | Every 5 min | External monitoring tool |
| MongoDB Connection Status | System | CRITICAL | Scheduled | Every 5 min | `/api/system/health` |
| Database Connection Error Rate | System | CRITICAL | Real-time | Per error | Application logs |
| Transaction Abort Rate | Operational | CRITICAL | Real-time | Per transaction | Application logs |
| STI Creation Failures | Operational | CRITICAL | Real-time | Per sale/order | Application logs |
| Sale Registration Time | Operational | WARNING | Real-time | Per sale | Application logs |
| Critical API Response Time | Operational | WARNING | Real-time | Per API call | Application logs |
| Missing STI (Sale) | Business | CRITICAL | Scheduled | Every 15 min | `ReconciliationService` |
| Missing STI (Order) | Business | CRITICAL | Scheduled | Every 15 min | `ReconciliationService` |
| Orphaned STI | Business | CRITICAL | Scheduled | Every 15 min | `ReconciliationService` |
| STI Status Mismatch | Business | CRITICAL | Scheduled | Every 15 min | `ReconciliationService` |
| Broken References | Business | CRITICAL | Scheduled | Every 15 min | `ReconciliationService` |
| Stale Invoices | Business | WARNING | Scheduled | Every 15 min | `ReconciliationService` |

**Total Signals:** 13  
**CRITICAL:** 9  
**WARNING:** 4

---

## Troubleshooting

### Issue: Health Endpoint Returns CRITICAL

**Symptoms:**
- `GET /api/system/health` returns HTTP 503
- Response contains `"status": "CRITICAL"`

**Diagnosis Steps:**

1. **Check Connection Status:**
   - Verify MongoDB Atlas cluster is running
   - Check `MONGODB_URI` environment variable
   - Verify network access whitelist

2. **Check STI Validation:**
   - Review `checks.missingSTI` in health response
   - Review `checks.orphanedSTI` in health response
   - Review `checks.statusMismatch` in health response

3. **Check Broken References:**
   - Review `checks.brokenReferences` in health response
   - Verify order and invoice references are valid

4. **Review Application Logs:**
   - Check for connection errors
   - Check for transaction failures
   - Check for STI creation failures

### Issue: Emails Not Sending

**Symptoms:**
- No alert emails received
- Logs show: `[AlertService] Failed to send alert email`

**Diagnosis Steps:**

1. **Check Environment Variables:**
   ```bash
   # Verify all required variables are set
   echo $ALERT_EMAIL_FROM
   echo $ALERT_EMAIL_TO
   echo $SMTP_HOST
   echo $SMTP_PORT
   echo $SMTP_USER
   ```

2. **Verify Gmail App Password:**
   - Must use App Password (not regular password)
   - Enable 2-Step Verification first
   - Generate new App Password if needed

3. **Check Application Logs:**
   - Vercel Dashboard → Functions → Logs
   - Look for: `[AlertService] Failed to send alert email`
   - Check error details in logs

4. **Verify ALERTS_ENABLED:**
   - Must be `true` for alerts to send
   - Check: `process.env.ALERTS_ENABLED === "true"`

### Issue: Alert Not Triggered

**Symptoms:**
- Issue occurred but no alert sent
- Monitoring logs show CRITICAL events

**Diagnosis Steps:**

1. **Check Alert Status:**
   - Verify `ALERTS_ENABLED=true`
   - Verify `ALERTS_TEST_MODE=false` (in production)

2. **Check Monitoring Logs:**
   - Look for: `[CRITICAL] Transaction abort rate exceeded`
   - Look for: `[CRITICAL] Database connection error rate exceeded`
   - Verify monitoring signals are being logged

3. **Verify Thresholds:**
   - Transaction abort rate must exceed 1%
   - DB connection error rate must exceed 1%
   - STI creation failures trigger immediately (no threshold)

4. **Check Alert Service Logs:**
   - Look for: `[AlertService] Skipping email for WARNING alert`
   - Only CRITICAL alerts are sent

### Issue: High Transaction Abort Rate

**Symptoms:**
- Alerts received for transaction abort rate > 1%
- Monitoring logs show frequent transaction aborts

**Investigation Steps:**

1. **Review Transaction Logs:**
   - Check for patterns in transaction types (SALE, ORDER, INVENTORY)
   - Review error messages in transaction abort logs

2. **Check Database:**
   - Verify MongoDB Atlas cluster status
   - Check for connection issues
   - Review database performance metrics

3. **Review Application Logic:**
   - Check for validation errors
   - Check for stock availability issues
   - Review transaction timeout settings

4. **Check Resource Limits:**
   - Verify Vercel function timeouts
   - Check MongoDB connection pool limits
   - Review memory usage

---

## Production Deployment

### Vercel Setup

1. Go to **Vercel Dashboard** → Your Project
2. Navigate to **Settings** → **Environment Variables**
3. Add all required environment variables (see configuration above)
4. Select environments: **Production**, **Preview**, **Development**
5. **Save** and **Redeploy**

**See:** [Vercel Environment Variables Guide](../08-deployment/vercel-environment-variables.md) for detailed instructions.

### Production Checklist

- [ ] All environment variables set in Vercel
- [ ] `ALERTS_ENABLED=true`
- [ ] `ALERTS_TEST_MODE=false`
- [ ] Gmail App Password configured correctly
- [ ] Redeploy completed
- [ ] Test alert sent and received
- [ ] Health endpoint accessible and responding correctly
- [ ] Monitoring logs visible in Vercel function logs

---

## Maintenance

### Regular Tasks

**Weekly:**
- Review alert email delivery logs
- Check health endpoint status
- Review monitoring logs for patterns

**Monthly:**
- Verify Gmail App Password validity
- Review transaction abort rates
- Review database connection error rates
- Check for performance degradation trends

**Quarterly:**
- Rotate App Passwords
- Review and update alert thresholds if needed
- Update alert templates if business requirements change

### Alert Review

When alerts are received:

1. **Immediate:** Follow action steps in email
2. **Investigation:** Review application logs for root cause
3. **Resolution:** Fix underlying issue
4. **Verification:** Confirm alert stops after fix
5. **Documentation:** Update runbooks if new patterns emerge

---

## Security Considerations

### Environment Variables

- ⚠️ **Never commit `.env` file to git**
- ⚠️ **Use Vercel Environment Variables for production**
- ⚠️ **Keep `ALERT_TEST_SECRET` secure and random**
- ⚠️ **Rotate App Passwords periodically**

### Gmail App Password

- ⚠️ **Use App Passwords, never regular passwords**
- ⚠️ **Enable 2-Step Verification on Gmail account**
- ⚠️ **Don't share App Passwords**
- ⚠️ **Revoke unused App Passwords**

### Production Safety

- ⚠️ **Set `ALERTS_TEST_MODE=false` in production**
- ⚠️ **Don't expose `ALERT_TEST_SECRET` in client-side code**
- ⚠️ **Monitor alert email delivery rates**
- ⚠️ **Review alert patterns to avoid alert fatigue**

---

## Related Documentation

- [Health Checks](./02-health-checks.md) - Health monitoring procedures
- [Incident Response](./03-incident-response.md) - Incident handling procedures
- [Alert System Setup](./07-alert-system-setup.md) - Detailed alert setup guide
- [Vercel Environment Variables](../08-deployment/vercel-environment-variables.md) - Vercel setup guide
- [ENV Reference](../08-deployment/ENV_REFERENCE.md) - Environment variables reference

---

**Document Version:** 1.0  
**Status:** Active  
**Last Updated:** 2025-01-09  
**Maintained By:** Operations Team
