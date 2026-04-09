/**
 * Sidebar Configuration
 *
 * Navigation domains, icon mappings, and helper utilities.
 * Single source of truth for sidebar navigation structure.
 */

// =============================================================================
// NAVIGATION DOMAINS
// =============================================================================

export const NAVIGATION_DOMAINS = [
  {
    id: "pos",
    label: "Point de Vente",
    icon: "shopping-cart",
    items: [
      { href: "/dashboard/pos", label: "Vente rapide", icon: "sale" },
      {
        href: "/dashboard/pos/orders",
        label: "Nouvelle commande",
        icon: "package",
      },
      {
        href: "/dashboard/pos/invoices",
        label: "Mes factures",
        icon: "invoice",
      },
      {
        href: "/dashboard/pos/guarantees",
        label: "Mes garanties",
        icon: "shield",
      },
      {
        href: "/dashboard/pos/daily-summary",
        label: "Résumé journalier",
        icon: "pie-chart",
      },
    ],
    managerOnly: true, // Only managers see this in dashboard
  },
  {
    id: "core",
    label: "Opérations",
    icon: "dashboard",
    items: [
      { href: "/dashboard", label: "Tableau de bord", icon: "dashboard" },
      { href: "/dashboard/sales", label: "Ventes", icon: "sale" },
      { href: "/dashboard/invoices", label: "Factures", icon: "invoice" },
      { href: "/dashboard/guarantees", label: "Garanties", icon: "shield" },
      {
        href: "/dashboard/alerts",
        label: "Alertes",
        icon: "alert",
        showBadge: true,
      },
    ],
    managerOnly: false,
  },
  {
    id: "catalogue",
    label: "Catalogue",
    icon: "package",
    items: [
      { href: "/dashboard/products", label: "Produits", icon: "product" },
      { href: "/dashboard/brands", label: "Marques", icon: "brand" },
      { href: "/dashboard/categories", label: "Catégories", icon: "category" },
      {
        href: "/dashboard/subcategories",
        label: "Sous-catégories",
        icon: "category",
      },
    ],
    managerOnly: false,
  },
  {
    id: "inventaire",
    label: "Inventaire",
    icon: "inventory",
    items: [
      { href: "/dashboard/inventory", label: "Mouvements", icon: "inventory" },
      { href: "/dashboard/suppliers", label: "Fournisseurs", icon: "supplier" },
    ],
    managerOnly: false,
  },
  {
    id: "finance",
    label: "Finances",
    icon: "trending-up",
    items: [
      {
        href: "/dashboard/finance",
        label: "Vue d'ensemble",
        icon: "trending-up",
      },
      {
        href: "/dashboard/finance/charts",
        label: "Évolutions et Tendances",
        icon: "pie-chart",
      },
      {
        href: "/dashboard/finance/purchases",
        label: "Achats Fournisseurs",
        icon: "shopping-cart",
      },
      {
        href: "/dashboard/finance/settings",
        label: "Paramètres",
        icon: "shield",
      },
    ],
    managerOnly: true,
  },
  {
    id: "admin",
    label: "Administration",
    icon: "shield",
    items: [{ href: "/dashboard/users", label: "Utilisateurs", icon: "user" }],
    managerOnly: true,
  },
];

// =============================================================================
// SIDEBAR DIMENSIONS
// =============================================================================

export const SIDEBAR_DIMENSIONS = {
  expanded: "280px",
  collapsed: "80px",
  mobileBreakpoint: "1024px",
};

// =============================================================================
// HELPER FUNCTIONS
// =============================================================================

/**
 * Get user initials for avatar display
 * @param {string} name - User's full name
 * @returns {string} - Initials (max 2 characters)
 */
export function getUserInitials(name) {
  if (!name) return "U";
  const parts = name.trim().split(" ");
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

/**
 * Check if current pathname is within a domain
 * @param {string} pathname - Current route pathname
 * @param {object} domain - Domain configuration object
 * @returns {boolean}
 */
export function isPathInDomain(pathname, domain) {
  return domain.items.some((item) => {
    if (item.href === "/dashboard") {
      return pathname === "/dashboard";
    }
    return pathname?.startsWith(item.href);
  });
}

/**
 * Check if a specific navigation item is active
 * @param {string} pathname - Current route pathname
 * @param {string} href - Item href to check
 * @returns {boolean}
 */
export function isItemActive(pathname, href) {
  if (href === "/dashboard") {
    return pathname === "/dashboard";
  }
  return pathname?.startsWith(href);
}

/**
 * Get the initial expanded domain based on current route
 * @param {string} pathname - Current route pathname
 * @param {boolean} isManager - Whether user is a manager
 * @returns {string} - Domain ID to expand initially
 */
export function getInitialExpandedDomain(pathname, isManager) {
  for (const domain of NAVIGATION_DOMAINS) {
    if (domain.managerOnly && !isManager) continue;
    if (isPathInDomain(pathname, domain)) {
      return domain.id;
    }
  }
  return "core";
}

/**
 * Get filtered navigation domains based on user role
 * @param {boolean} isManager - Whether user is a manager
 * @returns {Array} - Filtered domains
 */
export function getFilteredDomains(isManager) {
  return NAVIGATION_DOMAINS.filter(
    (domain) => !domain.managerOnly || isManager
  );
}

/**
 * Format user role for display
 * @param {string} role - User role from backend
 * @returns {string} - Formatted role label
 */
export function formatUserRole(role) {
  const roleLabels = {
    manager: "Gestionnaire",
    cashier: "Caissier",
  };
  return roleLabels[role] || role || "Utilisateur";
}
