/**
 * Theme Provider Wrapper
 *
 * Client Component wrapper for styled-components ThemeProvider.
 * Required because ThemeProvider uses React Context which only works in Client Components.
 */

"use client";

import { ThemeProvider } from "styled-components";
import { theme } from "@/styles/theme.js";
import GlobalStyles from "@/styles/GlobalStyles.js";
import { ToastProvider } from "@/components/ui/toast";
import { RouteProgress } from "@/components/ui/loading";
import { EnvironmentBanner } from "@/components/ui/environment-banner";

export default function ThemeProviderWrapper({ children }) {
  return (
    <ThemeProvider theme={theme}>
      <GlobalStyles />
      <ToastProvider>
        <EnvironmentBanner />
        <RouteProgress />
        {children}
      </ToastProvider>
    </ThemeProvider>
  );
}

