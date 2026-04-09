/**
 * Home Page
 * 
 * Professional landing page for Store Management System.
 * Server component wrapper for HomePageClient.
 */

import HomePageClient from "@/components/landing/HomePageClient.js";

export const metadata = {
  title: "Système de Gestion de Magasin",
  description: "Système de gestion d'inventaire pour magasin d'électroménager",
  // Performance hints
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-capable": "yes",
  },
};

export default function HomePage() {
  return <HomePageClient />;
}
