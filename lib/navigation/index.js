/**
 * 🏛️ CENTRALIZED NAVIGATION SYSTEM
 * =================================
 *
 * This is the PUBLIC API for the navigation system.
 *
 * ⚠️ ARCHITECTURAL LAW:
 * All navigation in the application MUST use these exports.
 * Direct usage of Next.js router, window.location, or <a> tags is PROHIBITED.
 *
 * @module lib/navigation
 * @version 1.0.0
 *
 * @example
 * // In a component:
 * import { navigate } from '@/lib/navigation';
 *
 * // Navigate to a route
 * navigate.to('/dashboard');
 *
 * // Navigate with params
 * navigate.updateParams({ page: 2, search: 'test' });
 *
 * // Navigate and refresh server data
 * navigate.to('/dashboard/sales', { refresh: true });
 */

// Core exports
export { NavigationGateway, navigate } from "./NavigationGateway";
export { NavigationProvider, useNavigation } from "./NavigationProvider";

// Constants and helpers
export {
  ROUTES,
  NAVIGATION_METHODS,
  NAVIGATION_ERROR_CODES,
  NAVIGATION_EVENTS,
  PLATFORMS,
  isValidRoute,
  buildUrl,
  parseUrl,
} from "./types";

// Default export is the navigate instance for convenience
export { navigate as default } from "./NavigationGateway";
