/**
 * 🔒 AUTHENTICATION NAVIGATION GUARD
 * ===================================
 *
 * Protects routes that require authentication.
 *
 * @module lib/navigation/guards/authGuard
 */

import { ROUTES } from "../types";

/**
 * Routes that require authentication.
 */
const PROTECTED_ROUTES = ["/dashboard", "/cashier"];

/**
 * Routes that should redirect to dashboard if already logged in.
 */
const AUTH_ROUTES = ["/login"];

/**
 * Create an authentication guard.
 *
 * @param {Function} getAuthState - Function that returns { isAuthenticated, user }
 * @returns {Object} Navigation guard
 */
export function createAuthGuard(getAuthState) {
  return {
    id: "auth-guard",
    priority: 100,

    guard: async (intent) => {
      const { isAuthenticated } = getAuthState();
      const targetPath = intent.to.split("?")[0];

      // Check if going to protected route without auth
      const isProtected = PROTECTED_ROUTES.some((route) =>
        targetPath.startsWith(route)
      );
      if (isProtected && !isAuthenticated) {
        return {
          action: "redirect",
          to: {
            to: ROUTES.LOGIN,
            method: "replace",
            reason: "auth_required",
          },
        };
      }

      // Check if going to auth route while already authenticated
      const isAuthRoute = AUTH_ROUTES.some((route) =>
        targetPath.startsWith(route)
      );
      if (isAuthRoute && isAuthenticated) {
        return {
          action: "redirect",
          to: {
            to: ROUTES.DASHBOARD,
            method: "replace",
            reason: "already_authenticated",
          },
        };
      }

      return { action: "allow" };
    },
  };
}

export default createAuthGuard;
