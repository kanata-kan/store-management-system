/**
 * Invoice Print Page - Render-Only
 *
 * @description Pure render page designed for printing.
 *              NO window.print(), NO side effects, NO conditional logic.
 *              Can be printed by Electron (webContents.print) or Browser (Ctrl+P).
 *
 * @architecture This page is loaded by:
 *   - Electron: Hidden BrowserWindow → webContents.print()
 *   - Browser: New tab → User presses Ctrl+P or uses browser print
 *
 * @security Server-side authorization via requireCashier middleware
 */

import { cookies } from "next/headers";
import connectDB from "@/lib/db/connect.js";
import InvoiceService from "@/lib/services/InvoiceService.js";
import AuthService from "@/lib/services/AuthService.js";
import { notFound } from "next/navigation";
import "./print.css";

/**
 * Get invoice data with authorization
 */
async function getInvoiceForPrint(invoiceId) {
  try {
    await connectDB();

    // Get session token from cookies
    const cookieStore = cookies();
    const token = cookieStore.get("session_token")?.value;

    if (!token) {
      return { error: "Unauthorized", status: 401 };
    }

    // Verify token and get user via AuthService
    const user = await AuthService.getUserFromSession(token);
    if (!user || !user.id) {
      return { error: "Invalid token", status: 401 };
    }

    // Get invoice with authorization check
    const invoice = await InvoiceService.getInvoiceById(invoiceId, {
      id: user.id,
      role: user.role,
    });

    if (!invoice) {
      return { error: "Invoice not found", status: 404 };
    }

    return { invoice };
  } catch (error) {
    console.error("[Print Page] Error:", error);
    return { error: error.message, status: 500 };
  }
}

/**
 * Format currency value
 */
function formatCurrency(value) {
  return new Intl.NumberFormat("fr-MA", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

/**
 * Format date
 */
function formatDate(date) {
  return new Date(date).toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Invoice Print Page Component
 * Pure HTML render - optimized for printing
 */
export default async function InvoicePrintPage({ params }) {
  const { id } = params;

  const result = await getInvoiceForPrint(id);

  if (result.error) {
    if (result.status === 404) {
      notFound();
    }
    return (
      <div style={{ padding: "40px", fontFamily: "Arial, sans-serif" }}>
        <h1>Erreur</h1>
        <p>{result.error}</p>
      </div>
    );
  }

  const { invoice } = result;
  const currencySymbol = "MAD";

  // Calculate totals
  const subtotal =
    invoice.items?.reduce((sum, item) => sum + (item.totalPrice || 0), 0) ||
    invoice.totalAmount ||
    0;

  return (
    <div className="print-page">
      <div className="invoice-container">
        {/* Header */}
        <div className="invoice-header">
          <h1 className="invoice-title">FACTURE</h1>
          <div className="invoice-number">N° {invoice.invoiceNumber}</div>
        </div>

        {/* Store Info */}
        <div className="store-info">
          <div className="section-title">Informations du magasin</div>
          <p>
            <strong>Abidin Électroménager</strong>
          </p>
          <p>Adresse du magasin</p>
          <p>Téléphone: +212 XXX XXX XXX</p>
        </div>

        {/* Customer and Invoice Info */}
        <div className="info-grid">
          <div className="info-section">
            <div className="section-title">Informations client</div>
            <p>
              <strong>Nom:</strong>{" "}
              {invoice.customer?.type === "COMPANY"
                ? invoice.customer?.companyName
                : invoice.customer?.name || "Non renseigné"}
            </p>
            <p>
              <strong>Téléphone:</strong>{" "}
              {invoice.customer?.phone || "Non renseigné"}
            </p>
            {invoice.customer?.type === "COMPANY" &&
              invoice.customer?.legalIdentifier && (
                <p>
                  <strong>ID:</strong> {invoice.customer.legalIdentifier}
                </p>
              )}
          </div>

          <div className="info-section">
            <div className="section-title">Détails de la facture</div>
            <p>
              <strong>Date:</strong> {formatDate(invoice.createdAt)}
            </p>
            <p>
              <strong>Caissier:</strong> {invoice.cashier?.name || "N/A"}
            </p>
            <p>
              <strong>Statut:</strong>{" "}
              {invoice.status === "active"
                ? "Active"
                : invoice.status === "cancelled"
                  ? "Annulée"
                  : invoice.status === "returned"
                    ? "Retournée"
                    : invoice.status}
            </p>
          </div>
        </div>

        {/* Items Table */}
        <table className="items-table">
          <thead>
            <tr>
              <th>Article</th>
              <th className="text-center">Qté</th>
              <th style={{ textAlign: "right" }}>Prix unit.</th>
              <th style={{ textAlign: "right" }}>Total</th>
              <th className="text-center">Garantie</th>
            </tr>
          </thead>
          <tbody>
            {invoice.items?.map((item, index) => (
              <tr key={index}>
                <td>
                  <span className="product-name">
                    {item.productName || item.product?.name || "Produit"}
                  </span>
                </td>
                <td className="text-center">{item.quantity}</td>
                <td style={{ textAlign: "right" }}>
                  {formatCurrency(item.unitPrice)} {currencySymbol}
                </td>
                <td style={{ textAlign: "right" }}>
                  {formatCurrency(item.totalPrice)} {currencySymbol}
                </td>
                <td className="text-center">
                  {item.warrantyMonths > 0 ? (
                    <span className="warranty-badge">
                      {item.warrantyMonths} mois
                    </span>
                  ) : (
                    <span className="warranty-badge no-warranty">—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="totals-section">
          <div className="totals-box">
            <div className="total-row">
              <span className="total-label">Sous-total:</span>
              <span className="total-value">
                {formatCurrency(subtotal)} {currencySymbol}
              </span>
            </div>
            <div className="total-row grand-total">
              <span className="total-label">TOTAL:</span>
              <span className="total-value">
                {formatCurrency(invoice.totalAmount)} {currencySymbol}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="invoice-footer">
          Facture générée le {formatDate(new Date())}
        </div>
      </div>
    </div>
  );
}

/**
 * Generate dynamic metadata for the page
 */
export async function generateMetadata() {
  return {
    title: `Facture - Impression`,
  };
}
