/**
 * Cashier Orders Page
 *
 * Server Component page for order creation.
 * Uses CashierLayout for authentication and navigation.
 */

import OrderClient from "./OrderClient";

export const metadata = {
  title: "Nouvelle commande | Système de gestion",
  description: "Créer une nouvelle commande multi-produits",
};

export default function OrdersPage() {
  return <OrderClient />;
}

