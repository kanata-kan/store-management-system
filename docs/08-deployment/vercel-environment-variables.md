# Vercel Environment Variables Setup Guide

**Document Type:** Deployment Guide  
**Version:** 1.0  
**Date:** 2025-01-04  
**Status:** Active  
**Related:** [ENV_REFERENCE](./ENV_REFERENCE.md), [Deployment Strategy](./DEPLOYMENT_STRATEGY.md)

---

## Purpose

This guide provides step-by-step instructions for configuring environment variables in Vercel Dashboard for the Store Management System.

---

## Accessing Environment Variables

### Step-by-Step Navigation

1. **Open Vercel Dashboard**
   - URL: https://vercel.com/dashboard
   - Sign in with your account

2. **Select Project**
   - Click on **store-management-system** (or your project name)

3. **Navigate to Settings**
   - Click **Settings** in the top navigation or sidebar

4. **Open Environment Variables**
   - In the Settings sidebar, click **Environment Variables**

---

## Adding Environment Variables

### For Each Variable:

1. Click **Add New** (or **+ Add** button)
2. Enter the following:

   **Key:** Variable name (e.g., `ALERT_EMAIL_TO`)  
   **Value:** Variable value (e.g., `kanata10kan@gmail.com`)  
   **Environment:** Select one or more:
   - ✅ Production
   - ✅ Preview
   - ✅ Development

3. Click **Save**

4. Repeat for each variable

---

## Alert System Variables

Add these variables for the alert system:

### Email Configuration

```env
ALERT_EMAIL_FROM=electroabidine.system@gmail.com
ALERT_EMAIL_TO=kanata10kan@gmail.com
```

### SMTP Configuration (Gmail)

```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=electroabidine.system@gmail.com
SMTP_PASS=uaveppxrvtdthafe
```

**Note:** Remove spaces from Gmail App Password in Vercel (code handles this automatically, but cleaner without spaces).

### Alert System Control

```env
ALERTS_ENABLED=true
ALERTS_TEST_MODE=false
```

**Production:** Set `ALERTS_TEST_MODE=false`  
**Development/Preview:** Can use `ALERTS_TEST_MODE=true` for testing

### Test Mode (Optional)

```env
ALERT_TEST_SECRET=your-secure-random-token-here
```

Only required if using test endpoint (`/api/system/alerts/test`).

---

## Environment Selection

### Recommended Setup

**Production:**
- All variables set to production values
- `ALERTS_TEST_MODE=false`
- All alert variables enabled

**Preview:**
- Same as production (or test mode enabled)
- Useful for staging environment testing

**Development:**
- Can enable test mode
- Can use different email for testing
- Useful for local development

---

## After Adding Variables

### 1. Redeploy Required

Environment variables are only applied after redeployment:

**Option A: Manual Redeploy**
1. Go to **Deployments** tab
2. Click **⋮** (three dots) next to latest deployment
3. Select **Redeploy**
4. Confirm redeployment

**Option B: Git Push**
- Push any commit to connected Git repository
- Vercel will automatically redeploy

### 2. Verify Deployment

1. Go to **Deployments** tab
2. Wait for deployment to complete
3. Check deployment status (should be "Ready")

### 3. Verify Configuration

Check function logs for validation:

1. Go to latest deployment
2. Click **Functions** → **View Function Logs**
3. Look for:
   ```
   ✅ Environment variables validated successfully
   ```
   or warnings:
   ```
   ⚠️ Alert System Warning: ...
   ```

---

## Variable Management

### Editing Variables

1. Go to **Settings** → **Environment Variables**
2. Find the variable in the list
3. Click **Edit** (pencil icon)
4. Update value
5. Click **Save**
6. **Redeploy** required

### Deleting Variables

1. Go to **Settings** → **Environment Variables**
2. Find the variable
3. Click **Delete** (trash icon)
4. Confirm deletion
5. **Redeploy** required

### Viewing Variables

- Variables are shown in list format
- Values are masked with `****` for security
- Hover or click to reveal (requires permissions)

---

## Security Best Practices

### Variable Protection

- ⚠️ **Never commit sensitive values to Git**
- ⚠️ **Use Vercel Environment Variables for all secrets**
- ⚠️ **Review variable access permissions regularly**
- ⚠️ **Rotate passwords and secrets periodically**

### Access Control

- Limit access to Vercel project settings
- Use team roles appropriately
- Audit environment variable changes

### App Passwords

- Use App Passwords (not regular passwords)
- Generate new App Passwords for each environment
- Revoke unused App Passwords

---

## Troubleshooting

### Issue: Variables Not Applied

**Symptoms:**
- Environment variables set but not available in application
- Logs show missing variables

**Solution:**
1. Verify variable names are correct (case-sensitive)
2. Check environment selection (Production/Preview/Development)
3. **Redeploy** after adding variables
4. Check deployment logs for validation errors

### Issue: Variables Visible But Not Working

**Symptoms:**
- Variables show in Vercel but application doesn't use them

**Diagnosis:**
1. Check variable names match code expectations
2. Verify value format (no extra spaces, correct encoding)
3. Check application logs for variable validation
4. Ensure redeploy completed successfully

### Issue: Can't Add Variables

**Symptoms:**
- Add button disabled or no permission

**Solution:**
1. Verify you have project admin or owner role
2. Check Vercel team permissions
3. Contact project owner for access

---

## Quick Reference

### Alert System Variables Checklist

- [ ] `ALERT_EMAIL_FROM` - Sender email address
- [ ] `ALERT_EMAIL_TO` - Recipient email address
- [ ] `SMTP_HOST` - SMTP server hostname
- [ ] `SMTP_PORT` - SMTP server port
- [ ] `SMTP_USER` - SMTP authentication username
- [ ] `SMTP_PASS` - SMTP authentication password (App Password)
- [ ] `ALERTS_ENABLED` - Enable/disable alert system
- [ ] `ALERTS_TEST_MODE` - Enable/disable test mode
- [ ] `ALERT_TEST_SECRET` - Secret token for test endpoint (optional)

---

## Related Documentation

- [ENV_REFERENCE](./ENV_REFERENCE.md) - Complete environment variables reference
- [Alert System Setup](../10-operations/07-alert-system-setup.md) - Alert system configuration
- [Deployment Strategy](./DEPLOYMENT_STRATEGY.md) - Overall deployment process

---

**Last Updated:** 2025-01-04  
**Maintained By:** DevOps Team
