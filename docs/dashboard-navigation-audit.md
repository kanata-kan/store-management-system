# Dashboard Navigation Audit

> **Date:** 2026-03-27
> **Scope:** Dashboard Manager section (`/dashboard/**`)
> **Severity:** High — Production UX degradation
> **Auditor:** Senior Architecture Review

---

## 1. Problem Summary

The dashboard manager section exhibits **inconsistent navigation behavior** that manifests as:
- Unexpected redirects to the homepage/login during in-page interactions
- Filter state loss when navigating between filtered views
- Perceived full-page reloads instead of smooth client-side transitions
- Unstable UX when switching between filtered views

**This issue is isolated to the `/dashboard/**` routes.** Cashier pages (`/cashier/**`) and other sections work correctly.

The root cause is a **systemic architectural anti-pattern**: every filter interaction in dashboard pages triggers `router.push()` immediately followed by `router.refresh()`, which causes a race condition between client-side URL updates and server-side full re-renders — including re-execution of authentication checks in the Server Component layout.

---

## 2. Observed Issues

### 2.1 Unexpected Redirects to Homepage/Login

**Classification:** `Unintended server-side redirect during client interaction`

When a user applies a filter or changes pagination, the dashboard layout (`app/dashboard/layout.js`) re-executes its authentication logic server-side. If the cookie/session verification encounters any timing issue (stale token, slow DB lookup, race condition with concurrent requests), the layout calls `redirect("/login")`, ejecting the user from their current context.

**Evidence — `app/dashboard/layout.js:54-57`:**
```js
if (!user) {
  redirect("/login");
}
```

This runs on **every** `router.refresh()` call, which is triggered on **every** filter interaction.

### 2.2 State Loss When Interacting with Filters

**Classification:** `Dual-source state desynchronization`

All dashboard filter components maintain filter values in **two independent sources**:
1. **React local state** (`useState`) — initialized from server props
2. **URL searchParams** — the intended source of truth

When `router.push()` + `router.refresh()` fires, the Server Component re-renders with new `searchParams`, passing new `currentFilters` props to the Client Component. However, the Client Component may **re-mount** (losing local state) or receive **stale props** (due to the push/refresh race condition), causing visible state jumps or resets.

**Evidence — Pattern repeated across 13+ files:**
```js
// ProductsPageClient.js:477-494
const updateFilters = useCallback((newFilters) => {
  const params = new URLSearchParams(searchParams.toString());
  // ... build params ...
  params.set("page", "1");
  router.push(`/dashboard/products?${params.toString()}`);
  router.refresh(); // ← Forces full server re-render
}, [router, searchParams]);
```

**Affected files (all use the same pattern):**
- `app/dashboard/products/ProductsPageClient.js`
- `app/dashboard/sales/SalesPageClient.js`
- `app/dashboard/invoices/InvoicesPageClient.js`
- `app/dashboard/inventory/InventoryPageClient.js`
- `app/dashboard/alerts/AlertsPageClient.js`
- `app/dashboard/brands/BrandsPageClient.js`
- `app/dashboard/categories/CategoriesPageClient.js`
- `app/dashboard/subcategories/SubCategoriesPageClient.js`
- `app/dashboard/suppliers/SuppliersPageClient.js`
- `app/dashboard/users/UsersPageClient.js`
- `app/dashboard/guarantees/GuaranteesPageClient.js`
- `app/dashboard/finance/purchases/SupplierPurchasesPageClient.js`

### 2.3 Full Page Reloads Instead of Client-Side Navigation

**Classification:** `Forced server re-render via router.refresh() abuse`

`router.refresh()` in Next.js App Router **re-fetches all Server Components** in the current route tree without a full browser reload, but it does cause:
- Complete re-execution of `layout.js` (including auth)
- New `fetchWithCookies()` calls for ALL data (with `cache: "no-store"`)
- Full React reconciliation of the server component tree
- Visual "flash" as the entire page content re-renders

This gives users the **perception** of a full page reload even though the browser doesn't technically reload.

### 2.4 Inconsistency Between Pagination and Filter Navigation

**Classification:** `Inconsistent navigation strategy within same page`

The `Pagination` component (`components/ui/pagination/Pagination.js`) uses:
```js
router.push(`${pathname}?${params.toString()}`);
// NO router.refresh()
```

But filter components use:
```js
router.push(`/dashboard/products?${params.toString()}`);
router.refresh(); // ← Added here
```

This means pagination works smoothly (client-side only), while filter changes cause a jarring full server re-render. The inconsistency creates unpredictable UX.

---

## 3. Root Cause Analysis

### RC-1: `router.push()` + `router.refresh()` Race Condition (CRITICAL)

**The primary root cause.** Every filter interaction across all 13+ dashboard pages calls:

```js
router.push(newUrl);
router.refresh();
```

This creates a **race condition**:
1. `router.push()` initiates a client-side soft navigation (URL change + React Server Component streaming)
2. `router.refresh()` immediately fires, requesting a FULL re-render of all Server Components
3. Both operations compete — the refresh may arrive before the push has settled
4. The server layout re-executes auth checks during the refresh
5. If any timing issue occurs (slow DB, stale cookie reference), `redirect("/login")` fires

**Why this only affects dashboard (not cashier):**
The cashier section likely has simpler filter patterns or doesn't use the `router.push()` + `router.refresh()` combination. The dashboard has complex, multi-field filters that trigger this pattern frequently.

### RC-2: Server Component Layout Auth Re-execution on Every Interaction

`app/dashboard/layout.js` is an `async` Server Component that:
1. Calls `cookies()` to read the session token
2. Calls `AuthService.getUserFromSession()` to verify the token against the database
3. Calls `redirect("/login")` if verification fails
4. Calls `redirect("/cashier")` if user is not a manager

This executes on **every** `router.refresh()` call. With filters triggering refresh on every interaction, this means:
- **Every filter change = 1 auth DB query**
- **Every quick filter click = 1 auth DB query**
- **Every pagination change from filter pages = 1 auth DB query** (when refresh is present)

If the DB is slow, the session has microsecond-level expiry edge cases, or the cookie parsing fails transiently, the user gets redirected.

### RC-3: Centralized Navigation System Bypassed Entirely

The codebase has a well-designed `NavigationGateway` singleton (`lib/navigation/NavigationGateway.js`) that:
- Provides `navigate.to()`, `navigate.updateParams()`, `navigate.refresh()`
- Includes navigation guards, event system, and platform adapters
- Has explicit documentation stating: *"ALL navigation MUST go through this gateway"*

**However, 100% of dashboard filter components bypass this system** and use `useRouter()` + `router.push()` directly. This defeats:
- Centralized navigation control
- Guard execution (e.g., preventing navigation during unsaved changes)
- Event tracking and debugging
- The concurrency protection (`_isNavigating` flag)

### RC-4: `fetchWithCookies` Uses `cache: "no-store"` Globally

```js
// lib/utils/fetchWithCookies.js:109-114
const response = await fetch(apiUrl, {
  headers: { Cookie: cookieHeader },
  cache: "no-store", // Always fetch fresh data
});
```

Combined with `router.refresh()`, this means ZERO caching benefit. Every interaction triggers fresh API calls for ALL data on the page (products + brands + categories + subcategories in the products page = 4 API calls per filter change).

### RC-5: Missing Next.js Edge Middleware

There is **no `middleware.ts`** at the project root. Auth is handled exclusively inside `app/dashboard/layout.js`. This means:
- Auth checks happen INSIDE the rendering pipeline, not before it
- If auth fails mid-render, the server component tree partially renders then redirects
- There's no lightweight auth gate before expensive server rendering begins

---

## 4. Architectural Diagnosis

### 4.1 Navigation Architecture Assessment

| Aspect | Current State | Assessment |
|--------|--------------|------------|
| Navigation Gateway | Well-designed singleton | ⚠️ **Unused** — bypassed by all dashboard components |
| Filter Navigation | `router.push()` + `router.refresh()` | ❌ **Anti-pattern** — race condition |
| Pagination Navigation | `router.push()` only | ✅ Correct pattern |
| Sidebar Navigation | `<Link>` with `prefetch={true}` | ✅ Correct pattern |
| Auth Redirects | Server-side `redirect()` in layout | ⚠️ **Over-triggered** — runs on every refresh |
| State Management | `useState` + URL searchParams (dual) | ⚠️ **Desynchronization risk** |

### 4.2 Data Flow Diagram (Current — Problematic)

```
User clicks filter
  → useState updates (local)
  → router.push(newUrl)          ← Client-side URL change
  → router.refresh()             ← IMMEDIATELY triggers server re-render
    → layout.js re-executes
      → cookies() reads token
      → AuthService.getUserFromSession(token)  ← DB call on EVERY filter change
      → IF fails → redirect("/login")          ← USER EJECTED
    → page.js re-executes
      → fetchWithCookies (4+ API calls, no cache)
      → Returns new props to Client Component
    → Client Component may re-mount (state reset)
```

### 4.3 Component Boundary Analysis

```
RootLayout (Server)
  └─ NavigationWrapper (Client) ← Wraps with NavigationProvider
    └─ DashboardLayout (Server) ← Auth check HERE, re-runs on refresh
      └─ DashboardLayoutClient (Client) ← SidebarProvider
        └─ Sidebar (stable)
        └─ TopBar (stable)
        └─ ContentWrapper
          └─ page.js (Server) ← Data fetching, re-runs on refresh
            └─ *PageClient (Client) ← Filters, uses router.push + refresh
            └─ *Table (Client) ← Display
            └─ Pagination (Client) ← Uses router.push only (correct)
```

The critical boundary is between `DashboardLayout` (Server) and the page content. Every `router.refresh()` crosses this boundary, re-executing auth.

### 4.4 Why Cashier Pages Work Correctly

The cashier section likely uses one of:
- Client-side-only filter management (no `router.refresh()`)
- Simpler page structures without the push+refresh pattern
- Different layout auth patterns

The dashboard's complexity (13+ pages with filters, all using the anti-pattern) amplifies the probability of race conditions.

---

## 5. Recommended Solution

### 5.1 Core Fix: Eliminate `router.refresh()` from Filter Navigation

**The single most impactful change.** In Next.js App Router, `router.push()` to a URL with different `searchParams` already triggers:
1. Client-side URL update
2. Server Component re-render for the **page** (NOT the layout, if params only changed)
3. Fresh data fetching in the page's Server Component

`router.refresh()` is **not needed** and is actively harmful here. Removing it:
- Eliminates the race condition
- Prevents layout re-execution (auth doesn't re-run)
- Provides smooth client-side transitions
- Reduces server load (no redundant auth + data fetches)

**Pattern to replace:**
```js
// ❌ BEFORE (anti-pattern)
router.push(`/dashboard/products?${params.toString()}`);
router.refresh();

// ✅ AFTER (correct)
router.push(`/dashboard/products?${params.toString()}`);
```

### 5.2 Migrate Filter Navigation to NavigationGateway

Since the codebase already has a well-designed `NavigationGateway`, all filter components should use it:

```js
// ✅ RECOMMENDED (using existing gateway)
import { navigate } from "@/lib/navigation";

const updateFilters = useCallback((newFilters) => {
  navigate.updateParams({
    ...newFilters,
    page: "1",
  });
}, []);
```

Benefits:
- Centralized navigation control
- Built-in concurrency protection (`_isNavigating`)
- Event tracking for debugging
- Guard support for unsaved changes
- Consistent behavior across all pages

### 5.3 Add Edge Middleware for Auth

Create `middleware.ts` at the project root to handle auth at the edge:

```ts
// middleware.ts (conceptual — do not implement yet)
export function middleware(request) {
  const token = request.cookies.get("session_token");
  if (!token && request.nextUrl.pathname.startsWith("/dashboard")) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}
```

This provides a lightweight auth gate BEFORE server rendering begins, reducing the likelihood of mid-render redirects. The layout can still verify the full session, but the middleware catches the obvious cases early.

### 5.4 Unify State Management Strategy

**URL as single source of truth for filters:**

```
URL searchParams (source of truth)
  → Server Component reads searchParams, fetches data
  → Client Component receives data + currentFilters as props
  → Local useState ONLY for form input state (typing, before submit)
  → On submit: navigate.updateParams() → URL updates → Server re-renders
```

This eliminates dual-source desynchronization.

### 5.5 Add `dynamic = 'force-dynamic'` Consistently

Currently only `dashboard/page.js` and finance pages have `export const dynamic = 'force-dynamic'`. All dashboard pages that use `cookies()` via `fetchWithCookies` should have this to ensure consistent behavior:

```js
export const dynamic = 'force-dynamic';
```

---

## 6. Refactoring Plan (Step-by-step)

### Phase 1: Critical Fix — Eliminate Race Condition (Priority: URGENT)

| Step | Action | Files | Risk |
|------|--------|-------|------|
| 1.1 | Remove `router.refresh()` after `router.push()` in ALL filter `updateFilters` functions | 13 *PageClient files | Low — push already triggers server re-render |
| 1.2 | Remove `router.refresh()` after `router.push()` in ALL `handleResetFilters` functions | 13 *PageClient files | Low |
| 1.3 | Keep standalone `router.refresh()` calls (e.g., "Actualiser" button) as-is | — | — |
| 1.4 | Test: Verify filters work with push-only across all 13 pages | All dashboard pages | — |

**Estimated effort:** 1-2 hours
**Risk:** Low — removing refresh may cause stale data in edge cases, but push already triggers re-render

### Phase 2: Migrate to NavigationGateway (Priority: HIGH)

| Step | Action | Files | Risk |
|------|--------|-------|------|
| 2.1 | Replace `useRouter()` + `router.push()` with `navigate.updateParams()` in filter components | 13 *PageClient files | Medium — requires testing each page |
| 2.2 | Replace `useRouter()` + `router.push()` with `navigate.to()` in reset handlers | 13 *PageClient files | Medium |
| 2.3 | Replace `router.refresh()` standalone calls with `navigate.refresh()` | 13 *PageClient files | Low |
| 2.4 | Remove `useRouter` and `useSearchParams` imports from migrated files | 13 *PageClient files | Low |
| 2.5 | Verify NavigationGateway's `updateParams` correctly reads current searchParams | `lib/navigation/NavigationGateway.js` | Low |

**Estimated effort:** 3-4 hours
**Risk:** Medium — NavigationGateway singleton may have stale router references; verify initialization flow

### Phase 3: Add Edge Middleware (Priority: MEDIUM)

| Step | Action | Files | Risk |
|------|--------|-------|------|
| 3.1 | Create `middleware.ts` at project root with basic session token check | New file | Low |
| 3.2 | Configure matcher for `/dashboard/**` and `/cashier/**` routes | `middleware.ts` | Low |
| 3.3 | Simplify `app/dashboard/layout.js` — remove redundant null-token redirect | `app/dashboard/layout.js` | Medium — must keep role check |
| 3.4 | Test auth flow end-to-end (login → dashboard → filter → logout → redirect) | — | — |

**Estimated effort:** 2-3 hours
**Risk:** Medium — middleware runs on every request; must be lightweight

### Phase 4: Consistency Improvements (Priority: LOW)

| Step | Action | Files | Risk |
|------|--------|-------|------|
| 4.1 | Add `export const dynamic = 'force-dynamic'` to all dashboard pages using cookies | ~10 page.js files | Low |
| 4.2 | Ensure Pagination component uses `navigate.updateParams()` | `components/ui/pagination/Pagination.js` | Low |
| 4.3 | Add ESLint rule to prevent direct `router.push` in dashboard components | `.eslintrc.navigation.js` (already exists) | Low |
| 4.4 | Audit remaining `router.push` usage in `components/domain/**` | ~38 files | Medium |

**Estimated effort:** 3-4 hours
**Risk:** Low

---

## 7. Risks & Edge Cases

### 7.1 Phase 1 Risk: Stale Data After Filter Change

**Risk:** Removing `router.refresh()` might cause pages to show cached data after filter changes.

**Mitigation:** In Next.js App Router, `router.push()` to a new URL (with different searchParams) already triggers a new server render for the page component. Since `fetchWithCookies` uses `cache: "no-store"`, fresh data will be fetched. However, **the layout will NOT re-execute**, which is the desired behavior (no auth re-check).

**Verification:** After Phase 1, test that:
1. Filter changes show updated data
2. Pagination shows updated data
3. No redirect to login occurs during filter interactions
4. Auth still works on initial page load and hard refresh

### 7.2 Phase 2 Risk: NavigationGateway Stale Router Reference

**Risk:** The `NavigationGateway` singleton stores `this._router` from the initial `useRouter()` call. If React re-renders the `NavigationProvider`, the router reference might become stale.

**Mitigation:** The `NavigationProvider` already handles this:
```js
useEffect(() => {
  if (!isInitialized.current) {
    NavigationGateway.initialize(router, pathname, searchParams);
    isInitialized.current = true;
  }
}, [router, preventAccidentalReload]);
```

However, `isInitialized.current` prevents re-initialization. If the router object changes (which it does on re-render in Next.js), the gateway holds a stale reference.

**Fix required:** Update the initialization to always sync the router:
```js
useEffect(() => {
  NavigationGateway.initialize(router, pathname, searchParams);
  // ... platform adapter setup only once
}, [router]);
```

### 7.3 Phase 3 Risk: Middleware Performance

**Risk:** Edge middleware runs on EVERY request to matched routes. If it performs DB calls, it adds latency.

**Mitigation:** Middleware should ONLY check cookie existence (no DB calls). Full session verification stays in the layout. Middleware acts as a fast-fail gate for obviously unauthenticated requests.

### 7.4 Edge Case: Concurrent Filter Changes

**Risk:** User rapidly clicks multiple filters. Each triggers `navigate.updateParams()`.

**Mitigation:** The `NavigationGateway` already has concurrency protection:
```js
if (this._isNavigating) {
  await this._waitForNavigation();
}
```

This queues concurrent navigations, preventing race conditions.

### 7.5 Edge Case: Browser Back/Forward with Filters

**Risk:** User navigates back/forward in browser history. Filter UI state (useState) doesn't match URL.

**Mitigation:** Client components initialize state from `currentFilters` props (derived from `searchParams`). On back/forward navigation, the Server Component re-renders with the historical `searchParams`, passing correct `currentFilters` to the client. **However**, if the client component doesn't re-mount, useState keeps the old values.

**Fix required (Phase 4):** Add a `useEffect` to sync local state when `currentFilters` prop changes:
```js
useEffect(() => {
  setStockLevel(currentFilters?.stockLevel || "");
  setBrandId(currentFilters?.brandId || "");
  // ... etc
}, [currentFilters]);
```

---

## 8. Final Engineering Notes

### 8.1 Architecture Summary

The dashboard navigation issues stem from a **single systemic anti-pattern** (`router.push()` + `router.refresh()`) that was likely introduced early and propagated across 13+ pages via copy-paste. The fix is straightforward and surgical — remove `router.refresh()` from filter navigation, and migrate to the existing `NavigationGateway`.

### 8.2 Why This Only Affects Dashboard

1. **Volume:** 13+ pages with complex, multi-field filters that all trigger the anti-pattern
2. **Auth in layout:** Dashboard layout has server-side auth that re-executes on every refresh
3. **Data complexity:** Each page fetches 2-4 API endpoints, amplifying the refresh cost
4. **User interaction frequency:** Filters are used frequently, multiplying race condition probability

### 8.3 The Existing NavigationGateway Is Sound

The `lib/navigation/NavigationGateway.js` is well-architected:
- Singleton pattern with proper initialization
- Concurrency protection
- Guard system for blocking navigation
- Event system for debugging
- Platform abstraction (Browser/Electron)

**It just needs to be used.** The gap is between architecture and implementation — the gateway was built but never adopted by the dashboard filter components.

### 8.4 Severity Classification

| Issue | Severity | Impact | Fix Complexity |
|-------|----------|--------|----------------|
| `router.refresh()` race condition | **Critical** | User ejected to login | Simple removal |
| NavigationGateway bypass | **High** | No centralized control | Medium refactor |
| Missing edge middleware | **Medium** | Slow auth, no fast-fail | New file |
| Dual state sources | **Medium** | State desync on back/forward | useEffect sync |
| Missing `force-dynamic` | **Low** | Inconsistent caching | One-line per file |

### 8.5 Key Metrics to Monitor Post-Fix

1. **Zero unexpected redirects** during filter interactions
2. **No auth DB queries** triggered by filter changes (layout should not re-execute)
3. **Consistent navigation timing** — filter changes should feel instant (client-side only)
4. **NavigationGateway event logs** should show all navigation flowing through the gateway

### 8.6 Files Inventory (Affected)

**Critical (Phase 1 — remove `router.refresh()`):**
- `app/dashboard/products/ProductsPageClient.js`
- `app/dashboard/sales/SalesPageClient.js`
- `app/dashboard/invoices/InvoicesPageClient.js`
- `app/dashboard/inventory/InventoryPageClient.js`
- `app/dashboard/alerts/AlertsPageClient.js`
- `app/dashboard/brands/BrandsPageClient.js`
- `app/dashboard/categories/CategoriesPageClient.js`
- `app/dashboard/subcategories/SubCategoriesPageClient.js`
- `app/dashboard/suppliers/SuppliersPageClient.js`
- `app/dashboard/users/UsersPageClient.js`
- `app/dashboard/guarantees/GuaranteesPageClient.js`
- `app/dashboard/finance/purchases/SupplierPurchasesPageClient.js`
- `app/dashboard/invoices/InvoiceTable.js`

**Medium (Phase 2 — migrate to NavigationGateway):**
- Same files as above + `components/ui/pagination/Pagination.js`

**Low (Phase 3-4 — middleware + consistency):**
- New: `middleware.ts`
- `app/dashboard/layout.js`
- `lib/navigation/NavigationProvider.js`
- ~10 `page.js` files (add `force-dynamic`)

---

> **⏳ Status:** Audit complete. Awaiting confirmation to proceed with implementation.
>
> **Recommended starting point:** Phase 1 (remove `router.refresh()`) — immediate, low-risk, high-impact fix.
