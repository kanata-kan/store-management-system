/**
 * CashierInvoiceTable Component
 *
 * Read-only table for displaying cashier's invoices.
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
import { formatCurrency } from "@/lib/utils/currencyConfig.js";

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

const InvoiceNumber = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.primary};
`;

const CustomerName = styled.div`
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foreground};
`;

const SubLabel = styled.div`
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.mutedForeground};
`;

const WarrantyBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  box-shadow: ${(props) => props.theme.shadows.sm};
  cursor: ${(props) => (props.$hasTooltip ? "help" : "default")};
  position: relative;

  ${(props) =>
    props.$status === "active" &&
    `
    background-color: ${props.theme.colors.successLight};
    color: ${props.theme.colors.success};
    border: 1px solid ${props.theme.colors.success};
  `}

  ${(props) =>
    props.$status === "expired" &&
    `
    background-color: ${props.theme.colors.errorLight};
    color: ${props.theme.colors.error};
    border: 1px solid ${props.theme.colors.error};
  `}

  ${(props) =>
    props.$status === "none" &&
    `
    background-color: ${props.theme.colors.mutedLight || props.theme.colors.elevation1};
    color: ${props.theme.colors.mutedForeground || props.theme.colors.foregroundSecondary};
    border: 1px solid ${props.theme.colors.border};
  `}
`;

const WarrantyTooltip = styled.div`
  position: absolute;
  bottom: 100%;
  left: 50%;
  transform: translateX(-50%);
  margin-bottom: ${(props) => props.theme.spacing.xs};
  padding: ${(props) => props.theme.spacing.sm};
  background-color: ${(props) => props.theme.colors.elevation2};
  border: 1px solid ${(props) => props.theme.colors.border};
  border-radius: ${(props) => props.theme.borderRadius.md};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  color: ${(props) => props.theme.colors.foreground};
  white-space: nowrap;
  box-shadow: ${(props) => props.theme.shadows.md};
  z-index: 1000;
  opacity: ${(props) => (props.$show ? 1 : 0)};
  pointer-events: ${(props) => (props.$show ? "auto" : "none")};
  transition: opacity ${(props) => props.theme.motion?.duration?.fast || "200ms"};
`;

const StatusBadge = styled.span`
  display: inline-block;
  padding: ${(props) => props.theme.spacing.xs} ${(props) => props.theme.spacing.sm};
  border-radius: ${(props) => props.theme.borderRadius.full};
  font-size: ${(props) => props.theme.typography.fontSize.xs};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};

  ${(props) =>
    props.$status === "active" &&
    `
    background-color: ${props.theme.colors.successLight};
    color: ${props.theme.colors.success};
  `}

  ${(props) =>
    props.$status === "cancelled" &&
    `
    background-color: ${props.theme.colors.errorLight};
    color: ${props.theme.colors.error};
    border: 1px solid ${props.theme.colors.error};
  `}

  ${(props) =>
    props.$status === "returned" &&
    `
    background-color: ${props.theme.colors.warningLight};
    color: ${props.theme.colors.warning};
    border: 1px solid ${props.theme.colors.warning};
  `}
`;

/* Mobile-first: Card layout for invoices */
const InvoiceCard = styled.div`
  display: none; /* Hidden on desktop */
  
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: block;
    background-color: ${(props) => props.theme.colors.surface};
    border: 1px solid ${(props) => props.theme.colors.border};
    border-radius: ${(props) => props.theme.borderRadius.md};
    padding: ${(props) => props.theme.spacing.md};
    margin-bottom: ${(props) => props.theme.spacing.md};
    box-shadow: ${(props) => props.theme.shadows.sm};
    ${(props) =>
      props.$status !== "active" &&
      `
      opacity: 0.7;
    `}
  }
`;

const InvoiceCardHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: ${(props) => props.theme.spacing.sm};
  padding-bottom: ${(props) => props.theme.spacing.sm};
  border-bottom: 2px solid ${(props) => props.theme.colors.border};
`;

const InvoiceCardBody = styled.div`
  display: flex;
  flex-direction: column;
  gap: ${(props) => props.theme.spacing.sm};
`;

const InvoiceCardRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: ${(props) => props.theme.spacing.xs} 0;
  border-bottom: 1px solid ${(props) => props.theme.colors.borderLight};
  
  &:last-child {
    border-bottom: none;
  }
`;

const InvoiceCardLabel = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  font-weight: ${(props) => props.theme.typography.fontWeight.medium};
  color: ${(props) => props.theme.colors.foregroundSecondary};
  min-width: 100px;
`;

const InvoiceCardValue = styled.span`
  font-size: ${(props) => props.theme.typography.fontSize.sm};
  color: ${(props) => props.theme.colors.foreground};
  text-align: right;
  flex: 1;
`;

const InvoiceCardActions = styled.div`
  display: flex;
  gap: ${(props) => props.theme.spacing.xs};
  margin-top: ${(props) => props.theme.spacing.sm};
  padding-top: ${(props) => props.theme.spacing.sm};
  border-top: 1px solid ${(props) => props.theme.colors.border};
  justify-content: flex-end;
`;

/* Container for desktop table view */
const DesktopTableView = styled.div`
  display: block;
  
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: none;
  }
`;

/* Container for mobile card view */
const MobileCardView = styled.div`
  display: none;
  
  @media (max-width: ${(props) => props.theme.breakpoints.md}) {
    display: block;
  }
`;


export default function CashierInvoiceTable({
  invoices,
  currentSortBy,
  currentSortOrder,
  onViewInvoice,
  onDownloadPDF,
  onPrintInvoice,
  printingInvoiceId = null,
  downloadingInvoiceId = null,
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSort = (sortBy, sortOrder) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("sortBy", sortBy);
    params.set("sortOrder", sortOrder);
    params.set("page", "1");

    router.push(`/cashier/invoices?${params.toString()}`);
    router.refresh();
  };

  const [hoveredWarrantyIndex, setHoveredWarrantyIndex] = useState(null);

  const getWarrantyStatusLabel = (status) => {
    switch (status) {
      case "active":
        return "Active";
      case "expired":
        return "Expirée";
      case "none":
        return "Aucune";
      default:
        return status;
    }
  };

  const getWarrantyTooltipText = (invoice) => {
    if (!invoice.hasWarranty || invoice.warrantyStatus === "none") {
      return null;
    }

    // Find first item with warranty
    const itemWithWarranty = invoice.items?.find((item) => item.warranty?.hasWarranty);
    if (!itemWithWarranty) {
      return null;
    }

    const warranty = itemWithWarranty.warranty;
    const durationMonths = warranty.durationMonths;
    const expirationDate = warranty.expirationDate;

    let tooltipText = `Garantie: ${durationMonths} mois`;
    if (expirationDate) {
      const expDate = new Date(expirationDate);
      const formattedDate = expDate.toLocaleDateString("fr-FR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      tooltipText += `\nExpire le: ${formattedDate}`;
    }

    return tooltipText;
  };

  // Check if invoice can be printed (not cancelled or returned)
  const canPrintInvoice = (invoice) => {
    return invoice.status === "active";
  };

  if (!invoices || invoices.length === 0) {
    return (
      <EmptyState
        iconName="file-text"
        title="Aucune facture trouvée"
        description="Vous n'avez pas encore de factures."
      />
    );
  }

  return (
    <>
      {/* Desktop Table View */}
      <DesktopTableView>
        <Table
          header={
            <tr>
              <TableHeader
                label="Numéro de facture"
                sortKey="invoiceNumber"
                currentSortBy={currentSortBy}
                currentSortOrder={currentSortOrder}
                onSort={handleSort}
              />
              <TableHeader
                label="Client"
                sortKey="customer.name"
                currentSortBy={currentSortBy}
                currentSortOrder={currentSortOrder}
                onSort={handleSort}
              />
              <TableHeader
                label="Garantie"
                align="center"
              />
              <TableHeader
                label="Montant total"
                sortKey="totalAmount"
                currentSortBy={currentSortBy}
                currentSortOrder={currentSortOrder}
                onSort={handleSort}
                align="right"
              />
              <TableHeader
                label="État"
                sortKey="status"
                currentSortBy={currentSortBy}
                currentSortOrder={currentSortOrder}
                onSort={handleSort}
                align="center"
              />
              <TableHeader
                label="Date"
                sortKey="createdAt"
                currentSortBy={currentSortBy}
                currentSortOrder={currentSortOrder}
                onSort={handleSort}
              />
              <TableHeader label="Actions" align="center" />
            </tr>
          }
        >
          {invoices.map((invoice) => (
            <TableRow key={invoice._id || invoice.id} $status={invoice.status}>
              <TableCell>
                <InvoiceNumber 
                  style={{ cursor: "pointer", textDecoration: "underline" }}
                  onClick={() => onViewInvoice(invoice)}
                  title="Cliquer pour voir les détails"
                >
                  {invoice.invoiceNumber}
                </InvoiceNumber>
              </TableCell>
              <TableCell>
                <CustomerName>
                  {invoice.customer?.type === "COMPANY"
                    ? invoice.customer?.companyName || "Non renseigné"
                    : invoice.customer?.name || "Non renseigné"}
                </CustomerName>
                <SubLabel>
                  {invoice.customer?.type === "COMPANY"
                    ? invoice.customer?.legalIdentifier || "—"
                    : invoice.customer?.phone || "—"}
                </SubLabel>
                {invoice.customer?.type === "COMPANY" && invoice.customer?.legalIdentifier && (
                  <SubLabel style={{ fontSize: "0.7rem", marginTop: "2px" }}>
                    Raison sociale
                  </SubLabel>
                )}
              </TableCell>
              <TableCell $align="center">
                <div
                  style={{ position: "relative", display: "inline-block" }}
                  onMouseEnter={() => setHoveredWarrantyIndex(invoice._id || invoice.id)}
                  onMouseLeave={() => setHoveredWarrantyIndex(null)}
                >
                  <WarrantyBadge 
                    $status={invoice.warrantyStatus}
                    $hasTooltip={!!getWarrantyTooltipText(invoice)}
                  >
                    {invoice.warrantyStatus === "active" && <AppIcon name="shield" size="xs" color="success" />}
                    {invoice.warrantyStatus === "expired" && <AppIcon name="shield" size="xs" color="error" />}
                    {getWarrantyStatusLabel(invoice.warrantyStatus)}
                  </WarrantyBadge>
                  {hoveredWarrantyIndex === (invoice._id || invoice.id) && getWarrantyTooltipText(invoice) && (
                    <WarrantyTooltip $show={true}>
                      {getWarrantyTooltipText(invoice).split("\n").map((line, idx) => (
                        <div key={idx}>{line}</div>
                      ))}
                    </WarrantyTooltip>
                  )}
                </div>
              </TableCell>
              <TableCell $align="right">
                <strong>{formatCurrency(invoice.totalAmount)}</strong>
              </TableCell>
              <TableCell $align="center">
                {invoice.status === "active" ? (
                  <StatusBadge $status="active">Active</StatusBadge>
                ) : invoice.status === "cancelled" ? (
                  <StatusBadge $status="cancelled">Annulée</StatusBadge>
                ) : invoice.status === "returned" ? (
                  <StatusBadge $status="returned">Retournée</StatusBadge>
                ) : (
                  <StatusBadge $status="active">{invoice.status}</StatusBadge>
                )}
              </TableCell>
              <TableCell>
                <SubLabel>{formatDateTime(invoice.createdAt)}</SubLabel>
              </TableCell>
              <TableCell $align="center">
                <TableActionButtons
                  iconOnly={false}
                  align="center"
                  customButtons={[
                    {
                      label: "Voir",
                      icon: "eye",
                      onClick: (e) => {
                        e?.preventDefault?.();
                        e?.stopPropagation?.();
                        if (onViewInvoice && typeof onViewInvoice === "function") {
                          onViewInvoice(invoice);
                        }
                      },
                      title: "Voir les détails",
                      ariaLabel: "Voir les détails",
                    },
                    {
                      label: printingInvoiceId === (invoice._id || invoice.id) ? "Impression..." : "Imprimer",
                      icon: printingInvoiceId === (invoice._id || invoice.id) ? "loader" : "printer",
                      onClick: (e) => {
                        e?.preventDefault?.();
                        e?.stopPropagation?.();
                        if (onPrintInvoice && typeof onPrintInvoice === "function") {
                          onPrintInvoice(invoice._id || invoice.id);
                        }
                      },
                      disabled: !canPrintInvoice(invoice) || printingInvoiceId === (invoice._id || invoice.id),
                      title: !canPrintInvoice(invoice)
                        ? invoice.status === "cancelled"
                          ? "Cette facture est annulée. Elle ne peut pas être imprimée."
                          : invoice.status === "returned"
                          ? "Cette facture est retournée. Elle ne peut pas être imprimée."
                          : "Cette facture ne peut pas être imprimée."
                        : printingInvoiceId === (invoice._id || invoice.id)
                        ? "Impression en cours..."
                        : "Imprimer",
                      ariaLabel: "Imprimer",
                    },
                    {
                      label: downloadingInvoiceId === (invoice._id || invoice.id) ? "Téléchargement..." : "PDF",
                      icon: downloadingInvoiceId === (invoice._id || invoice.id) ? "loader" : "download",
                      onClick: (e) => {
                        e?.preventDefault?.();
                        e?.stopPropagation?.();
                        if (onDownloadPDF && typeof onDownloadPDF === "function") {
                          onDownloadPDF(invoice._id || invoice.id);
                        }
                      },
                      disabled: !canPrintInvoice(invoice) || downloadingInvoiceId === (invoice._id || invoice.id),
                      title: !canPrintInvoice(invoice)
                        ? invoice.status === "cancelled"
                          ? "Cette facture est annulée. Elle ne peut pas être téléchargée."
                          : invoice.status === "returned"
                          ? "Cette facture est retournée. Elle ne peut pas être téléchargée."
                          : "Cette facture ne peut pas être téléchargée."
                        : downloadingInvoiceId === (invoice._id || invoice.id)
                        ? "Téléchargement en cours..."
                        : "Télécharger PDF",
                      ariaLabel: "Télécharger PDF",
                    },
                  ]}
                />
              </TableCell>
            </TableRow>
          ))}
        </Table>
      </DesktopTableView>

      {/* Mobile Card View */}
      <MobileCardView>
        {invoices.map((invoice) => (
          <InvoiceCard key={invoice._id || invoice.id} $status={invoice.status}>
            <InvoiceCardHeader>
              <InvoiceNumber 
                style={{ cursor: "pointer", textDecoration: "underline", fontSize: "1.125rem", fontWeight: "600" }}
                onClick={() => onViewInvoice(invoice)}
              >
                {invoice.invoiceNumber}
              </InvoiceNumber>
              {invoice.status === "active" ? (
                <StatusBadge $status="active">Active</StatusBadge>
              ) : invoice.status === "cancelled" ? (
                <StatusBadge $status="cancelled">Annulée</StatusBadge>
              ) : invoice.status === "returned" ? (
                <StatusBadge $status="returned">Retournée</StatusBadge>
              ) : (
                <StatusBadge $status="active">{invoice.status}</StatusBadge>
              )}
            </InvoiceCardHeader>
            <InvoiceCardBody>
              <InvoiceCardRow>
                <InvoiceCardLabel>Client:</InvoiceCardLabel>
                <InvoiceCardValue>
                  <CustomerName>
                    {invoice.customer?.type === "COMPANY"
                      ? invoice.customer?.companyName || "Non renseigné"
                      : invoice.customer?.name || "Non renseigné"}
                  </CustomerName>
                  <SubLabel style={{ display: "block", marginTop: "4px" }}>
                    {invoice.customer?.type === "COMPANY"
                      ? invoice.customer?.legalIdentifier || "—"
                      : invoice.customer?.phone || "—"}
                  </SubLabel>
                  {invoice.customer?.type === "COMPANY" && invoice.customer?.legalIdentifier && (
                    <SubLabel style={{ display: "block", marginTop: "2px", fontSize: "0.7rem", opacity: 0.8 }}>
                      Identifiant fiscal
                    </SubLabel>
                  )}
                </InvoiceCardValue>
              </InvoiceCardRow>
              <InvoiceCardRow>
                <InvoiceCardLabel>Garantie:</InvoiceCardLabel>
                <InvoiceCardValue>
                  <WarrantyBadge 
                    $status={invoice.warrantyStatus}
                    $hasTooltip={false}
                  >
                    {invoice.warrantyStatus === "active" && <AppIcon name="shield" size="xs" color="success" />}
                    {invoice.warrantyStatus === "expired" && <AppIcon name="shield" size="xs" color="error" />}
                    {getWarrantyStatusLabel(invoice.warrantyStatus)}
                  </WarrantyBadge>
                </InvoiceCardValue>
              </InvoiceCardRow>
              <InvoiceCardRow>
                <InvoiceCardLabel>Montant:</InvoiceCardLabel>
                <InvoiceCardValue>
                  <strong style={{ fontSize: "1rem" }}>{formatCurrency(invoice.totalAmount)}</strong>
                </InvoiceCardValue>
              </InvoiceCardRow>
              <InvoiceCardRow>
                <InvoiceCardLabel>Date:</InvoiceCardLabel>
                <InvoiceCardValue>{formatDateTime(invoice.createdAt)}</InvoiceCardValue>
              </InvoiceCardRow>
            </InvoiceCardBody>
            <InvoiceCardActions>
              <TableActionButtons
                iconOnly={true}
                align="right"
                customButtons={[
                  {
                    label: "Voir",
                    icon: "eye",
                    onClick: (e) => {
                      e?.preventDefault?.();
                      e?.stopPropagation?.();
                      if (onViewInvoice && typeof onViewInvoice === "function") {
                        onViewInvoice(invoice);
                      }
                    },
                    title: "Voir les détails",
                    ariaLabel: "Voir les détails",
                  },
                  {
                    label: printingInvoiceId === (invoice._id || invoice.id) ? "Impression..." : "Imprimer",
                    icon: printingInvoiceId === (invoice._id || invoice.id) ? "loader" : "printer",
                    onClick: (e) => {
                      e?.preventDefault?.();
                      e?.stopPropagation?.();
                      if (onPrintInvoice && typeof onPrintInvoice === "function") {
                        onPrintInvoice(invoice._id || invoice.id);
                      }
                    },
                    disabled: !canPrintInvoice(invoice) || printingInvoiceId === (invoice._id || invoice.id),
                    title: !canPrintInvoice(invoice)
                      ? invoice.status === "cancelled"
                        ? "Cette facture est annulée. Elle ne peut pas être imprimée."
                        : invoice.status === "returned"
                        ? "Cette facture est retournée. Elle ne peut pas être imprimée."
                        : "Cette facture ne peut pas être imprimée."
                      : printingInvoiceId === (invoice._id || invoice.id)
                      ? "Impression en cours..."
                      : "Imprimer",
                    ariaLabel: "Imprimer",
                  },
                  {
                    label: downloadingInvoiceId === (invoice._id || invoice.id) ? "Téléchargement..." : "PDF",
                    icon: downloadingInvoiceId === (invoice._id || invoice.id) ? "loader" : "download",
                    onClick: (e) => {
                      e?.preventDefault?.();
                      e?.stopPropagation?.();
                      if (onDownloadPDF && typeof onDownloadPDF === "function") {
                        onDownloadPDF(invoice._id || invoice.id);
                      }
                    },
                    disabled: !canPrintInvoice(invoice) || downloadingInvoiceId === (invoice._id || invoice.id),
                    title: !canPrintInvoice(invoice)
                      ? invoice.status === "cancelled"
                        ? "Cette facture est annulée. Elle ne peut pas être téléchargée."
                        : invoice.status === "returned"
                        ? "Cette facture est retournée. Elle ne peut pas être téléchargée."
                        : "Cette facture ne peut pas être téléchargée."
                      : downloadingInvoiceId === (invoice._id || invoice.id)
                      ? "Téléchargement en cours..."
                      : "Télécharger PDF",
                    ariaLabel: "Télécharger PDF",
                  },
                ]}
              />
            </InvoiceCardActions>
          </InvoiceCard>
        ))}
      </MobileCardView>
    </>
  );
}

