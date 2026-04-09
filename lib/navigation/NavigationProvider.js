"use client";

/**
 * 🏛️ NAVIGATION PROVIDER
 * ======================
 *
 * This provider initializes and connects the Navigation Gateway
 * to the Next.js App Router.
 *
 * ⚠️ MUST be placed in the root layout.
 *
 * @module lib/navigation/NavigationProvider
 * @version 1.0.0
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useMemo,
} from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { NavigationGateway, navigate } from "./NavigationGateway";
import { PLATFORMS } from "./types";

// ============================================================================
// CONTEXT
// ============================================================================

const NavigationContext = createContext(null);

// ============================================================================
// BROWSER PLATFORM ADAPTER
// ============================================================================

const BrowserPlatformAdapter = {
  platform: PLATFORMS.BROWSER,

  onBeforeNavigate: (_intent) => {
    // Platform adapter hook - can be extended
  },

  goBack: () => {
    window.history.back();
  },

  goForward: () => {
    window.history.forward();
  },

  preventReload: () => {
    const handler = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  },
};

// ============================================================================
// ELECTRON PLATFORM ADAPTER
// ============================================================================

const createElectronPlatformAdapter = () => {
  const electronAPI = typeof window !== "undefined" ? window.electronAPI : null;

  return {
    platform: PLATFORMS.ELECTRON,

    onBeforeNavigate: (_intent) => {
      // Platform adapter hook - can be extended
    },

    onAfterNavigate: (result) => {
      if (electronAPI?.navigation?.notifyNavigation) {
        electronAPI.navigation.notifyNavigation({
          path: result.intent.to,
          success: result.success,
        });
      }
    },

    goBack: () => {
      if (electronAPI?.navigation?.goBack) {
        electronAPI.navigation.goBack();
      } else {
        window.history.back();
      }
    },

    goForward: () => {
      if (electronAPI?.navigation?.goForward) {
        electronAPI.navigation.goForward();
      } else {
        window.history.forward();
      }
    },

    preventReload: () => {
      const handler = (e) => {
        if (e.key === "F5" || (e.ctrlKey && e.key === "r")) {
          e.preventDefault();
          console.warn("[Navigation:Electron] Reload prevented");
        }
      };
      window.addEventListener("keydown", handler);
      return () => window.removeEventListener("keydown", handler);
    },
  };
};

// ============================================================================
// NAVIGATION PROVIDER COMPONENT
// ============================================================================

/**
 * Navigation Provider Component.
 * Wraps the application and provides navigation context.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children
 * @param {boolean} [props.preventAccidentalReload=false] - Prevent F5/Ctrl+R
 * @param {boolean} [props.enableDevTools=false] - Enable navigation dev tools
 */
export function NavigationProvider({
  children,
  preventAccidentalReload = false,
  enableDevTools = false,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isInitialized = useRef(false);

  // Always sync router reference to prevent stale router issues
  useEffect(() => {
    NavigationGateway.initialize(router, pathname, searchParams);
  }, [router, pathname, searchParams]);

  // One-time setup: platform adapter and reload prevention
  useEffect(() => {
    if (!isInitialized.current) {
      // Detect and set platform adapter
      const isElectron = typeof window !== "undefined" && window.electronAPI;
      const adapter = isElectron
        ? createElectronPlatformAdapter()
        : BrowserPlatformAdapter;

      NavigationGateway.setPlatformAdapter(adapter);

      // Prevent accidental reload if enabled
      if (preventAccidentalReload) {
        const cleanup = adapter.preventReload?.();
        if (cleanup) {
          return cleanup;
        }
      }

      isInitialized.current = true;
    }
  }, [preventAccidentalReload]);

  // Update location on route change
  useEffect(() => {
    NavigationGateway.updateLocation(pathname, searchParams);
  }, [pathname, searchParams]);

  // Dev tools logging
  useEffect(() => {
    if (enableDevTools && process.env.NODE_ENV === "development") {
      const unsubscribe = NavigationGateway.subscribe((event) => {
        const styles = {
          NAVIGATION_START: "color: #3498db",
          NAVIGATION_END: "color: #2ecc71",
          NAVIGATION_BLOCKED: "color: #e74c3c",
          NAVIGATION_ERROR: "color: #e74c3c; font-weight: bold",
        };
        console.warn(`%c[Nav:${event.type}]`, styles[event.type] || "", event);
      });

      return unsubscribe;
    }
  }, [enableDevTools]);

  // Context value - intentionally depends on pathname/searchParams to trigger re-renders
  const currentPath = pathname;
  const currentSearch = searchParams?.toString() || "";
  const contextValue = useMemo(
    () => ({
      navigate,
      state: NavigationGateway.state,
      isReady: isInitialized.current,
    }),
    [currentPath, currentSearch]
  );

  return (
    <NavigationContext.Provider value={contextValue}>
      {children}
    </NavigationContext.Provider>
  );
}

// ============================================================================
// HOOK
// ============================================================================

/**
 * Hook to access the navigation system.
 *
 * @returns {{ navigate: NavigationGateway, state: Object, isReady: boolean }}
 *
 * @example
 * const { navigate } = useNavigation();
 * navigate.to('/dashboard');
 */
export function useNavigation() {
  const context = useContext(NavigationContext);

  if (!context) {
    // Return gateway directly if used outside provider (for flexibility)
    return {
      navigate,
      state: NavigationGateway.state,
      isReady: false,
    };
  }

  return context;
}

// ============================================================================
// EXPORTS
// ============================================================================

export { NavigationContext };
export default NavigationProvider;
