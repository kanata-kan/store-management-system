# Alert System

Production-safe Email Alert System for automated monitoring notifications.

**Document Type:** Technical Implementation  
**Version:** 1.0  
**Status:** Active  
**Related Documentation:** [Alert System Setup Guide](../../docs/10-operations/07-alert-system-setup.md)

---

## Overview

This module implements the email alert system for STEP 3 of the Monitoring Execution Specification. It sends automated email notifications for CRITICAL system issues detected by the monitoring instrumentation.

**Key Features:**
- HTML email templates with severity-based styling
- Bilingual content (English technical + Darija explanatory)
- SMTP-based email delivery (Gmail or generic SMTP)
- Test mode for manual testing
- Production-safe error handling

---

## Structure

```
lib/alerts/
├── templates/
│   ├── critical.js    # Red theme for CRITICAL alerts
│   ├── warning.js     # Orange theme for WARNING (template only, not sent)
│   └── info.js        # Blue theme for INFO (template only, not sent)
├── renderEmail.js     # Email template router and subject generator
├── sendEmail.js       # SMTP email sender (nodemailer)
└── alertService.js    # Main alert service and signal mapping
```

---

## Configuration

See [Alert System Setup Guide](../../docs/10-operations/07-alert-system-setup.md) for complete configuration instructions.

**Required Environment Variables (if `ALERTS_ENABLED=true`):**
- `ALERT_EMAIL_FROM` - Sender email address
- `ALERT_EMAIL_TO` - Recipient email address(es)
- `SMTP_HOST` - SMTP server hostname
- `SMTP_PORT` - SMTP server port
- `SMTP_USER` - SMTP authentication username
- `SMTP_PASS` - SMTP authentication password (App Password for Gmail)
- `ALERTS_ENABLED` - Enable/disable alert system
- `ALERTS_TEST_MODE` - Enable/disable test mode

---

## Usage

### Automatic Alerts

Alerts are automatically sent when monitoring instrumentation detects:

1. **Transaction Abort Rate > 1%** (15-minute rolling window)
2. **STI Creation Failure** (immediate)
3. **Database Connection Error Rate > 1%** (15-minute rolling window)

Set `ALERTS_ENABLED=true` to enable automatic alerts.

### Test Mode

See [Alert System Setup Guide](../../docs/10-operations/07-alert-system-setup.md#testing) for test endpoint usage.

---

## Email Templates

All alert emails include:
- **Technical Summary** (English) - Clear technical explanation
- **شرح مبسّط** (Moroccan Darija) - Simple explanation
- **Action Required** - Step-by-step troubleshooting actions
- **Metadata** - Timestamp, environment, service name

---

## Integration

The alert system is integrated with:

- `lib/utils/monitoring.js` - Monitoring instrumentation (STEP 2)
- `lib/services/SaleService.js` - Transaction and STI monitoring
- `lib/services/OrderService.js` - Transaction and STI monitoring
- `lib/services/InventoryService.js` - Transaction monitoring
- `lib/db/connect.js` - Database connection monitoring

---

## Rules

- ✅ **Only CRITICAL alerts are sent automatically**
- ✅ WARNING and INFO templates exist but alerts are not sent
- ✅ Alert sending is non-blocking (doesn't affect application performance)
- ✅ Test mode allows manual testing without real incidents
- ✅ All emails use HTML templates with inline CSS
- ✅ Bilingual content (English + Darija)

---

## Related Documentation

- [Alert System Setup Guide](../../docs/10-operations/07-alert-system-setup.md) - Complete setup and configuration
- [Vercel Environment Variables](../../docs/08-deployment/vercel-environment-variables.md) - Vercel setup guide
- [ENV Reference](../../docs/08-deployment/ENV_REFERENCE.md) - Environment variables reference
- [Monitoring Execution Specification](../../docs/10-operations/06-monitoring-execution-specification.md) - Signal definitions

---

**Last Updated:** 2025-01-04
