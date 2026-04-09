import { Inter } from "next/font/google";
import StyledComponentsRegistry from "@/components/StyledComponentsRegistry.js";
import ThemeProviderWrapper from "@/components/ThemeProviderWrapper.js";
import NavigationWrapper from "@/components/NavigationWrapper.js";

// Optimize font loading with next/font to eliminate render-blocking
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  preload: true,
  fallback: [
    "system-ui",
    "-apple-system",
    "BlinkMacSystemFont",
    "Segoe UI",
    "Roboto",
    "Arial",
    "sans-serif",
  ],
  variable: "--font-inter",
  adjustFontFallback: true,
});

export const metadata = {
  title: "Abidin Électroménager - Système de Gestion",
  description:
    "Système de gestion de stock pour magasin d'électroménager - Abidin Électroménager",
  icons: {
    icon: [
      {
        url: "/assets/logo/abidin-logo.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
    apple: [{ url: "/assets/logo/abidin-logo.png", sizes: "180x180" }],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr" className={inter.variable}>
      <head>
        {/* Prefetch next page (login) */}
        <link rel="prefetch" href="/login" />
        {/* DNS prefetch for external resources */}
        <link rel="dns-prefetch" href="https://fonts.googleapis.com" />
        <link rel="dns-prefetch" href="https://fonts.gstatic.com" />
      </head>
      <body>
        <StyledComponentsRegistry>
          <ThemeProviderWrapper>
            <NavigationWrapper>{children}</NavigationWrapper>
          </ThemeProviderWrapper>
        </StyledComponentsRegistry>
      </body>
    </html>
  );
}
