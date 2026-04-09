# Health Checks

**Document Type:** Operational Runbook  
**Version:** 1.0  
**Status:** Active  
****Date:** 2025-12-27

---

## Purpose

This document describes how to check system health, what signals indicate problems, and what to check first during incidents.

**This is NOT architectural documentation.** This document is for operators and incident responders who need to quickly assess system health and identify problems.

---

## 1. What "Healthy" Means

A healthy system exhibits the following characteristics:

### Application Health

- **Accessible**: Application URL responds with HTTP 200 (not 5xx errors)
- **Fast Response**: Pages load within acceptable timeframes (< 3 seconds for typical pages)
- **No Errors**: No application errors in Vercel logs
- **Deployment Success**: Latest deployment shows "Ready" status in Vercel dashboard

### Database Health

- **Connected**: Application successfully connects to MongoDB Atlas
- **Responsive**: Database queries complete within acceptable timeframes
- **No Connection Errors**: No "MongoDB connection error" messages in logs
- **Cluster Status**: MongoDB Atlas cluster shows "Running" status

### Authentication Health

- **Login Works**: Users can successfully log in
- **Tokens Valid**: JWT tokens are generated and validated correctly
- **Sessions Persist**: Users remain logged in during normal usage
- **No Auth Errors**: No authentication failures in logs (except invalid credentials)

### Data Integrity

- **Sales Recorded**: Sales transactions are successfully saved
- **Inventory Updates**: Stock changes are reflected immediately
- **No Data Loss**: All operations complete without data loss
- **Transactions Succeed**: Database transactions complete successfully

---

## 2. Application Health Checks (Vercel)

### Quick Health Check

**Check:** Can users access the application?

1. Open application URL in browser
2. Verify page loads (not blank, not error page)
3. Check HTTP status code (should be 200)
4. Verify no 5xx errors in browser console

**Healthy Signal:** Page loads, no errors, HTTP 200

**Unhealthy Signal:** Blank page, error page, HTTP 5xx, timeout

### Vercel Dashboard Checks

**Location:** Vercel Dashboard → Project → Deployments

**Check 1: Latest Deployment Status**

- Status should be "Ready" (green)
- Build should have completed successfully
- No build errors or warnings

**Check 2: Function Logs**

- Location: Vercel Dashboard → Project → Functions → Logs
- Look for: Error messages, exceptions, timeouts
- Healthy: No errors, normal request/response logs
- Unhealthy: Repeated errors, exceptions, connection failures

**Check 3: Function Metrics**

- Location: Vercel Dashboard → Project → Analytics
- Check: Response times, error rates, invocation counts
- Healthy: Normal response times, low error rate (< 1%)
- Unhealthy: High response times, high error rate (> 5%)

### Application Startup Health

**Check:** Did the application start successfully?

**Healthy Signal:**
- Vercel deployment shows "Ready"
- No startup errors in logs
- Application responds to requests

**Unhealthy Signal:**
- Deployment shows "Error" or "Failed"
- Startup errors in logs (e.g., "ENV Validation Error")
- Application does not respond to requests
- Process exit errors

**Common Startup Failures:**
- Missing environment variables (fail-fast validation)
- Invalid environment variables (fail-fast validation)
- MongoDB connection failure (application may start but fail on first request)

---

## 3. Database Health Checks (MongoDB Atlas)

### Quick Health Check

**Check:** Is the database accessible?

1. Open MongoDB Atlas Dashboard
2. Navigate to Clusters → [Your Cluster]
3. Verify cluster status is "Running" (green)
4. Check connection string is correct in Vercel environment variables

**Healthy Signal:** Cluster status "Running", connection string valid

**Unhealthy Signal:** Cluster status "Paused" or "Error", connection string invalid

### MongoDB Atlas Dashboard Checks

**Location:** MongoDB Atlas Dashboard → Clusters

**Check 1: Cluster Status**

- Status should be "Running" (green indicator)
- No warnings or errors displayed
- Cluster should not be paused

**Check 2: Connection String**

- Verify connection string format is correct
- Check username and password are valid
- Verify database name matches expected value
- Check network access whitelist includes Vercel IPs

**Check 3: Performance Metrics**

- Location: MongoDB Atlas Dashboard → Metrics
- Check: CPU usage, memory usage, disk usage
- Healthy: Normal resource usage (< 80% capacity)
- Unhealthy: High resource usage (> 90% capacity), slow queries

**Check 4: Network Access**

- Location: MongoDB Atlas Dashboard → Network Access
- Verify: IP whitelist includes Vercel IP ranges (or 0.0.0.0/0 for staging)
- Healthy: Network access configured correctly
- Unhealthy: Network access blocked, IP not whitelisted

### Database Connection Health

**Check:** Can the application connect to the database?

**Healthy Signal:**
- Application logs show "✅ MongoDB connected successfully"
- No connection errors in logs
- Database operations succeed

**Unhealthy Signal:**
- Application logs show "❌ MongoDB connection error"
- Connection timeout errors
- "MongooseError" or "MongoNetworkError" in logs
- Database operations fail

**Common Connection Failures:**
- Invalid `MONGODB_URI` (missing or malformed)
- Network access blocked (IP not whitelisted)
- Database cluster paused or unavailable
- Authentication failure (invalid username/password)

---

## 4. Authentication Health Indicators

### Login Health

**Check:** Can users log in?

1. Attempt to log in with valid credentials
2. Verify login succeeds (redirects to dashboard/cashier page)
3. Check for authentication errors in logs

**Healthy Signal:**
- Login succeeds
- User redirected to appropriate page
- No authentication errors in logs

**Unhealthy Signal:**
- Login fails (even with valid credentials)
- Authentication errors in logs
- "JWT" or "token" errors in logs
- Users cannot access protected pages

### Token Health

**Check:** Are JWT tokens working correctly?

**Healthy Signal:**
- Tokens generated successfully on login
- Tokens validated correctly on protected routes
- Users remain logged in during session
- No token expiration errors (except when token actually expires)

**Unhealthy Signal:**
- Token generation failures
- Token validation failures
- "Invalid token" errors
- Users logged out unexpectedly

### Session Health

**Check:** Do user sessions persist?

**Healthy Signal:**
- Users remain logged in during normal usage
- Sessions persist across page navigation
- No unexpected logouts

**Unhealthy Signal:**
- Users logged out unexpectedly
- Sessions not persisting
- Cookie errors in browser console

### Authentication Configuration Health

**Check:** Is authentication configured correctly?

**Check 1: JWT_SECRET**

- Verify `JWT_SECRET` is set in Vercel environment variables
- Verify `JWT_SECRET` is at least 32 characters long
- Verify `JWT_SECRET` is not the default value in production

**Check 2: SKIP_AUTH**

- Verify `SKIP_AUTH=false` in staging and production
- Verify `SKIP_AUTH` is not set to `true` in production (fail-fast violation)

**Check 3: JWT_EXPIRES_IN**

- Verify `JWT_EXPIRES_IN` is set (default: "1d")
- Verify format is correct (e.g., "1d", "7d", "24h")

**Healthy Signal:**
- All authentication environment variables are set correctly
- No authentication configuration errors in logs

**Unhealthy Signal:**
- Missing or invalid `JWT_SECRET` (application fails to start)
- `SKIP_AUTH=true` in production (application fails to start)
- Authentication configuration errors in logs

---

## 5. Early Warning Signs

These signs indicate potential problems before they become full outages:

### Performance Degradation

**Signals:**
- Response times increasing gradually
- Pages loading slower than usual
- Database queries taking longer
- Function execution times increasing

**Action:** Monitor trends, check resource usage, investigate slow queries

### Intermittent Errors

**Signals:**
- Occasional 5xx errors (not consistent)
- Intermittent connection failures
- Random authentication failures
- Occasional database timeouts

**Action:** Check logs for patterns, verify resource limits, check network stability

### Increased Error Rates

**Signals:**
- Error rate increasing (but still < 5%)
- More exceptions in logs
- More failed requests
- More database connection retries

**Action:** Investigate error patterns, check for recent changes, monitor trends

### Resource Usage Trends

**Signals:**
- CPU usage trending upward
- Memory usage increasing
- Database connection count increasing
- Disk usage approaching limits

**Action:** Monitor trends, plan for scaling, investigate resource leaks

### User Reports

**Signals:**
- Users reporting slow performance
- Users reporting intermittent errors
- Users reporting login issues
- Users reporting data not saving

**Action:** Investigate user reports, check logs for patterns, verify system health

---

## 6. What to Check First During an Incident

When responding to an incident, check these in order:

### Step 1: Application Accessibility (30 seconds)

**Check:** Can users access the application?

1. Open application URL in browser
2. Check HTTP status code
3. Verify page loads (not blank, not error)

**If Unhealthy:**
- Check Vercel deployment status
- Check Vercel function logs
- Check for deployment failures

**If Healthy:** Proceed to Step 2

### Step 2: Application Startup (1 minute)

**Check:** Did the application start successfully?

1. Check Vercel dashboard → Latest deployment status
2. Check Vercel logs for startup errors
3. Look for "ENV Validation Error" messages

**If Unhealthy:**
- Check environment variables in Vercel
- Verify required variables are set
- Check for fail-fast validation errors

**If Healthy:** Proceed to Step 3

### Step 3: Database Connection (1 minute)

**Check:** Can the application connect to the database?

1. Check application logs for "MongoDB connection error"
2. Check MongoDB Atlas dashboard → Cluster status
3. Verify cluster is "Running"

**If Unhealthy:**
- Check MongoDB Atlas cluster status
- Verify `MONGODB_URI` is correct
- Check network access whitelist
- Verify cluster is not paused

**If Healthy:** Proceed to Step 4

### Step 4: Authentication (1 minute)

**Check:** Is authentication working?

1. Attempt to log in with valid credentials
2. Check for authentication errors in logs
3. Verify JWT tokens are generated

**If Unhealthy:**
- Check `JWT_SECRET` is set and valid
- Verify `SKIP_AUTH=false` in production
- Check authentication logs for errors

**If Healthy:** Proceed to Step 5

### Step 5: Core Operations (2 minutes)

**Check:** Are core operations working?

1. Test: Create a product (or view products)
2. Test: Register a sale (or view sales)
3. Test: View inventory
4. Check for operation errors in logs

**If Unhealthy:**
- Check specific operation logs
- Verify database operations are succeeding
- Check for transaction failures

**If Healthy:** System is operational; investigate specific user-reported issues

---

## Health Check Checklist

Use this checklist for routine health checks:

### Daily Health Check (5 minutes)

- [ ] Application URL accessible (HTTP 200)
- [ ] Latest Vercel deployment is "Ready"
- [ ] No errors in Vercel function logs (last 24 hours)
- [ ] MongoDB Atlas cluster status is "Running"
- [ ] No database connection errors in logs
- [ ] Login test succeeds
- [ ] No authentication errors in logs

### Weekly Health Check (15 minutes)

- [ ] All daily checks pass
- [ ] Review Vercel function metrics (response times, error rates)
- [ ] Review MongoDB Atlas metrics (CPU, memory, disk)
- [ ] Check for performance degradation trends
- [ ] Review error logs for patterns
- [ ] Verify environment variables are correct
- [ ] Test core operations (product, sale, inventory)

### Incident Response Check (5 minutes)

- [ ] Application accessibility (Step 1)
- [ ] Application startup (Step 2)
- [ ] Database connection (Step 3)
- [ ] Authentication (Step 4)
- [ ] Core operations (Step 5)

---

## Common Health Issues

### Issue: Application Not Accessible

**Symptoms:**
- HTTP 5xx errors
- Blank page
- Timeout errors

**Checks:**
1. Vercel deployment status
2. Vercel function logs
3. Environment variables
4. Application startup errors

### Issue: Database Connection Failures

**Symptoms:**
- "MongoDB connection error" in logs
- Database operations failing
- Connection timeout errors

**Checks:**
1. MongoDB Atlas cluster status
2. `MONGODB_URI` environment variable
3. Network access whitelist
4. Cluster resource usage

### Issue: Authentication Failures

**Symptoms:**
- Login failures
- Token validation errors
- Users logged out unexpectedly

**Checks:**
1. `JWT_SECRET` environment variable
2. `SKIP_AUTH` setting (must be `false` in production)
3. Authentication logs
4. Token expiration settings

### Issue: Slow Performance

**Symptoms:**
- Pages loading slowly
- Database queries taking long
- High response times

**Checks:**
1. Vercel function metrics
2. MongoDB Atlas performance metrics
3. Resource usage (CPU, memory)
4. Database query performance

---

## Related Documentation

- [System Overview](./01-system-overview.md) - System components and critical dependencies
- [Deployment Strategy](../08-deployment/DEPLOYMENT_STRATEGY.md) - Deployment process
- [Environment Variables Reference](../../ENV_REFERENCE.md) - ENV variable documentation

---

**Document Version:** 1.0  
**Status:** Active  
**Last Updated:** 2025-12-27


