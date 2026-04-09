/**
 * 🏛️ NAVIGATION GATEWAY - THE CENTRAL AUTHORITY
 * ==============================================
 *
 * This is the SINGLE POINT OF TRUTH for all navigation in the application.
 *
 * ⚠️ ARCHITECTURAL LAW:
 * - NO component may navigate directly
 * - ALL navigation MUST go through this gateway
 * - This is NON-NEGOTIABLE
 *
 * @module lib/navigation/NavigationGateway
 * @version 1.0.0
 */

import { ROUTES, NAVIGATION_EVENTS, PLATFORMS, buildUrl } from "./types";

// ============================================================================
// NAVIGATION GATEWAY CLASS (SINGLETON)
// ============================================================================

class NavigationGatewayClass {
  static instance = null;

  constructor() {
    if (NavigationGatewayClass.instance) {
      return NavigationGatewayClass.instance;
    }

    // Internal state
    this._router = null;
    this._pathname = "";
    this._searchParams = new URLSearchParams();
    this._isNavigating = false;
    this._history = [];
    this._guards = [];
    this._listeners = new Set();
    this._platformAdapter = null;

    // Configuration
    this.MAX_HISTORY_SIZE = 50;
    this.DEFAULT_REFRESH_DELAY = 100;

    NavigationGatewayClass.instance = this;
  }

  /**
   * Get the singleton instance.
   * @returns {NavigationGatewayClass}
   */
  static getInstance() {
    if (!NavigationGatewayClass.instance) {
      NavigationGatewayClass.instance = new NavigationGatewayClass();
    }
    return NavigationGatewayClass.instance;
  }

  // ==========================================================================
  // INITIALIZATION
  // ==========================================================================

  /**
   * Initialize the gateway with Next.js router.
   * Called once in the NavigationProvider.
   * @param {Object} router - Next.js router instance
   * @param {string} pathname - Current pathname
   * @param {URLSearchParams} searchParams - Current search params
   */
  initialize(router, pathname, searchParams) {
    this._router = router;
    this._pathname = pathname;
    this._searchParams = searchParams;

    // Detect platform silently
    if (process.env.NODE_ENV === "development") {
      const isElectron = typeof window !== "undefined" && window.electronAPI;
      console.warn(
        `[NavigationGateway] Initialized - Platform: ${isElectron ? "Electron" : "Browser"}`
      );
    }
  }

  /**
   * Update current location (called by NavigationProvider on route change).
   * @param {string} pathname
   * @param {URLSearchParams} searchParams
   */
  updateLocation(pathname, searchParams) {
    this._pathname = pathname;
    this._searchParams = searchParams;
  }

  /**
   * Set platform adapter (Browser or Electron).
   * @param {Object} adapter - Platform adapter
   */
  setPlatformAdapter(adapter) {
    this._platformAdapter = adapter;
    if (process.env.NODE_ENV === "development") {
      console.warn(
        `[NavigationGateway] Platform adapter set: ${adapter.platform}`
      );
    }
  }

  // ==========================================================================
  // CORE NAVIGATION API
  // ==========================================================================

  /**
   * Navigate to a route.
   * This is the PRIMARY navigation method.
   *
   * @param {string} path - Target route
   * @param {Object} options - Navigation options
   * @param {string} [options.method='push'] - 'push' or 'replace'
   * @param {Object} [options.params] - Query parameters
   * @param {boolean} [options.refresh] - Refresh server data after navigation
   * @param {number} [options.refreshDelay] - Delay before refresh (ms)
   * @param {string} [options.source] - Source component (for debugging)
   * @param {string} [options.reason] - Reason for navigation (for debugging)
   * @returns {Promise<Object>} Navigation result
   */
  async to(path, options = {}) {
    const intent = {
      to: path,
      method: options.method || "push",
      params: options.params,
      refresh: options.refresh,
      refreshDelay: options.refreshDelay,
      state: options.state,
      source: options.source,
      reason: options.reason,
    };

    return this._executeNavigation(intent);
  }

  /**
   * Navigate with query parameters (for filters, pagination, etc).
   * @param {string} path - Target route
   * @param {Object} params - Query parameters
   * @param {Object} [options] - Additional options
   * @returns {Promise<Object>}
   */
  async toWithParams(path, params, options = {}) {
    // Clean undefined values
    const cleanParams = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        cleanParams[key] = String(value);
      }
    }

    return this.to(path, { ...options, params: cleanParams });
  }

  /**
   * Update current page's query parameters without changing route.
   * PREFERRED for filters, sorting, pagination.
   *
   * @param {Object} params - New parameters to set
   * @param {Object} [options] - Options
   * @param {boolean} [options.refresh] - Refresh after update
   * @param {string} [options.source] - Source component
   * @returns {Promise<Object>}
   */
  async updateParams(params, options = {}) {
    const currentParams = new URLSearchParams(this._searchParams.toString());

    // Update params
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === "") {
        currentParams.delete(key);
      } else {
        currentParams.set(key, String(value));
      }
    }

    const queryString = currentParams.toString();
    const newPath = queryString
      ? `${this._pathname}?${queryString}`
      : this._pathname;

    return this.to(newPath, {
      method: "push",
      refresh: options.refresh,
      source: options.source,
      reason: "params_update",
    });
  }

  /**
   * Replace current route (no history entry).
   * @param {string} path - Target route
   * @param {Object} [options] - Navigation options
   * @returns {Promise<Object>}
   */
  async replace(path, options = {}) {
    return this.to(path, { ...options, method: "replace" });
  }

  /**
   * Go back in history.
   */
  back() {
    if (this._platformAdapter?.goBack) {
      this._platformAdapter.goBack();
    } else if (typeof window !== "undefined") {
      window.history.back();
    }
  }

  /**
   * Go forward in history.
   */
  forward() {
    if (this._platformAdapter?.goForward) {
      this._platformAdapter.goForward();
    } else if (typeof window !== "undefined") {
      window.history.forward();
    }
  }

  /**
   * Refresh current route's server data.
   * Use sparingly - only when you need fresh server data.
   */
  refresh() {
    if (this._router?.refresh) {
      this._router.refresh();
    }
  }

  // ==========================================================================
  // INTERNAL NAVIGATION EXECUTION
  // ==========================================================================

  /**
   * @private
   */
  async _executeNavigation(intent) {
    const startTime = Date.now();

    // Prevent concurrent navigation
    if (this._isNavigating) {
      console.warn(
        "[NavigationGateway] Navigation already in progress, queuing..."
      );
      await this._waitForNavigation();
    }

    this._isNavigating = true;
    this._emit({ type: NAVIGATION_EVENTS.START, intent });

    // Notify platform adapter
    this._platformAdapter?.onBeforeNavigate?.(intent);

    try {
      // Run guards
      const guardResult = await this._runGuards(intent);

      if (guardResult.action === "block") {
        this._emit({
          type: NAVIGATION_EVENTS.BLOCKED,
          intent,
          reason: guardResult.reason,
        });
        return this._createResult(intent, false, startTime, {
          code: "BLOCKED",
          message: guardResult.reason,
        });
      }

      if (guardResult.action === "redirect") {
        return this._executeNavigation(guardResult.to);
      }

      // Build URL
      const url = buildUrl(intent.to, intent.params);

      // Execute navigation
      if (!this._router) {
        throw new Error("Router not initialized");
      }

      if (intent.method === "replace") {
        this._router.replace(url);
      } else {
        this._router.push(url);
      }

      // Handle refresh (with delay to prevent race condition)
      if (intent.refresh) {
        const delay = intent.refreshDelay ?? this.DEFAULT_REFRESH_DELAY;
        setTimeout(() => {
          this._router?.refresh();
        }, delay);
      }

      // Update history
      this._addToHistory(intent);

      const result = this._createResult(intent, true, startTime);
      this._emit({ type: NAVIGATION_EVENTS.END, result });

      // Notify platform adapter
      this._platformAdapter?.onAfterNavigate?.(result);

      return result;
    } catch (error) {
      const navError = {
        code: "UNKNOWN",
        message: error instanceof Error ? error.message : "Unknown error",
        originalError: error,
      };

      this._emit({ type: NAVIGATION_EVENTS.ERROR, intent, error: navError });
      return this._createResult(intent, false, startTime, navError);
    } finally {
      this._isNavigating = false;
    }
  }

  /**
   * @private
   */
  _createResult(intent, success, startTime, error = null) {
    return {
      success,
      timestamp: Date.now(),
      intent,
      error,
      duration: Date.now() - startTime,
    };
  }

  /**
   * @private
   */
  _addToHistory(intent) {
    const entry = {
      path: intent.to,
      params: intent.params || {},
      timestamp: Date.now(),
      source: intent.source,
    };

    this._history.unshift(entry);

    if (this._history.length > this.MAX_HISTORY_SIZE) {
      this._history.pop();
    }
  }

  /**
   * @private
   */
  async _waitForNavigation() {
    return new Promise((resolve) => {
      const check = () => {
        if (!this._isNavigating) {
          resolve();
        } else {
          setTimeout(check, 10);
        }
      };
      check();
    });
  }

  // ==========================================================================
  // GUARDS
  // ==========================================================================

  /**
   * Register a navigation guard.
   * @param {Object} guard - Guard object with id, priority, and guard function
   * @returns {Function} Unsubscribe function
   */
  addGuard(guard) {
    this._guards.push(guard);
    this._guards.sort((a, b) => b.priority - a.priority);

    return () => {
      this._guards = this._guards.filter((g) => g.id !== guard.id);
    };
  }

  /**
   * @private
   */
  async _runGuards(intent) {
    for (const guard of this._guards) {
      try {
        const result = await guard.guard(intent);
        if (result.action !== "allow") {
          return result;
        }
      } catch (error) {
        console.error(
          `[NavigationGateway] Guard "${guard.id}" threw error:`,
          error
        );
      }
    }

    return { action: "allow" };
  }

  // ==========================================================================
  // EVENTS
  // ==========================================================================

  /**
   * Subscribe to navigation events.
   * @param {Function} listener - Event listener
   * @returns {Function} Unsubscribe function
   */
  subscribe(listener) {
    this._listeners.add(listener);
    return () => {
      this._listeners.delete(listener);
    };
  }

  /**
   * @private
   */
  _emit(event) {
    Array.from(this._listeners).forEach((listener) => {
      try {
        listener(event);
      } catch (error) {
        console.error("[NavigationGateway] Event listener error:", error);
      }
    });
  }

  // ==========================================================================
  // STATE GETTERS
  // ==========================================================================

  get currentPath() {
    return this._pathname;
  }

  get currentParams() {
    return this._searchParams;
  }

  get isNavigating() {
    return this._isNavigating;
  }

  get history() {
    return [...this._history];
  }

  get state() {
    return {
      currentPath: this._pathname,
      currentParams: this._searchParams,
      isNavigating: this._isNavigating,
      history: this._history,
      canGoBack: this._history.length > 1,
      canGoForward: false,
      platform: this._platformAdapter?.platform || PLATFORMS.BROWSER,
    };
  }

  get routes() {
    return ROUTES;
  }

  // ==========================================================================
  // CONVENIENCE METHODS
  // ==========================================================================

  /**
   * Navigate to dashboard with optional filters.
   * @param {string} [section] - Dashboard section
   * @param {Object} [filters] - Filters
   * @returns {Promise<Object>}
   */
  toDashboard(section, filters) {
    const path = section ? `/dashboard/${section}` : ROUTES.DASHBOARD;
    return filters ? this.toWithParams(path, filters) : this.to(path);
  }

  /**
   * Navigate to cashier section.
   * @param {string} [section] - Cashier section
   * @returns {Promise<Object>}
   */
  toCashier(section) {
    const path = section ? `/cashier/${section}` : ROUTES.CASHIER;
    return this.to(path);
  }

  /**
   * Navigate to login (typically after logout).
   * @param {Object} [options]
   * @returns {Promise<Object>}
   */
  toLogin(options = {}) {
    return this.to(ROUTES.LOGIN, {
      refresh: options.refresh,
      method: "replace",
    });
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

/**
 * The global navigation gateway instance.
 * This is the ONLY way to navigate in the application.
 */
export const NavigationGateway = NavigationGatewayClass.getInstance();

/**
 * Shorthand alias for convenience.
 * Usage: navigate.to('/dashboard')
 */
export const navigate = NavigationGateway;

export default NavigationGateway;
