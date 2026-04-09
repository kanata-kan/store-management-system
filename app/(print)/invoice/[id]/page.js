/**
 * Invoice Print Page - Render-Only
 *
 * @description Server Component that renders invoice HTML for printing.
 *              Fetches pre-rendered HTML from the API and displays it.
 *
 * @flow
 *   Browser: User navigates here → sees invoice → presses Ctrl+P
 *   Electron: Hidden window loads this → webContents.print()
 *
 * @security Server-side rendering with cookie-based authentication
 */

import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import connectDB from "@/lib/db/connect.js";
import InvoiceService from "@/lib/services/InvoiceService.js";
import AuthService from "@/lib/services/AuthService.js";
import { renderInvoiceHTML } from "@/lib/utils/pdfHelpers.js";
import StoreSettings from "@/lib/models/StoreSettings.js";
import {
  shouldUseNewDocumentRenderer,
  isDocumentRendererShadowMode,
} from "@/lib/utils/featureFlags.js";
import { renderInvoice as renderInvoiceV3 } from "@/lib/document-renderer/index.js";

/**
 * Get invoice data and render HTML server-side
 */
async function getInvoiceHTML(invoiceId) {
  try {
    await connectDB();

    // Get session token from cookies
    const cookieStore = cookies();
    const token = cookieStore.get("session_token")?.value;

    if (!token) {
      return { error: "Non autorisé", status: 401 };
    }

    // Verify token and get user
    const user = await AuthService.getUserFromSession(token);
    if (!user || !user.id) {
      return { error: "Session expirée", status: 401 };
    }

    // Get invoice with authorization check
    const invoice = await InvoiceService.getInvoiceById(invoiceId, {
      id: user.id,
      role: user.role,
    });

    if (!invoice) {
      return { error: "Facture non trouvée", status: 404 };
    }

    // Get store settings from database
    const storeSettings = await StoreSettings.getActiveSettings();

    // Determine renderer based on feature flag
    const useV3 = shouldUseNewDocumentRenderer();
    const shadowMode = isDocumentRendererShadowMode();

    let html;
    if (useV3) {
      html = renderInvoiceV3(invoice, storeSettings);
    } else {
      html = renderInvoiceHTML(invoice, storeSettings);
    }

    // Shadow mode: run v3 in parallel for comparison
    if (shadowMode) {
      try {
        const _v3Html = renderInvoiceV3(invoice, storeSettings);
        console.warn(
          `[DocRenderer Shadow] Print page v3 OK for ${invoice.invoiceNumber}, ` +
            `v2=${html.length}b, v3=${_v3Html.length}b`
        );
      } catch (shadowErr) {
        console.error(
          `[DocRenderer Shadow] Print page v3 FAILED: ${shadowErr.message}`
        );
      }
    }

    return { html };
  } catch (error) {
    console.error("[Print Page] Error:", error);
    return { error: error.message || "Erreur serveur", status: 500 };
  }
}

/**
 * Error display component (no html/body - uses parent layout)
 */
function ErrorDisplay({ message, status }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif",
        background: "#f3f4f6",
      }}
    >
      <div
        style={{
          background: "white",
          padding: "40px",
          borderRadius: "12px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          textAlign: "center",
          maxWidth: "400px",
        }}
      >
        <div style={{ fontSize: "48px", marginBottom: "20px" }}>⚠️</div>
        <h1
          style={{ color: "#dc2626", fontSize: "24px", marginBottom: "10px" }}
        >
          Erreur {status}
        </h1>
        <p style={{ color: "#6b7280", lineHeight: 1.6, marginBottom: "20px" }}>
          {message}
        </p>
        <a
          href="javascript:history.back()"
          style={{
            display: "inline-block",
            padding: "10px 20px",
            background: "#2563eb",
            color: "white",
            textDecoration: "none",
            borderRadius: "6px",
          }}
        >
          Retour
        </a>
      </div>
    </div>
  );
}

/**
 * Invoice Print Page Component
 */
export default async function InvoicePrintPage({ params }) {
  const { id } = params;

  // Validate ID
  if (!id || typeof id !== "string") {
    notFound();
  }

  // Get invoice HTML
  const result = await getInvoiceHTML(id);

  // Handle errors
  if (result.error) {
    if (result.status === 404) {
      notFound();
    }
    return <ErrorDisplay message={result.error} status={result.status} />;
  }

  // Render the invoice HTML directly
  // The HTML from pdfHelpers includes all CSS inline
  return (
    <div
      dangerouslySetInnerHTML={{ __html: result.html }}
      style={{ margin: 0, padding: 0 }}
    />
  );
}

/**
 * Generate metadata
 */
export async function generateMetadata({ params }) {
  return {
    title: `Facture ${params.id} - Impression`,
  };
}
