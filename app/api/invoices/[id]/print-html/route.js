/**
 * Invoice Print HTML API Route
 *
 * GET /api/invoices/[id]/print-html - Returns print-ready HTML for invoice
 *
 * @description Returns the complete HTML document using the EXISTING template
 *              from pdfHelpers.js. This ensures:
 *              - NO template duplication
 *              - Same template for Invoice/Receipt, Company/Person, With/Without TVA
 *              - Can be loaded by Electron BrowserWindow or Browser tab
 *
 * @architecture
 *   - Browser: Opens this URL in new tab, user prints with Ctrl+P
 *   - Electron: Loads this URL in hidden BrowserWindow, calls webContents.print()
 *
 * Authorization: Manager (all invoices) or Cashier (own invoices only)
 */

import InvoiceService from "@/lib/services/InvoiceService.js";
import { requireCashier } from "@/lib/auth/middleware.js";
import connectDB from "@/lib/db/connect.js";
import { renderInvoiceHTML } from "@/lib/utils/pdfHelpers.js";
import StoreSettings from "@/lib/models/StoreSettings.js";
import {
  shouldUseNewDocumentRenderer,
  isDocumentRendererShadowMode,
} from "@/lib/utils/featureFlags.js";
import { renderInvoice as renderInvoiceV3 } from "@/lib/document-renderer/index.js";

/**
 * GET /api/invoices/[id]/print-html
 * Returns print-ready HTML using the existing template
 */
export async function GET(request, { params }) {
  try {
    await connectDB();

    // Authorization: requireCashier allows both managers and cashiers
    const user = await requireCashier(request);

    const { id } = params;

    // Validate invoice ID
    if (!id || typeof id !== "string" || id.trim().length === 0) {
      return new Response(generateErrorHTML("Invoice ID is required"), {
        status: 400,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    const invoiceId = id.trim();

    // Get invoice with authorization check
    // InvoiceService.getInvoiceById enforces ownership rules:
    // - Managers: Can access any invoice
    // - Cashiers: Can only access their own invoices
    const invoice = await InvoiceService.getInvoiceById(invoiceId, {
      id: user.id,
      role: user.role,
    });

    if (!invoice) {
      return new Response(generateErrorHTML("Invoice not found"), {
        status: 404,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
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
          `[DocRenderer Shadow] print-html v3 OK for ${invoice.invoiceNumber}, ` +
            `v2=${html.length}b, v3=${_v3Html.length}b`
        );
      } catch (shadowErr) {
        console.error(
          `[DocRenderer Shadow] print-html v3 FAILED: ${shadowErr.message}`
        );
      }
    }

    // Return complete HTML document
    return new Response(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[Print HTML Route Error]:", err.message);

    // Handle authorization errors
    if (err.code === "UNAUTHORIZED" || err.status === 401) {
      return new Response(
        generateErrorHTML("Authentification requise. Veuillez vous connecter."),
        {
          status: 401,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }

    // Handle forbidden errors
    if (err.code === "FORBIDDEN" || err.status === 403) {
      return new Response(
        generateErrorHTML("Vous n'avez pas accès à cette facture."),
        {
          status: 403,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }

    // Generic error
    return new Response(
      generateErrorHTML(
        err.message || "Erreur lors du chargement de la facture"
      ),
      {
        status: err.status || 500,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  }
}

/**
 * Generate error HTML page
 * @param {string} message - Error message to display
 * @returns {string} HTML string
 */
function generateErrorHTML(message) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Erreur - Impression</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: #f3f4f6;
    }
    .error-container {
      background: white;
      padding: 40px;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      text-align: center;
      max-width: 400px;
    }
    .error-icon {
      font-size: 48px;
      margin-bottom: 20px;
    }
    h1 {
      color: #dc2626;
      font-size: 24px;
      margin-bottom: 10px;
    }
    p {
      color: #6b7280;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="error-container">
    <div class="error-icon">⚠️</div>
    <h1>Erreur</h1>
    <p>${escapeHtml(message)}</p>
  </div>
</body>
</html>`;
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text) {
  if (!text) return "";
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
}
