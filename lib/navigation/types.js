/**
 * 🏛️ NAVIGATION SYSTEM - TYPE DEFINITIONS & CONSTANTS
 * ====================================================
 *
 * This file defines the COMPLETE constants for centralized navigation.
 *
 * ⚠️ ARCHITECTURAL LAW:
 * These constants are the ONLY valid way to express navigation intent.
 * Any other form of navigation is PROHIBITED.
 *
 * @module lib/navigation/types
 * @version 1.0.0
 */

// ============================================================================
// ROUTE DEFINITIONS - SINGLE SOURCE OF TRUTH
// ============================================================================

/**
 * All valid routes in the application.
 * This is the SINGLE SOURCE OF TRUTH for routing.
 */
export const ROUTES = {
  // Authentication
  LOGIN: "/login",
  LOGOUT: "/logout",

  // Dashboard
  DASHBOARD: "/dashboard",
  DASHBOARD_SALES: "/dashboard/sales",
  DASHBOARD_PRODUCTS: "/dashboard/products",
  DASHBOARD_CATEGORIES: "/dashboard/categories",
  DASHBOARD_SUBCATEGORIES: "/dashboard/subcategories",
  DASHBOARD_BRANDS: "/dashboard/brands",
  DASHBOARD_SUPPLIERS: "/dashboard/suppliers",
  DASHBOARD_USERS: "/dashboard/users",
  DASHBOARD_INVENTORY: "/dashboard/inventory",
  DASHBOARD_INVENTORY_STOCK_IN: "/dashboard/inventory/stock-in",
  DASHBOARD_INVOICES: "/dashboard/invoices",
  DASHBOARD_ALERTS: "/dashboard/alerts",
  DASHBOARD_FINANCE_PURCHASES: "/dashboard/finance/purchases",

  // Cashier
  CASHIER: "/cashier",
  CASHIER_SALES: "/cashier/sales",
  CASHIER_INVOICES: "/cashier/invoices",
  CASHIER_DAILY_SUMMARY: "/cashier/daily-summary",

  // Invoices (Public)
  INVOICE_PREVIEW: "/invoice",
};

// ============================================================================
// NAVIGATION METHODS
// ============================================================================

/**
 * Navigation methods - the ONLY allowed ways to navigate.
 */
export const NAVIGATION_METHODS = {
  PUSH: "push",
  REPLACE: "replace",
};

// ============================================================================
// NAVIGATION ERROR CODES
// ============================================================================

export const NAVIGATION_ERROR_CODES = {
  INVALID_ROUTE: "INVALID_ROUTE",
  BLOCKED: "BLOCKED",
  NETWORK_ERROR: "NETWORK_ERROR",
  UNKNOWN: "UNKNOWN",
};

// ============================================================================
// NAVIGATION EVENT TYPES
// ============================================================================

export const NAVIGATION_EVENTS = {
  START: "NAVIGATION_START",
  END: "NAVIGATION_END",
  BLOCKED: "NAVIGATION_BLOCKED",
  ERROR: "NAVIGATION_ERROR",
};

// ============================================================================
// PLATFORM TYPES
// ============================================================================

export const PLATFORMS = {
  BROWSER: "browser",
  ELECTRON: "electron",
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if a route is valid.
 * @param {string} route - The route to check
 * @returns {boolean}
 */
export function isValidRoute(route) {
  const validRoutes = Object.values(ROUTES);
  return validRoutes.some((r) => route.startsWith(r));
}

/**
 * Build URL with query parameters.
 * @param {string} path - Base path
 * @param {Object} params - Query parameters
 * @returns {string}
 */
export function buildUrl(path, params = {}) {
  const cleanParams = {};

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      cleanParams[key] = String(value);
    }
  }

  if (Object.keys(cleanParams).length === 0) {
    return path;
  }

  const searchParams = new URLSearchParams(cleanParams);
  return `${path}?${searchParams.toString()}`;
}

/**
 * Parse URL into path and params.
 * @param {string} url - The URL to parse
 * @returns {{ path: string, params: Object }}
 */
export function parseUrl(url) {
  const [path, queryString] = url.split("?");
  const params = {};

  if (queryString) {
    const searchParams = new URLSearchParams(queryString);
    for (const [key, value] of searchParams.entries()) {
      params[key] = value;
    }
  }

  return { path, params };
}
