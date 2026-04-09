/**
 * SupplierPurchaseTable Component
 *
 * Table component for displaying supplier purchases.
 * Handles sorting, actions, and empty states.
 */

"use client";

import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { Table, TableHeader, TableActionButtons } from "@/components/ui/table";
import { slideUp, smoothTransition } from "@/components/motion";
import { formatDate } from "@/lib/utils/dateFormatters.js";

const TableRow = styled.tr`
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  ${smoothTransition("all")}
  ${slideUp}

  &:hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    box-shadow: inset 0 0 0 1px ${(props) => props.theme.colors.borderLight};
  }
`;

const TableCell = styled.td`
  padding: ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  white-space: nowrap;
  text-align: ${(props) => props.$align || "left"};
`;

const SupplierName = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const Amount = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.primary};
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  background-color: ${(props) => {
    if (props.$status === "cancelled") return props.theme.colors.errorLight;
    if (props.$status === "archived") return props.theme.colors.mutedLight;
    return props.theme.colors.successLight;
  }};
  color: ${(props) => {
    if (props.$status === "cancelled") return props.theme.colors.error;
    if (props.$status === "archived") return props.theme.colors.muted;
    return props.theme.colors.success;
  }};
`;

function formatAmount(amount) {
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "MAD",
    minimumFractionDigits: 2,
  }).format(amount);
}

export default function SupplierPurchaseTable({
  purchases,
  currentSortBy,
  currentSortOrder,
  onEdit,
  onDelete,
  onView,
}) {
  const handleSort = (sortBy, sortOrder) => {
    navigate.updateParams({ sortBy, sortOrder, page: "1" });
  };

  const isEmpty = !purchases || purchases.length === 0;

  const getStatusLabel = (status) => {
    switch (status) {
      case "active":
        return "Actif";
      case "cancelled":
        return "Annulé";
      case "archived":
        return "Archivé";
      default:
        return status;
    }
  };

  return (
    <Table
      header={
        <tr>
          <TableHeader
            label="Date d'Achat"
            sortKey="purchaseDate"
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
          />
          <TableHeader
            label="Fournisseur"
            sortKey="supplier"
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
          />
          <TableHeader
            label="Montant"
            sortKey="totalAmount"
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
          />
          <TableHeader label="Produits" />
          <TableHeader label="Statut" />
          <TableHeader label="Actions" align="center" />
        </tr>
      }
      isEmpty={isEmpty}
      emptyMessage="Aucun achat trouvé"
    >
      {!isEmpty &&
        purchases.map((purchase) => {
          const purchaseId = purchase.id || purchase._id;
          return (
            <TableRow key={purchaseId}>
              <TableCell>
                {formatDate(purchase.purchaseDate || purchase.createdAt)}
              </TableCell>
              <TableCell>
                <SupplierName>
                  {purchase.supplierName || purchase.supplier?.name || "N/A"}
                </SupplierName>
              </TableCell>
              <TableCell>
                <Amount>{formatAmount(purchase.totalAmount || 0)}</Amount>
              </TableCell>
              <TableCell>
                {purchase.productCount !== null &&
                purchase.productCount !== undefined
                  ? purchase.productCount
                  : "—"}
              </TableCell>
              <TableCell>
                <StatusBadge $status={purchase.status || "active"}>
                  {getStatusLabel(purchase.status || "active")}
                </StatusBadge>
              </TableCell>
              <TableCell $align="center">
                <TableActionButtons
                  onView={() => onView && onView(purchase)}
                  onEdit={() => onEdit && onEdit(purchase)}
                  onDelete={() => onDelete && onDelete(purchase)}
                  status={purchase.status}
                />
              </TableCell>
            </TableRow>
          );
        })}
    </Table>
  );
}
