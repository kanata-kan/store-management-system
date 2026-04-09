/**
 * Dashboard POS - Nouvelle Commande
 *
 * Wrapper page that reuses OrderClient from cashier.
 * Maintains SSOT - Single Source of Truth principle.
 * Accessible to managers from dashboard sidebar.
 */

import OrderClient from "@/app/cashier/orders/OrderClient.js";

export const metadata = {
  title: "Nouvelle commande | Dashboard",
  description: "Créer une nouvelle commande multi-produits",
};

export default function DashboardOrdersPage() {
  return <OrderClient />;
}
