"use client";

/**
 * Navigation Wrapper Component
 * ============================
 *
 * Wraps children with NavigationProvider.
 * Required because layout.js is a Server Component.
 *
 * @module components/NavigationWrapper
 */

import { Suspense } from "react";
import { NavigationProvider } from "@/lib/navigation";

/**
 * Navigation wrapper that provides centralized navigation context.
 *
 * @param {Object} props
 * @param {React.ReactNode} props.children
 */
export default function NavigationWrapper({ children }) {
  return (
    <Suspense fallback={null}>
      <NavigationProvider
        enableDevTools={process.env.NODE_ENV === "development"}
      >
        {children}
      </NavigationProvider>
    </Suspense>
  );
}
