/**
 * Theme configuration for styled-components
 * Contains color palette, typography, spacing, and other design tokens
 */

export const theme = {
  colors: {
    // Primary brand colors - Deep professional blue
    primary: "#1e40af",
    primaryHover: "#1e3a8a",
    primaryLight: "#dbeafe",

    // Accent colors
    secondary: "#4f46e5",
    accent: "#7c3aed",

    // Status colors - Softer, calmer
    success: "#059669",
    successLight: "#d1fae5",
    warning: "#d97706",
    warningLight: "#fef3c7",
    error: "#dc2626",
    errorLight: "#fee2e2",
    // Critical stock color (between warning and error)
    // Used for "Stock critique" (0 < stock <= 50% threshold)
    critical: "#ea580c", // Orange-red, more urgent than warning but less than error
    criticalLight: "#fed7aa", // Light orange for backgrounds
    info: "#2563eb",
    infoLight: "#dbeafe",

    // Neutral palette - Premium grays
    background: "#f8fafc",
    surface: "#ffffff",
    surfaceHover: "#f8fafc",
    foreground: "#0f172a",
    foregroundSecondary: "#334155",

    // Muted and borders
    muted: "#64748b",
    mutedLight: "#94a3b8",
    border: "#e2e8f0",
    borderLight: "#f1f5f9",

    // Sidebar - Rich dark theme
    sidebarBg: "#0f172a",
    sidebarSurface: "#1e293b",
    sidebarBorder: "#334155",
    sidebarText: "#cbd5e1",
    sidebarTextActive: "#ffffff",
    sidebarMuted: "#64748b",
    sidebarHover: "#1e293b",
    sidebarActiveGradient: "linear-gradient(90deg, #1e40af 0%, #3b82f6 100%)",

    // Elevation backgrounds (for layered effect)
    elevation1: "#ffffff",
    elevation2: "#f8fafc",
    elevation3: "#f1f5f9",

    // Overlay and glassmorphism effects
    overlay: "rgba(0, 0, 0, 0.6)", // Modal overlay backdrop
    glassmorphism: "rgba(255, 255, 255, 0.2)", // Glassmorphism effect
    glassmorphismHover: "rgba(255, 255, 255, 0.3)", // Glassmorphism hover state
  },
  spacing: {
    xs: "0.25rem",
    sm: "0.5rem",
    md: "1rem",
    lg: "1.5rem",
    xl: "2rem",
    xxl: "3rem",
  },
  typography: {
    fontFamily: {
      sans: 'var(--font-inter), "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      mono: '"JetBrains Mono", Menlo, Monaco, "Courier New", monospace',
    },
    fontSize: {
      xs: "0.75rem",
      sm: "0.875rem",
      base: "1rem",
      lg: "1.125rem",
      xl: "1.25rem",
      "2xl": "1.5rem",
      "3xl": "1.875rem",
      "4xl": "2.25rem",
    },
    fontWeight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 700,
    },
    variants: {
      pageTitle: {
        fontSize: "2xl",
        fontWeight: 700,
        lineHeight: 1.2,
        letterSpacing: "-0.02em",
      },
      sectionTitle: {
        fontSize: "xl",
        fontWeight: 600,
        lineHeight: 1.3,
      },
      cardTitle: {
        fontSize: "lg",
        fontWeight: 600,
        lineHeight: 1.4,
      },
      body: {
        fontSize: "base",
        fontWeight: 400,
        lineHeight: 1.6,
      },
      caption: {
        fontSize: "sm",
        fontWeight: 400,
        lineHeight: 1.5,
        color: "muted",
      },
    },
  },
  breakpoints: {
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1280px",
    "2xl": "1536px",
  },
  container: {
    sm: "640px",
    md: "768px",
    lg: "1024px",
    xl: "1200px",
    form: "800px", // Specific width for forms
  },
  borderRadius: {
    sm: "0.25rem",
    md: "0.5rem",
    lg: "0.75rem",
    xl: "1rem",
    full: "9999px",
  },
  shadows: {
    xs: "0 1px 2px 0 rgba(0, 0, 0, 0.04)",
    sm: "0 1px 3px 0 rgba(0, 0, 0, 0.06), 0 1px 2px -1px rgba(0, 0, 0, 0.06)",
    md: "0 4px 8px -2px rgba(0, 0, 0, 0.08), 0 2px 4px -2px rgba(0, 0, 0, 0.04)",
    lg: "0 12px 20px -4px rgba(0, 0, 0, 0.1), 0 4px 8px -4px rgba(0, 0, 0, 0.06)",
    xl: "0 20px 32px -8px rgba(0, 0, 0, 0.12), 0 8px 16px -6px rgba(0, 0, 0, 0.06)",
    "2xl": "0 28px 56px -16px rgba(0, 0, 0, 0.2)",
    inner: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.04)",

    // Premium elevation presets
    card: "0 1px 3px rgba(0, 0, 0, 0.04), 0 1px 2px rgba(0, 0, 0, 0.06)",
    cardHover:
      "0 8px 24px -4px rgba(0, 0, 0, 0.1), 0 4px 8px -4px rgba(0, 0, 0, 0.06)",
    dropdown:
      "0 12px 28px -4px rgba(0, 0, 0, 0.14), 0 4px 10px -4px rgba(0, 0, 0, 0.06)",
    modal: "0 28px 56px -16px rgba(0, 0, 0, 0.22)",
    sidebar: "4px 0 24px -2px rgba(0, 0, 0, 0.12)",
  },
  motion: {
    duration: {
      instant: "0ms",
      fast: "150ms",
      normal: "200ms",
      slow: "300ms",
      slower: "500ms",
    },
    easing: {
      easeIn: "cubic-bezier(0.4, 0, 1, 1)",
      easeOut: "cubic-bezier(0, 0, 0.2, 1)",
      easeInOut: "cubic-bezier(0.4, 0, 0.2, 1)",
      spring: "cubic-bezier(0.68, -0.55, 0.265, 1.55)",
    },
  },
};
