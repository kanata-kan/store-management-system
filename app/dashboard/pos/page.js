/**
 * Dashboard POS - Vente Rapide
 *
 * Wrapper page that reuses FastSellingClient from cashier.
 * Maintains SSOT - Single Source of Truth principle.
 * Accessible to managers from dashboard sidebar.
 */

import FastSellingClient from "@/app/cashier/FastSellingClient.js";

export const metadata = {
  title: "Vente rapide | Dashboard",
  description: "Point de vente rapide pour les managers",
};

export default function DashboardPOSPage() {
  return <FastSellingClient />;
}
