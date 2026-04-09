/**
 * CashierGuaranteeTable Component
 *
 * Read-only table for displaying cashier's guarantees.
 * Server-side pagination, sorting, and filtering are handled
 * by the page-level Server Component via query parameters.
 */

"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import styled from "styled-components";
import { Table, TableHeader, TableActionButtons } from "@/components/ui/table";
import { EmptyState } from "@/components/ui/empty-state";
import { slideUp, smoothTransition } from "@/components/motion";
import { AppIcon } from "@/components/ui";
import { formatDate as formatDateTime } from "@/lib/utils/dateFormatters.js";

const TableRow = styled.tr`
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  ${smoothTransition("all")}
  ${slideUp}

  &:hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
    box-shadow: inset 0 0 0 1px ${(props) => props.theme.colors.borderLight};
  }

  ${(props) =>
    props.$status === "expired" &&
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

const GuaranteeNumber = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.primary};
  font-family: "Consolas", "Courier New", monospace;
`;

const CustomerName = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const SubLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.mutedForeground};
`;

const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs}
    ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  box-shadow: ${(props) => props.theme.shadows.sm};

  ${(props) =>
    props.$status === "active" &&
    `
    background-color: ${props.theme.colors.successLight};
    color: ${props.theme.colors.success};
    border: 1px solid ${props.theme.colors.success};
  `}

  ${(props) =>
    props.$status === "expiring" &&
    `
    background-color: ${props.theme.colors.warningLight};
    color: ${props.theme.colors.warning};
    border: 1px solid ${props.theme.colors.warning};
  `}

  ${(props) =>
    props.$status === "expired" &&
    `
    background-color: ${props.theme.colors.errorLight};
    color: ${props.theme.colors.error};
    border: 1px solid ${props.theme.colors.error};
  `}

  ${(props) =>
    props.$status === "cancelled" &&
    `
    background-color: #6b728015;
    color: #6b7280;
    border: 1px solid #6b7280;
  `}

  ${(props) =>
    props.$status === "claimed" &&
    `
    background-color: #8b5cf615;
    color: #8b5cf6;
    border: 1px solid #8b5cf6;
  `}
`;

const WarrantyDuration = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  background: ${(props) => props.theme.colors.primaryLight}20;
  color: ${(props) => props.theme.colors.primary};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
`;

/* Mobile-first: Card layout for guarantees */
const GuaranteeCard = styled.div`
  display: none;
  padding: ${(props) => props.theme.spacing.lg};
  border-bottom: 1px solid ${(props) => props.theme.colors.border};
  ${smoothTransition("background-color")}

  &:hover {
    background-color: ${(props) => props.theme.colors.surfaceHover};
  }

  &:last-child {
    border-bottom: none;
  }

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: block;
  }
`;

const CardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.md};
`;

const CardTitle = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.semibold};
  color: ${(props) => props.theme.colors.primary};
  font-family: "Consolas", "Courier New", monospace;
  font-size: ${(props) => props.theme.typography.fontSize.base};
`;

const CardBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
`;

const CardRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: ${(props) => props.theme.typography.fontSize.sm};

  span:first-child {
    color: ${(props) => props.theme.colors.mutedForeground};
  }

  span:last-child {
    color: ${(props) => props.theme.colors.foreground};
    font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  }
`;

const CardActions = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.sm};
  margin-top: ${(props) => props.theme.spacing.md};
  padding-top: ${(props) => props.theme.spacing.md};
  border-top: 1px solid ${(props) => props.theme.colors.border};
`;

const CardActionButton = styled.button`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm}
    ${(props) => props.theme.spacing.md};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  background-color: ${(props) => props.theme.colors.surface};
  color: ${(props) => props.theme.colors.foreground};
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  cursor: pointer;
  ${smoothTransition("all")}

  &:hover {
    background-color: ${(props) => props.theme.colors.primary};
    border-color: ${(props) => props.theme.colors.primary};
    color: white;
  }
`;

const DesktopTable = styled.div`
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: none;
  }
`;

const MobileCards = styled.div`
  display: none;

  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: block;
  }
`;

export default function CashierGuaranteeTable({
  guarantees,
  currentSortBy,
  currentSortOrder,
  onViewGuarantee,
  onPrintGuarantee,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSort = (sortBy, sortOrder) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);
    params.set("page", "1");

    router.push(`/cashier/guarantees?${params.toString()}`);
    router.refresh();
  };

  /**
   * Compute EFFECTIVE guarantee status
   *
   * BUSINESS RULE:
   * - If guarantee.status is "cancelled" or "claimed" → use it directly (PRIMARY)
   * - If guarantee.status is "active" → derive from expiration date (DERIVED)
   *
   * This ensures cancelled/returned sales NEVER show active warranties.
   */
  const getStatusInfo = (guarantee) => {
    // PRIMARY STATUS: cancelled or claimed takes precedence
    if (guarantee.status === "cancelled") {
      return { label: "Annulé", status: "cancelled" };
    }
    if (guarantee.status === "claimed") {
      return { label: "Réclamé", status: "claimed" };
    }

    // DERIVED STATUS: Calculate from expiration date only if status is "active"
    const firstItem = guarantee.items?.[0];
    const expDate = firstItem?.warranty?.expirationDate;

    if (!expDate) return { label: "N/A", status: "none" };

    const now = new Date();
    const exp = new Date(expDate);
    const diffDays = Math.ceil((exp - now) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return { label: "Expiré", status: "expired" };
    if (diffDays <= 30)
      return { label: `${diffDays}j restants`, status: "expiring" };
    return { label: "Actif", status: "active" };
  };

  const columns = [
    {
      key: "guaranteeNumber",
      label: "N° Garantie",
      sortable: true,
    },
    {
      key: "customer",
      label: "Client",
      sortable: false,
    },
    {
      key: "product",
      label: "Produit",
      sortable: false,
    },
    {
      key: "duration",
      label: "Durée",
      sortable: false,
    },
    {
      key: "expirationDate",
      label: "Expiration",
      sortable: false,
    },
    {
      key: "status",
      label: "Statut",
      sortable: false,
    },
    {
      key: "actions",
      label: "Actions",
      sortable: false,
    },
  ];

  if (!guarantees || guarantees.length === 0) {
    return (
      <EmptyState
        icon="shield"
        title="Aucune garantie trouvée"
        description="Les garanties de vos ventes apparaîtront ici."
      />
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <DesktopTable>
        <Table>
          <TableHeader
            columns={columns}
            currentSortBy={currentSortBy}
            currentSortOrder={currentSortOrder}
            onSort={handleSort}
          />
          <tbody>
            {guarantees.map((guarantee) => {
              const firstItem = guarantee.items?.[0];
              const statusInfo = getStatusInfo(guarantee);
              const customerName =
                guarantee.customer?.name ||
                guarantee.customer?.companyName ||
                "Client";
              const customerPhone = guarantee.customer?.phone || "";

              return (
                <TableRow key={guarantee._id} $status={statusInfo.status}>
                  <TableCell>
                    <GuaranteeNumber>
                      {guarantee.guaranteeNumber}
                    </GuaranteeNumber>
                  </TableCell>
                  <TableCell>
                    <CustomerName>{customerName}</CustomerName>
                    {customerPhone && <SubLabel>{customerPhone}</SubLabel>}
                  </TableCell>
                  <TableCell>
                    <div>
                      {firstItem?.productSnapshot?.reference && (
                        <SubLabel>
                          {firstItem.productSnapshot.reference}
                        </SubLabel>
                      )}
                      <div>
                        {firstItem?.productSnapshot?.designation ||
                          firstItem?.productSnapshot?.name ||
                          "Produit"}
                      </div>
                      {guarantee.items?.length > 1 && (
                        <SubLabel>
                          +{guarantee.items.length - 1} autres
                        </SubLabel>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <WarrantyDuration>
                      <AppIcon name="shield" size={12} />
                      {firstItem?.warranty?.durationMonths || 0} mois
                    </WarrantyDuration>
                  </TableCell>
                  <TableCell>
                    {firstItem?.warranty?.expirationDate
                      ? formatDateTime(firstItem.warranty.expirationDate)
                      : "-"}
                  </TableCell>
                  <TableCell>
                    <StatusBadge $status={statusInfo.status}>
                      {statusInfo.label}
                    </StatusBadge>
                  </TableCell>
                  <TableCell>
                    <TableActionButtons
                      actions={[
                        {
                          icon: "eye",
                          label: "Voir",
                          onClick: () => onViewGuarantee?.(guarantee),
                        },
                        {
                          icon: "printer",
                          label: "Imprimer",
                          onClick: () => onPrintGuarantee?.(guarantee),
                        },
                      ]}
                    />
                  </TableCell>
                </TableRow>
              );
            })}
          </tbody>
        </Table>
      </DesktopTable>

      {/* Mobile Cards */}
      <MobileCards>
        {guarantees.map((guarantee) => {
          const firstItem = guarantee.items?.[0];
          const statusInfo = getStatusInfo(guarantee);
          const customerName =
            guarantee.customer?.name ||
            guarantee.customer?.companyName ||
            "Client";

          return (
            <GuaranteeCard key={guarantee._id}>
              <CardHeader>
                <CardTitle>{guarantee.guaranteeNumber}</CardTitle>
                <StatusBadge $status={statusInfo.status}>
                  {statusInfo.label}
                </StatusBadge>
              </CardHeader>
              <CardBody>
                <CardRow>
                  <span>Client</span>
                  <span>{customerName}</span>
                </CardRow>
                <CardRow>
                  <span>Produit</span>
                  <span>
                    {firstItem?.productSnapshot?.designation ||
                      firstItem?.productSnapshot?.name ||
                      "-"}
                  </span>
                </CardRow>
                <CardRow>
                  <span>Durée</span>
                  <span>{firstItem?.warranty?.durationMonths || 0} mois</span>
                </CardRow>
                <CardRow>
                  <span>Expiration</span>
                  <span>
                    {firstItem?.warranty?.expirationDate
                      ? formatDateTime(firstItem.warranty.expirationDate)
                      : "-"}
                  </span>
                </CardRow>
              </CardBody>
              <CardActions>
                <CardActionButton onClick={() => onViewGuarantee?.(guarantee)}>
                  <AppIcon name="eye" size={16} />
                  Voir
                </CardActionButton>
                <CardActionButton onClick={() => onPrintGuarantee?.(guarantee)}>
                  <AppIcon name="printer" size={16} />
                  Imprimer
                </CardActionButton>
              </CardActions>
            </GuaranteeCard>
          );
        })}
      </MobileCards>
    </>
  );
}
