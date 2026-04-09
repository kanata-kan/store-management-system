/**
 * SalesTable Component
 *
 * Read-only table for displaying sales records.
 * Server-side pagination, sorting, and filtering are handled
 * by the page-level Server Component via query parameters.
 */

"use client";

import { useState } from "react";
import { navigate } from "@/lib/navigation";
import styled from "styled-components";
import { Table, TableHeader, TableActionButtons } from "@/components/ui/table";
import { slideUp, smoothTransition } from "@/components/motion";
import CancelSaleModal from "./CancelSaleModal";
import CancelOrderModal from "./CancelOrderModal";

const TableRow = styled.tr`
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  ${smoothTransition("all")}
  ${slideUp}

  &:hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    box-shadow: inset 0 0 0 1px ${(props) => props.theme.colors.borderLight};
  }

  ${(props) =>
    props.$status !== "active" &&
    `
    opacity: 0.7;
  `}
`;

const TableCell = styled.td`
  padding: ${(props) => props.theme.spacing.md};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  white-space: nowrap;
  text-align: ${(props) => props.$align || "left"};
`;

const ProductName = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const SubLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.mutedForeground};
`;

const StatusBadge = styled.span`
  display: inline-block;
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  box-shadow: ${(props) => props.theme.shadows.sm};

  ${(props) =>
    props.$status === "active" &&
    `
    background-color: ${props.theme.colors.success};
    color: ${props.theme.colors.surface};
  `}

  ${(props) =>
    props.$status === "cancelled" &&
    `
    background-color: ${props.theme.colors.error};
    color: ${props.theme.colors.surface};
  `}
  
  ${(props) =>
    props.$status === "returned" &&
    `
    background-color: ${props.theme.colors.warning};
    color: ${props.theme.colors.surface};
  `}
`;

const TypeBadge = styled.span`
  display: inline-block;
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  cursor: help;

  ${(props) =>
    props.$sourceType === "SALE" &&
    `
    background-color: #e3f2fd;
    color: #1976d2;
  `}

  ${(props) =>
    props.$sourceType === "ORDER" &&
    `
    background-color: #f3e5f5;
    color: #7b1fa2;
  `}
`;

import { formatDate as formatDateTime } from "@/lib/utils/dateFormatters.js";
import { formatCurrency } from "@/lib/utils/currencyConfig.js";

export default function SalesTable({
  transactions,
  currentSortBy,
  currentSortOrder,
  sourceType = "all",
  showActions = true, // Manager only - show cancel/return buttons
}) {
  const [modalState, setModalState] = useState({
    isOpen: false,
    sale: null,
    variant: "cancel", // "cancel" or "return"
  });
  const [orderModalState, setOrderModalState] = useState({
    isOpen: false,
    order: null,
    variant: "cancel", // "cancel" or "return"
  });

  const handleSort = (sortBy, sortOrder) => {
    // Map transaction sort fields
    const sortByMap = {
      createdAt: "transactionDate",
      "product.name": "productName",
      sellingPrice: "unitPriceHT",
      totalAmount: "totalAmountHT",
    };
    const mappedSortBy = sortByMap[sortBy] || sortBy;
    navigate.updateParams({ sortBy: mappedSortBy, sortOrder, page: "1" });
  };

  const handleCancelClick = (transaction) => {
    if (transaction.sourceType === "SALE" && transaction.sourceId) {
      // Sale transaction
      setModalState({
        isOpen: true,
        sale: { _id: transaction.sourceId },
        variant: "cancel",
      });
    } else if (transaction.sourceType === "ORDER" && transaction.sourceId) {
      // Order transaction
      setOrderModalState({
        isOpen: true,
        order: { _id: transaction.sourceId },
        variant: "cancel",
      });
    }
  };

  const handleReturnClick = (transaction) => {
    if (transaction.sourceType === "SALE" && transaction.sourceId) {
      // Sale transaction
      setModalState({
        isOpen: true,
        sale: { _id: transaction.sourceId },
        variant: "return",
      });
    } else if (transaction.sourceType === "ORDER" && transaction.sourceId) {
      // Order transaction
      setOrderModalState({
        isOpen: true,
        order: { _id: transaction.sourceId },
        variant: "return",
      });
    }
  };

  const handleModalClose = () => {
    setModalState({
      isOpen: false,
      sale: null,
      variant: "cancel",
    });
  };

  const handleModalSuccess = () => {
    // Modal will reload the page, so we don't need to do anything here
  };

  const handleOrderModalClose = () => {
    setOrderModalState({
      isOpen: false,
      order: null,
      variant: "cancel",
    });
  };

  const handleOrderModalSuccess = () => {
    // Modal will reload the page, so we don't need to do anything here
  };

  const getStatusLabel = (status) => {
    switch (status) {
      case "active":
        return "Actif";
      case "cancelled":
        return "Annulé";
      case "returned":
        return "Retourné";
      default:
        return "Actif";
    }
  };

  const getEmptyMessage = () => {
    switch (sourceType) {
      case "SALE":
        return "Aucune vente rapide trouvée pour les filtres sélectionnés";
      case "ORDER":
        return "Aucune commande trouvée pour les filtres sélectionnés";
      default:
        return "Aucune transaction trouvée pour les filtres sélectionnés";
    }
  };

  const isEmpty = !transactions || transactions.length === 0;

  return (
    <Table
      minWidth="1200px"
      header={
        <tr>
          <TableHeader label="Type" />
          <TableHeader
            label="Date / heure"
            sortKey="transactionDate"
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
          />
          <TableHeader label="Produit" />
          <TableHeader
            label="Quantité"
            sortKey="quantity"
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
          />
          <TableHeader label="Prix unitaire" />
          <TableHeader
            label="Montant total"
            sortKey="totalAmountHT"
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
          />
          <TableHeader label="Caissier" />
          <TableHeader label="Statut" align="center" />
          {showActions && <TableHeader label="Actions" align="center" />}
        </tr>
      }
      isEmpty={isEmpty}
      emptyMessage={getEmptyMessage()}
    >
      {!isEmpty &&
        transactions.map((transaction) => {
          const productName =
            transaction.productName || transaction.productSnapshot?.name || "-";
          const productBrand = transaction.productSnapshot?.brand || null;
          const cashier = transaction.cashier || {};
          const totalAmount = transaction.totalAmountHT || 0;
          const unitPrice = transaction.unitPriceHT || 0;

          const transactionStatus = transaction.status || "active";
          const isActive = transactionStatus === "active";
          const canCancel =
            (transaction.sourceType === "SALE" ||
              transaction.sourceType === "ORDER") &&
            transaction.sourceId;

          return (
            <TableRow
              key={transaction.id || transaction.transactionItemId}
              $status={transactionStatus}
            >
              <TableCell>
                <TypeBadge
                  $sourceType={transaction.sourceType}
                  title={
                    transaction.sourceType === "SALE"
                      ? "Vente rapide - Transaction d'un seul produit"
                      : "Commande - Transaction de plusieurs produits"
                  }
                >
                  {transaction.type || "N/A"}
                </TypeBadge>
              </TableCell>
              <TableCell>
                {formatDateTime(
                  transaction.transactionDate || transaction.createdAt
                )}
              </TableCell>
              <TableCell>
                <ProductName>{productName}</ProductName>
                {productBrand && <SubLabel>{productBrand}</SubLabel>}
              </TableCell>
              <TableCell>{transaction.quantity}</TableCell>
              <TableCell>{formatCurrency(unitPrice)}</TableCell>
              <TableCell>{formatCurrency(totalAmount)}</TableCell>
              <TableCell>
                <ProductName>{cashier.name || "-"}</ProductName>
                {cashier.email && <SubLabel>{cashier.email}</SubLabel>}
              </TableCell>
              <TableCell $align="center">
                <StatusBadge $status={transactionStatus}>
                  {getStatusLabel(transactionStatus)}
                </StatusBadge>
              </TableCell>
              {showActions && (
                <TableCell $align="center">
                  {isActive && canCancel ? (
                    <TableActionButtons
                      onCancel={() => handleCancelClick(transaction)}
                      onReturn={() => handleReturnClick(transaction)}
                      status={transactionStatus}
                      align="center"
                    />
                  ) : (
                    <StatusBadge $status={transactionStatus}>
                      {transactionStatus === "cancelled"
                        ? "Annulée"
                        : transactionStatus === "returned"
                          ? "Retournée"
                          : "Actif"}
                    </StatusBadge>
                  )}
                </TableCell>
              )}
            </TableRow>
          );
        })}

      <CancelSaleModal
        isOpen={modalState.isOpen}
        onClose={handleModalClose}
        sale={modalState.sale}
        variant={modalState.variant}
        onSuccess={handleModalSuccess}
      />

      <CancelOrderModal
        isOpen={orderModalState.isOpen}
        onClose={handleOrderModalClose}
        order={orderModalState.order}
        variant={orderModalState.variant}
        onSuccess={handleOrderModalSuccess}
      />
    </Table>
  );
}
