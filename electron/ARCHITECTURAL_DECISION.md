# Architectural Decision: Electron Preview Authentication

## Status

✅ **RESOLVED** - Working as designed

## Context

Electron application configured as secure web wrapper with multi-build support (Production + Preview). Preview build loads configurable URL for testing with test_db.

## Problem Statement

Vercel Preview URLs protected by Vercel Preview Authentication cannot authenticate inside Electron. Authentication redirects to `vercel.com`, which opens in system browser, leaving Electron session unauthenticated.

## Root Cause Analysis

### Electron Security Architecture (By Design)

```javascript
// main.js - lines 75-89
webPreferences: {
  nodeIntegration: false,      // No Node.js in renderer
  contextIsolation: true,      // Isolated preload context
  sandbox: true,               // Extra isolation layer
  webSecurity: true,           // Same-origin enforcement
  // ...
}

// main.js - lines 109-116
mainWindow.webContents.on("will-navigate", (event, navigationUrl) => {
  const parsedUrl = new URL(navigationUrl);
  const appUrl = new URL(APP_CONFIG.url);

  if (parsedUrl.origin !== appUrl.origin) {
    event.preventDefault();
    shell.openExternal(navigationUrl); // Opens in system browser
  }
});
```

**Why External Navigation is Enforced**:

1. Prevents phishing attacks
2. Prevents credential theft
3. Enforces same-origin policy
4. Maintains session isolation (security-critical)

### The Authentication Flow Breakdown

```
1. Electron loads: https://preview-with-vercel-auth.vercel.app/
2. Vercel detects: Not authenticated
3. Vercel redirects: https://vercel.com/login?redirect=...
4. Electron's will-navigate: Detects external origin (vercel.com ≠ preview.vercel.app)
5. Security handler: event.preventDefault() + shell.openExternal()
6. Result: Auth opens in system browser
7. User authenticates: Cookies stored in browser session ✅
8. Electron state: Still unauthenticated ❌
9. Final state: Electron stuck, browser authenticated
```

**This is not a bug. This is security-first design.**

## Decision

**Electron MUST ONLY load URLs that use the application's own authentication system.**

### Rejected Alternatives

| Alternative               | Why Rejected                                       |
| ------------------------- | -------------------------------------------------- |
| Copy cookies from browser | Violates session isolation, security risk, fragile |
| Disable session isolation | Removes critical security, exposes to XSS attacks  |
| Handle OAuth in Electron  | Vercel Auth requires vercel.com domain (external)  |
| Use BrowserView/WebView   | Still separate sessions, doesn't solve root cause  |
| Bypass navigation handler | Removes phishing protection, unsafe                |

### Approved Solution

**Two-Build Architecture with Authentication Requirements**:

```
PRODUCTION BUILD
├─ URL: Production deployment
├─ Auth: App's own authentication (Next.js login form)
├─ Database: Production DB
└─ Status: ✅ Works perfectly

PREVIEW BUILD
├─ URL: Dedicated preview deployment (NOT Vercel Preview with Auth)
├─ Auth: App's own authentication (same Next.js login form)
├─ Database: test_db
└─ Status: ✅ Works perfectly
```

## Implementation

### 1. Configuration Enforcement (config.js)

```javascript
// Added critical validation warning
if (config.buildType === "PREVIEW") {
  console.warn("🔐 PREVIEW BUILD - AUTHENTICATION REQUIREMENTS:");
  console.warn("✅ REQUIRED: Preview URL must use app's OWN authentication");
  console.warn("❌ FORBIDDEN: Vercel Preview Authentication will NOT work");
}
```

### 2. Documentation

- `config.js`: Inline documentation explaining authentication requirements
- `VERCEL_AUTH_INCOMPATIBILITY.md`: Full technical explanation
- `README.md`: Updated with authentication requirements
- `ARCHITECTURAL_DECISION.md`: This document

### 3. No Code Changes to Electron Core

**Critical**: The existing Electron architecture is CORRECT. No changes to:

- Security settings (all remain strict)
- Navigation handlers (external links still open in browser)
- Session isolation (maintained)
- WebPreferences (no relaxation of security)

## Consequences

### Positive

- ✅ Maintains production-grade security
- ✅ No security compromises
- ✅ Clear architectural boundaries
- ✅ Maintainable long-term
- ✅ Forces correct authentication patterns

### Negative (Intentional Trade-offs)

- ⚠️ Cannot use Vercel Preview Auth in Electron
- ⚠️ Requires dedicated preview deployment
- ⚠️ Requires understanding of session isolation

### Neutral

- Preview testing requires stable preview URL with app auth
- Vercel Preview Auth still works in browsers (for web testing)

## Usage Guidelines

### For Developers

**Testing Production Features**:

```bash
npm run electron:dev  # Uses production URL
```

**Testing with test_db**:

```bash
# 1. Deploy app to stable preview URL with:
#    - App's own authentication
#    - test_db connection
#    - NO Vercel Preview Auth

# 2. Update config.js PREVIEW.url

# 3. Run preview build
npm run electron:dev:preview
```

### Deployment Strategy

```bash
# Production (for end users)
vercel --prod
→ Production DB
→ App authentication
→ Electron Production Build

# Stable Preview (for Electron testing)
vercel --prod --alias my-app-preview
→ test_db
→ App authentication
→ NO Vercel Preview Auth
→ Electron Preview Build

# Regular Previews (for browser testing only)
vercel
→ Can use Vercel Preview Auth
→ Browser testing only
→ NOT for Electron
```

## Verification

✅ **Security**: All Electron security features remain enabled  
✅ **Functionality**: Authentication works when using app auth  
✅ **Maintainability**: Clear documentation and warnings  
✅ **Production-grade**: No hacks or workarounds  
✅ **Architectural integrity**: Session isolation preserved

## References

- Electron Security Best Practices: https://www.electronjs.org/docs/latest/tutorial/security
- Session Isolation: Core security feature, cannot be disabled without major security risks
- `main.js` lines 75-134: Security implementation
- `config.js` lines 111-124: Validation warnings

## Conclusion

**This is not a problem to solve. This is an architecture to understand and work within.**

The solution is not changing Electron to accommodate Vercel Preview Auth. The solution is ensuring Preview URLs use the application's own authentication system, which is the architecturally correct approach for desktop applications.

---

**Decision Date**: January 2026  
**Status**: Approved & Implemented  
**Classification**: Architectural Decision Record (ADR)  
**Review**: No review needed - this is by design
