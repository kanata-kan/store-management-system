/**
 * Products Table Component
 *
 * Client Component for displaying products in table format.
 * Uses reusable Table, TableHeader, and EmptyState components.
 */

"use client";

import { useState } from "react";
import Link from "next/link";
import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { Table, TableHeader } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { slideUp, smoothTransition } from "@/components/motion";
import { AppIcon } from "@/components/ui";
import DeleteConfirmationModal from "@/components/ui/delete-confirmation-modal";

const TableRow = styled.tr`
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  ${smoothTransition("all")}
  ${slideUp}

  &:hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    box-shadow: inset 0 0 0 1px ${(props) => props.theme.colors.borderLight};
  }

  ${(props) =>
    props.$lowStock &&
    `
    background-color: ${props.theme.colors.warningLight}20;
    
    &:hover {
      background-color: ${props.theme.colors.warningLight}40;
      box-shadow: inset 0 0 0 1px ${props.theme.colors.warningLight};
    }
  `}

  ${(props) =>
    props.$outOfStock &&
    `
    opacity: 0.7;
    background-color: ${props.theme.colors.errorLight}20;
    
    &:hover {
      background-color: ${props.theme.colors.errorLight}40;
      opacity: 0.85;
      box-shadow: inset 0 0 0 1px ${props.theme.colors.errorLight};
    }
  `}
`;

const TableCell = styled.td`
  padding: ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  text-align: ${(props) => props.$align || "left"};

  /* Prevent wrapping for most cells by default */
  white-space: nowrap;

  /* Allow wrapping for product name column */
  ${(props) =>
    props.$wrap &&
    `
    white-space: normal;
    word-wrap: break-word;
    overflow-wrap: break-word;
    max-width: 250px;
  `}
`;

const ProductCell = styled.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const ProductName = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  line-height: 1.3;
`;

const ProductBrand = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.primary};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
`;

const ProductSpecs = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 2px;
`;

const SpecBadge = styled.span`
  display: inline-block;
  padding: 2px 6px;
  background: ${(props) => props.theme.colors.surfaceHover};
  border-radius: ${(props) => props.theme.borderRadius.sm};
  font-size: 10px;
  color: ${(props) => props.theme.colors.foregroundSecondary};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
`;

const ProductRef = styled.div`
  font-size: 10px;
  color: ${(props) => props.theme.colors.muted};
  font-family: monospace;
  margin-top: 2px;
`;

const StockBadge = styled.span`
  display: inline-block;
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  box-shadow: ${(props) => props.theme.shadows.sm};

  ${(props) =>
    props.$outOfStock &&
    `
    background-color: ${props.theme.colors.error};
    color: ${props.theme.colors.surface};
  `}

  ${(props) =>
    props.$lowStock &&
    `
    background-color: ${props.theme.colors.warning};
    color: ${props.theme.colors.surface};
  `}

  ${(props) =>
    props.$inStock &&
    `
    background-color: ${props.theme.colors.success};
    color: ${props.theme.colors.surface};
  `}
`;

const WarrantyBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  background-color: ${(props) => props.theme.colors.successLight};
  color: ${(props) => props.theme.colors.success};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
`;

// Quick Action Buttons for unified product management
const QuickActionsContainer = styled.div`
  display: flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
`;

const QuickActionButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: ${(props) => props.theme.borderRadius.md};
  border: 1px solid ${(props) => props.theme.colors.border};
  background: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    background: ${(props) => props.theme.colors.primaryLight};
    border-color: ${(props) => props.theme.colors.primary};
    color: ${(props) => props.theme.colors.primary};
  }

  ${(props) =>
    props.$variant === "pricing" &&
    `
    &:hover {
      background: ${props.theme.colors.warningLight};
      border-color: ${props.theme.colors.warning};
      color: ${props.theme.colors.warning};
    }
  `}

  ${(props) =>
    props.$variant === "stock" &&
    `
    &:hover {
      background: ${props.theme.colors.successLight};
      border-color: ${props.theme.colors.success};
      color: ${props.theme.colors.success};
    }
  `}

  ${(props) =>
    props.$warning &&
    `
    border-color: ${props.theme.colors.warning};
    color: ${props.theme.colors.warning};
    animation: pulse 2s infinite;
    
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.6; }
    }
  `}

  ${(props) =>
    props.$error &&
    `
    border-color: ${props.theme.colors.error};
    color: ${props.theme.colors.error};
  `}
`;

const PricingBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};

  ${(props) =>
    props.$configured &&
    `
    background-color: ${props.theme.colors.successLight};
    color: ${props.theme.colors.success};
  `}

  ${(props) =>
    !props.$configured &&
    `
    background-color: ${props.theme.colors.warningLight};
    color: ${props.theme.colors.warning};
  `}
  box-shadow: ${(props) => props.theme.shadows.sm};
`;

const NoWarrantyText = styled.span`
  color: ${(props) => props.theme.colors.muted};
`;

import {
  formatCurrencyValue,
  getCurrencySymbol,
} from "@/lib/utils/currencyConfig.js";

/**
 * Get stock status (uses backend calculation if available, fallback for compatibility)
 * @param {Object} product - Product object with stockStatus from backend
 * @returns {Object} { type: string, label: string }
 */
function getStockStatus(product) {
  // ✅ Use stockStatus from backend (business logic in backend)
  if (product.stockStatus) {
    return {
      type: product.stockStatus.type,
      label: product.stockStatus.label,
    };
  }

  // ⚠️ Fallback for backward compatibility - SIMPLIFIED 3-LEVEL MODEL
  const { stock, lowStockThreshold } = product;
  if (stock === 0) {
    return { type: "outOfStock", label: "Rupture" };
  }
  if (stock > 0 && stock <= lowStockThreshold) {
    return { type: "lowStock", label: "Stock faible" };
  }
  return { type: "inStock", label: stock.toString() };
}

/**
 * ProductsTable Component
 * @param {Object} props
 * @param {Array} props.products - Products array from API
 * @param {string} props.currentSortBy - Current sort field from URL
 * @param {string} props.currentSortOrder - Current sort order from URL
 */
export default function ProductsTable({
  products,
  currentSortBy,
  currentSortOrder,
}) {
  const [deleteModal, setDeleteModal] = useState(null);

  const handleSort = (sortBy, sortOrder) => {
    navigate.updateParams({ sortBy, sortOrder, page: "1" });
  };

  const handleDeleteClick = (productId, productName) => {
    setDeleteModal({ productId, productName });
  };

  const handleDeleteSuccess = (entityId, entityName, successMessage) => {
    // Success: refresh page with success message
    navigate.to("/dashboard/products", {
      params: { success: successMessage },
      refresh: true,
    });
  };

  // Custom error handler for product deletion
  const handleDeleteError = (result) => {
    // Handle specific error codes with clear French messages
    if (result.error?.code === "PRODUCT_IN_USE") {
      return "Ce produit ne peut pas être supprimé car il est associé à des ventes existantes. Pour supprimer ce produit, vous devez d'abord supprimer toutes ses ventes associées.";
    }

    // Handle other error codes
    if (result.error?.code === "PRODUCT_NOT_FOUND") {
      return "Ce produit n'existe pas ou a déjà été supprimé.";
    }

    // Handle validation errors
    if (result.error?.code === "VALIDATION_ERROR") {
      return (
        result.error?.message ||
        "Erreur de validation. Veuillez vérifier les données."
      );
    }

    // Use API error message if available, otherwise fallback
    return (
      result.error?.message ||
      "Impossible de supprimer le produit. Veuillez réessayer."
    );
  };

  const isEmpty = !products || products.length === 0;

  if (isEmpty) {
    return (
      <EmptyState
        title="Aucun produit trouvé"
        description="Essayez de modifier vos filtres de recherche"
      />
    );
  }

  return (
    <Table
      header={
        <tr>
          <TableHeader
            label="Produit"
            sortKey="name"
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
          />
          <TableHeader label="Catégorie" />
          <TableHeader
            label="Stock"
            sortKey="stock"
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
            align="center"
          />
          <TableHeader label="Prix" align="center" />
          <TableHeader label="Garantie" align="center" />
          <TableHeader label="Actions" align="center" />
        </tr>
      }
    >
      {products.map((product) => {
        const stockStatus = getStockStatus(product);
        const isOutOfStock = stockStatus.type === "outOfStock";
        const isLowStock = stockStatus.type === "lowStock";
        const isInStock = stockStatus.type === "inStock";
        const productId = product.id || product._id;

        return (
          <TableRow
            key={productId}
            $outOfStock={isOutOfStock}
            $lowStock={isLowStock}
          >
            <TableCell $wrap>
              <ProductCell>
                <ProductBrand>
                  {product.brand?.name || "Sans marque"}
                </ProductBrand>
                <ProductName>
                  {product.specs?.model || product.name || "Produit"}
                </ProductName>
                <ProductSpecs>
                  {product.specs?.capacity && (
                    <SpecBadge>{product.specs.capacity}</SpecBadge>
                  )}
                  {product.specs?.size && (
                    <SpecBadge>{product.specs.size}</SpecBadge>
                  )}
                  {product.specs?.color && (
                    <SpecBadge>{product.specs.color}</SpecBadge>
                  )}
                </ProductSpecs>
                {product.reference && (
                  <ProductRef>Référence: {product.reference}</ProductRef>
                )}
              </ProductCell>
            </TableCell>
            <TableCell>
              <div style={{ fontSize: "12px" }}>
                <div style={{ fontWeight: 500 }}>
                  {product.subCategory?.category?.name ||
                    product.category?.name ||
                    "-"}
                </div>
                {product.subCategory?.name && (
                  <div style={{ color: "#666", fontSize: "11px" }}>
                    {product.subCategory.name}
                  </div>
                )}
              </div>
            </TableCell>
            <TableCell $align="center">
              <StockBadge
                $outOfStock={isOutOfStock}
                $lowStock={isLowStock}
                $inStock={isInStock}
              >
                {stockStatus.label}
              </StockBadge>
            </TableCell>
            <TableCell $align="center">
              {product.priceRange?.min ? (
                <PricingBadge $configured>
                  {formatCurrencyValue(product.priceRange.min)}-
                  {formatCurrencyValue(product.priceRange.max)}{" "}
                  {getCurrencySymbol()}
                </PricingBadge>
              ) : (
                <PricingBadge>
                  <AppIcon name="warning" size="xs" />
                  Non défini
                </PricingBadge>
              )}
            </TableCell>
            <TableCell $align="center">
              {product.warranty?.enabled ? (
                <WarrantyBadge>
                  <AppIcon name="shield" size="xs" />
                  {product.warranty.durationMonths} mois
                </WarrantyBadge>
              ) : (
                <NoWarrantyText>—</NoWarrantyText>
              )}
            </TableCell>
            <TableCell $align="center">
              <QuickActionsContainer>
                {/* View - Unified Product Page */}
                <QuickActionButton
                  as={Link}
                  href={`/dashboard/products/${productId}`}
                  title="Voir le produit"
                >
                  <AppIcon name="eye" size="sm" />
                </QuickActionButton>

                {/* Pricing - Direct to pricing tab */}
                <QuickActionButton
                  as={Link}
                  href={`/dashboard/products/${productId}?tab=pricing`}
                  $variant="pricing"
                  $warning={!product.priceRange?.min}
                  title={
                    product.priceRange?.min
                      ? "Modifier le prix"
                      : "⚠️ Prix non configuré"
                  }
                >
                  <AppIcon name="money" size="sm" />
                </QuickActionButton>

                {/* Stock - Direct to stock tab */}
                <QuickActionButton
                  as={Link}
                  href={`/dashboard/products/${productId}?tab=stock`}
                  $variant="stock"
                  $error={isOutOfStock}
                  title={
                    isOutOfStock ? "⚠️ Rupture de stock" : "Gérer le stock"
                  }
                >
                  <AppIcon name="inventory" size="sm" />
                </QuickActionButton>

                {/* Edit */}
                <QuickActionButton
                  as={Link}
                  href={`/dashboard/products/${productId}/edit`}
                  title="Modifier"
                >
                  <AppIcon name="edit" size="sm" />
                </QuickActionButton>

                {/* Delete */}
                <QuickActionButton
                  onClick={() =>
                    handleDeleteClick(
                      productId,
                      product.displayName || product.name
                    )
                  }
                  title="Supprimer"
                >
                  <AppIcon name="delete" size="sm" />
                </QuickActionButton>
              </QuickActionsContainer>
            </TableCell>
          </TableRow>
        );
      })}

      <DeleteConfirmationModal
        isOpen={!!deleteModal}
        onClose={() => setDeleteModal(null)}
        entityId={deleteModal?.productId}
        entityName={deleteModal?.productName}
        apiEndpoint="/api/products/{id}"
        entityType="le produit"
        successMessage={`Produit "{entityName}" supprimé avec succès !`}
        errorFallbackMessage="Une erreur est survenue lors de la suppression. Veuillez réessayer."
        warningMessage="Cette action est irréversible. Si le produit a des ventes associées, la suppression sera impossible."
        onSuccess={handleDeleteSuccess}
        customErrorHandler={handleDeleteError}
      />
    </Table>
  );
}
