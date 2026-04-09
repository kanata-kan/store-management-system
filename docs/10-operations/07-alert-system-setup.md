# Alert System Setup Guide

**Document Type:** Operational Runbook  
**Version:** 1.0  
**Date:** 2025-01-04  
**Status:** Active  
**Related:** [Monitoring Execution Specification](./06-monitoring-execution-specification.md)

---

## Purpose

This document describes how to set up and configure the email alert system for production monitoring. The alert system sends automated email notifications for CRITICAL system issues.

---

## Overview

The alert system is integrated with the real-time monitoring instrumentation (STEP 2) and automatically sends email alerts when CRITICAL signals are detected.

**Alert Types:**
- Transaction Abort Rate > 1%
- STI Creation Failures
- Database Connection Errors > 1%

**Delivery:** Email only (SMTP)  
**Language:** Bilingual (English technical + Darija explanatory)  
**Severity:** CRITICAL only (WARNING and INFO are logged but not alerted)

---

## Prerequisites

- Gmail account with App Password enabled (or SMTP server)
- Environment variables access (Vercel or local `.env`)
- `nodemailer` package installed (already in `package.json`)

---

## Configuration

### Required Environment Variables

Add these to your `.env` file or Vercel Environment Variables:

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

### Gmail App Password Setup

1. Go to [Google Account Security](https://myaccount.google.com/security)
2. Enable **2-Step Verification**
3. Go to **App Passwords**
4. Generate new App Password for "Mail"
5. Use the generated password in `SMTP_PASS` (spaces are automatically removed)

**Note:** You cannot use your regular Gmail password. App Password is required.

---

## Installation

### Step 1: Install Dependencies

```bash
npm install
```

The `nodemailer` package is already included in `package.json`.

### Step 2: Set Environment Variables

- **Local Development:** Add to `.env` file (see [ENV_REFERENCE](../08-deployment/ENV_REFERENCE.md))
- **Vercel Production:** Add via Vercel Dashboard (see [Vercel Environment Variables Guide](../08-deployment/vercel-environment-variables.md))

### Step 3: Verify Configuration

The application validates alert configuration at startup and logs warnings if configuration is incomplete.

---

## Testing

### Test Mode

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
       "title": "Test Database Disconnection",
       "technicalMessage": "MongoDB connection lost for more than 30 seconds.",
       "darijaMessage": "هاد غير تنبيه تجريبي باش نتأكدو الإشعارات خدامة مزيان.",
       "actions": [
         "Check MongoDB Atlas status",
         "Verify IP whitelist",
         "Check environment variables"
       ]
     }'
   ```

3. **Check Email:** Verify alert email is received at configured address

**Important:** Set `ALERTS_TEST_MODE=false` in production.

---

## What Gets Alerted

The system automatically sends email alerts for:

1. **Transaction Abort Rate > 1%**
   - When transaction failures exceed 1% in 15 minutes
   - Includes: SALE, ORDER, INVENTORY transactions

2. **STI Creation Failures**
   - When SalesTransactionItem creation fails
   - Immediate alert on first failure

3. **Database Connection Errors > 1%**
   - When DB connection errors exceed 1% in 15 minutes
   - Includes MongoDB connection state

---

## Alert Email Format

All alerts include:

- 🔴 **Technical Summary** (English)
- 🟡 **شرح مبسّط** (Moroccan Darija)
- 🛠️ **Action Required** (step-by-step actions)
- ℹ️ **Metadata** (timestamp, environment, service name)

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

---

## Alert Email Format

All alert emails follow this structure:

### Subject Line
```
🚨 CRITICAL – {{Alert Title}}
```

### Email Body Sections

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

### Email Styling

- **CRITICAL:** Red theme (#d32f2f)
- **WARNING:** Orange theme (#ff9800) - template only, not sent
- **INFO:** Blue theme (#2196f3) - template only, not sent

---

## Alert Triggers

The system automatically sends alerts for:

### 1. Transaction Abort Rate Exceeded

**Condition:** Transaction abort rate > 1% (15-minute rolling window)  
**Triggered By:** Monitoring instrumentation in `lib/utils/monitoring.js`  
**Alert Template:** Transaction Abort Rate alert

**Example:**
- 50 transactions attempted
- 2 transactions aborted
- Abort rate: 4% (> 1% threshold)
- Alert sent

### 2. STI Creation Failure

**Condition:** SalesTransactionItem creation fails  
**Triggered By:** `SaleService.registerSale()` or `OrderService.createOrder()`  
**Alert Template:** STI Creation Failure alert

**Example:**
- Sale created successfully
- STI creation fails (validation error, database error, etc.)
- Alert sent immediately

### 3. Database Connection Error Rate Exceeded

**Condition:** DB connection error rate > 1% (15-minute rolling window)  
**Triggered By:** `lib/db/connect.js` connection error handlers  
**Alert Template:** Database Connection Error alert

**Example:**
- 100 connection attempts
- 3 connection errors
- Error rate: 3% (> 1% threshold)
- Alert sent

---

## Troubleshooting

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
   - App Password format: `xxxx xxxx xxxx xxxx` (spaces are handled automatically)

3. **Check Application Logs:**
   - Vercel Dashboard → Functions → Logs
   - Look for: `[AlertService] Failed to send alert email`
   - Check error details in logs

4. **Test SMTP Connection:**
   ```javascript
   // Create test script: test-smtp.js
   import nodemailer from "nodemailer";
   
   const transporter = nodemailer.createTransport({
     host: process.env.SMTP_HOST,
     port: parseInt(process.env.SMTP_PORT),
     auth: {
       user: process.env.SMTP_USER,
       pass: process.env.SMTP_PASS?.replace(/\s+/g, ""),
     },
   });
   
   transporter.verify((error, success) => {
     if (error) {
       console.log("❌ SMTP Error:", error);
     } else {
       console.log("✅ SMTP Server is ready");
     }
   });
   ```

5. **Verify ALERTS_ENABLED:**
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

## Maintenance

### Regular Tasks

- **Weekly:** Review alert email delivery logs
- **Monthly:** Verify Gmail App Password validity
- **Quarterly:** Rotate App Passwords
- **As Needed:** Update alert templates if business requirements change

### Alert Review

When alerts are received:

1. **Immediate:** Follow action steps in email
2. **Investigation:** Review application logs for root cause
3. **Resolution:** Fix underlying issue
4. **Verification:** Confirm alert stops after fix
5. **Documentation:** Update runbooks if new patterns emerge

---

## Related Documentation

- [Monitoring Execution Specification](./06-monitoring-execution-specification.md) - Signal definitions
- [Health Checks](./02-health-checks.md) - Health monitoring procedures
- [Incident Response](./03-incident-response.md) - Incident handling procedures
- [Vercel Environment Variables](../08-deployment/vercel-environment-variables.md) - Vercel setup guide
- [ENV Reference](../08-deployment/ENV_REFERENCE.md) - Environment variables reference

---

## Current Configuration

**Production Setup:**
- **Sender Email:** electroabidine.system@gmail.com
- **Recipient Email:** kanata10kan@gmail.com
- **SMTP:** Gmail (smtp.gmail.com:587)
- **Status:** Configured and ready

**Test Mode:**
- Available via `/api/system/alerts/test` endpoint
- Requires `ALERTS_TEST_MODE=true` and `ALERT_TEST_SECRET`

---

**Last Updated:** 2025-01-04  
**Maintained By:** Operations Team
