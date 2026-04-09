/**
 * PrintService - Centralized Printing Architecture
 *
 * @description Production-grade printing service that handles both
 *              Electron and Browser environments transparently.
 *              UI components only express intent, never execute printing.
 *
 * @architecture
 *   - Browser: Navigates to /print pages, user prints normally
 *   - Electron: Delegates to main process via IPC, native printing
 *
 * @security No environment-specific hacks in UI components
 * @version 1.0.0
 */

/**
 * Check if running inside Electron
 * @returns {boolean}
 */
export function isElectron() {
  return (
    typeof window !== "undefined" &&
    window.electronAPI?.app?.isElectron === true
  );
}

/**
 * Request invoice printing
 *
 * @description UI components call this function to request printing.
 *              The function handles environment detection internally.
 *
 * @param {string} invoiceId - Invoice ID to print
 * @param {Object} options - Print options
 * @param {boolean} options.silent - Silent print (no dialog), default false
 * @returns {Promise<{success: boolean, error?: string}>}
 *
 * @example
 * // In React component - NO conditionals needed
 * import { requestInvoicePrint } from '@/lib/services/PrintService';
 *
 * const handlePrint = async (invoiceId) => {
 *   const result = await requestInvoicePrint(invoiceId);
 *   if (!result.success) {
 *     alert(result.error);
 *   }
 * };
 */
export async function requestInvoicePrint(invoiceId, options = {}) {
  if (!invoiceId) {
    return { success: false, error: "Invoice ID is required" };
  }

  try {
    if (isElectron()) {
      // Electron: Use IPC to delegate printing to main process
      return await electronPrint(invoiceId, options);
    } else {
      // Browser: Navigate to print page
      return await browserPrint(invoiceId, options);
    }
  } catch (error) {
    console.error("[PrintService] Error:", error);
    return {
      success: false,
      error: error.message || "Erreur lors de l'impression",
    };
  }
}

/**
 * Request guarantee printing
 *
 * @description UI components call this function to request guarantee printing.
 *              The function handles environment detection internally.
 *
 * @param {string} guaranteeId - Guarantee ID to print
 * @param {Object} options - Print options
 * @param {boolean} options.silent - Silent print (no dialog), default false
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function requestGuaranteePrint(guaranteeId, options = {}) {
  if (!guaranteeId) {
    return { success: false, error: "Guarantee ID is required" };
  }

  try {
    if (isElectron()) {
      // Electron: Use IPC to delegate printing to main process
      return await electronPrintGuarantee(guaranteeId, options);
    } else {
      // Browser: Navigate to print page
      return await browserPrintGuarantee(guaranteeId, options);
    }
  } catch (error) {
    console.error("[PrintService] Guarantee print error:", error);
    return {
      success: false,
      error: error.message || "Erreur lors de l'impression de la garantie",
    };
  }
}

/**
 * Request daily summary printing
 *
 * @param {Object} summaryData - Summary data to print
 * @param {Object} options - Print options
 * @returns {Promise<{success: boolean, error?: string}>}
 */
export async function requestDailySummaryPrint(summaryData, options = {}) {
  if (!summaryData) {
    return { success: false, error: "Summary data is required" };
  }

  try {
    if (isElectron()) {
      // Electron: Generate HTML and print via IPC
      const html = generateDailySummaryHTML(summaryData);
      return await window.electronAPI.print.printHTML(html, {
        printBackground: true,
        ...options,
      });
    } else {
      // Browser: Open print-friendly popup
      return await browserPrintDailySummary(summaryData);
    }
  } catch (error) {
    console.error("[PrintService] Error:", error);
    return {
      success: false,
      error: error.message || "Erreur lors de l'impression",
    };
  }
}

// =============================================================================
// ELECTRON PRINTING (Private)
// =============================================================================

/**
 * Print invoice in Electron environment
 * Fetches HTML from API (with auth cookies) then prints via IPC
 * @private
 */
async function electronPrint(invoiceId, options) {
  // Fetch HTML from API - this request has the auth cookies
  const apiUrl = `/api/invoices/${invoiceId}/print-html`;

  const response = await fetch(apiUrl, {
    credentials: "include", // Include cookies for authentication
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[PrintService] API error:", response.status, errorText);
    throw new Error(
      `Erreur lors du chargement de la facture (${response.status})`
    );
  }

  const html = await response.text();

  // Send HTML to Electron for printing (bypasses auth issues with hidden window)
  const result = await window.electronAPI.print.printHTML(html, {
    printBackground: true,
    margins: { marginType: "default" },
    ...options,
  });

  return result;
}

// =============================================================================
// BROWSER PRINTING (Private)
// =============================================================================

/**
 * Print guarantee in Electron environment
 * Fetches HTML from API (with auth cookies) then prints via IPC
 * @private
 */
async function electronPrintGuarantee(guaranteeId, options) {
  // Fetch HTML from API - this request has the auth cookies
  const apiUrl = `/api/guarantees/${guaranteeId}/html`;

  const response = await fetch(apiUrl, {
    credentials: "include", // Include cookies for authentication
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(
      "[PrintService] Guarantee API error:",
      response.status,
      errorText
    );
    throw new Error(
      `Erreur lors du chargement de la garantie (${response.status})`
    );
  }

  const html = await response.text();

  // Send HTML to Electron for printing (bypasses auth issues with hidden window)
  const result = await window.electronAPI.print.printHTML(html, {
    printBackground: true,
    margins: { marginType: "default" },
    ...options,
  });

  return result;
}

/**
 * Print invoice in Browser environment
 * Opens dedicated print page - user sees invoice and can print with Ctrl+P
 * @private
 */
async function browserPrint(invoiceId, _options) {
  // Open the isolated print page (uses Route Group for complete isolation)
  // This page renders the invoice HTML directly without any app shell
  const printUrl = `/invoice/${invoiceId}`;

  // Open in new tab - user will see the invoice and can print with Ctrl+P
  const printWindow = window.open(printUrl, "_blank");

  if (!printWindow) {
    return {
      success: false,
      error: "Veuillez autoriser les fenêtres pop-up pour imprimer.",
    };
  }

  return { success: true };
}

/**
 * Print guarantee in Browser environment
 * Opens dedicated print page
 * @private
 */
async function browserPrintGuarantee(guaranteeId, _options) {
  const printUrl = `/guarantee/${guaranteeId}`;

  const printWindow = window.open(printUrl, "_blank");

  if (!printWindow) {
    return {
      success: false,
      error: "Veuillez autoriser les fenêtres pop-up pour imprimer.",
    };
  }

  return { success: true };
}

/**
 * Print daily summary in Browser environment
 * @private
 */
async function browserPrintDailySummary(summaryData) {
  const html = generateDailySummaryHTML(summaryData);

  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    return {
      success: false,
      error: "Veuillez autoriser les fenêtres pop-up pour imprimer.",
    };
  }

  printWindow.document.write(html);
  printWindow.document.close();

  // Wait for content to load, then trigger print
  printWindow.onload = () => {
    printWindow.print();
  };

  return { success: true };
}

// =============================================================================
// HTML GENERATORS (Private)
// =============================================================================

/**
 * Generate HTML for daily summary print
 * @private
 */
function generateDailySummaryHTML(data) {
  const {
    date,
    dayName,
    currentTime,
    totalAmount,
    transactions = [],
    currencySymbol = "MAD",
  } = data;

  const formatCurrency = (value) => {
    return new Intl.NumberFormat("fr-MA", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value || 0);
  };

  const transactionRows = transactions
    .map(
      (t) => `
    <tr>
      <td>${t.type || "N/A"}</td>
      <td>${t.productName || "Produit inconnu"}</td>
      <td style="text-align: center;">${t.quantity || 0}</td>
      <td style="text-align: right;">${formatCurrency(t.unitPriceHT)} ${currencySymbol}</td>
      <td style="text-align: right;">${formatCurrency(t.totalAmountHT)} ${currencySymbol}</td>
    </tr>
  `
    )
    .join("");

  return `
    <!DOCTYPE html>
    <html lang="fr">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Résumé quotidien - ${date}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; 
          padding: 40px; 
          color: #1a1a1a;
          line-height: 1.6;
        }
        .container { max-width: 800px; margin: 0 auto; }
        h1 { font-size: 28px; color: #2563eb; margin-bottom: 10px; }
        .date { color: #6b7280; margin-bottom: 30px; }
        .summary-box { 
          background: #f0f9ff; 
          border: 2px solid #2563eb; 
          border-radius: 12px; 
          padding: 30px; 
          text-align: center; 
          margin-bottom: 30px; 
        }
        .summary-label { font-size: 14px; color: #6b7280; margin-bottom: 10px; }
        .summary-amount { font-size: 42px; font-weight: 700; color: #2563eb; }
        .summary-note { font-size: 12px; color: #9ca3af; margin-top: 10px; }
        h2 { font-size: 18px; margin-bottom: 15px; color: #374151; }
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th { 
          background: #2563eb; 
          color: white; 
          padding: 12px; 
          text-align: left; 
          font-size: 12px; 
          text-transform: uppercase; 
        }
        td { padding: 12px; border-bottom: 1px solid #e5e7eb; font-size: 13px; }
        tr:hover { background: #f9fafb; }
        .total-row { font-weight: 700; background: #f0f9ff; }
        .footer { 
          margin-top: 40px; 
          padding-top: 20px; 
          border-top: 1px solid #e5e7eb; 
          text-align: center; 
          font-size: 11px; 
          color: #9ca3af; 
        }
        @media print {
          body { padding: 20px; }
          .summary-box { break-inside: avoid; }
        }
      </style>
    </head>
    <body>
      <div class="container">
        <h1>Résumé quotidien</h1>
        <p class="date">${dayName}, ${date} - ${currentTime}</p>
        
        <div class="summary-box">
          <div class="summary-label">Montant total à remettre aujourd'hui</div>
          <div class="summary-amount">${formatCurrency(totalAmount)} ${currencySymbol}</div>
          <div class="summary-note">(Opérations réussies uniquement)</div>
        </div>

        <h2>Liste des transactions (${transactions.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Type</th>
              <th>Produit</th>
              <th style="text-align: center;">Qté</th>
              <th style="text-align: right;">Prix unit.</th>
              <th style="text-align: right;">Montant</th>
            </tr>
          </thead>
          <tbody>
            ${transactionRows}
            <tr class="total-row">
              <td colspan="4">Total</td>
              <td style="text-align: right;">${formatCurrency(totalAmount)} ${currencySymbol}</td>
            </tr>
          </tbody>
        </table>

        <div class="footer">
          Ce résumé exclut les ventes annulées et retournées.
        </div>
      </div>
    </body>
    </html>
  `;
}

// =============================================================================
// EXPORTS
// =============================================================================

export default {
  isElectron,
  requestInvoicePrint,
  requestGuaranteePrint,
  requestDailySummaryPrint,
};
