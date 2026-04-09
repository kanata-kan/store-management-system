/**
 * Print Invoice Example - Electron Desktop App
 *
 * This example demonstrates how to implement professional invoice printing
 * in your Next.js/React application when running inside Electron.
 *
 * @usage Import and use in your invoice/receipt components
 */

// =============================================================================
// Example 1: Simple Print Button Component (React)
// =============================================================================

/**
 * Basic print button that prints an invoice by URL
 */
export function PrintInvoiceButton({ invoiceId }) {
  const [printing, setPrinting] = React.useState(false);

  const handlePrint = async () => {
    // Check if running in Electron
    if (!window.electronAPI?.print) {
      alert("الطباعة متاحة فقط في تطبيق سطح المكتب");
      return;
    }

    setPrinting(true);

    try {
      const printURL = `/api/invoice/${invoiceId}/print`;

      const result = await window.electronAPI.print.printURL(printURL, {
        printBackground: true,
        margins: { marginType: "none" },
      });

      if (result.success) {
        alert("✅ تم طباعة الفاتورة بنجاح");
      } else {
        alert("❌ فشل الطباعة: " + result.error);
      }
    } catch (error) {
      console.error("Print error:", error);
      alert("حدث خطأ أثناء الطباعة");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <button
      onClick={handlePrint}
      disabled={printing}
      className="btn btn-primary"
    >
      {printing ? "⏳ جاري الطباعة..." : "🖨️ طباعة الفاتورة"}
    </button>
  );
}

// =============================================================================
// Example 2: Print Receipt with Generated HTML (React)
// =============================================================================

/**
 * Generate and print receipt HTML dynamically
 * Perfect for POS systems
 */
export function PrintReceiptButton({ orderData }) {
  const [printing, setPrinting] = React.useState(false);

  const generateReceiptHTML = (order) => {
    return `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>فاتورة - ${order.id}</title>
        <style>
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body {
            font-family: 'Arial', sans-serif;
            padding: 15mm;
            font-size: 11pt;
            direction: rtl;
          }
          
          .receipt {
            max-width: 80mm;
            margin: 0 auto;
          }
          
          .header {
            text-align: center;
            border-bottom: 2px solid #000;
            padding-bottom: 10px;
            margin-bottom: 15px;
          }
          
          .company-name {
            font-size: 18pt;
            font-weight: bold;
            margin-bottom: 5px;
          }
          
          .company-info {
            font-size: 9pt;
            color: #666;
          }
          
          .invoice-info {
            margin: 15px 0;
            font-size: 10pt;
          }
          
          .invoice-info div {
            display: flex;
            justify-content: space-between;
            padding: 3px 0;
          }
          
          .items {
            margin: 15px 0;
          }
          
          .items-header {
            display: grid;
            grid-template-columns: 2fr 1fr 1fr 1fr;
            gap: 5px;
            padding: 8px 0;
            border-bottom: 1px solid #000;
            font-weight: bold;
            font-size: 10pt;
          }
          
          .item {
            display: grid;
            grid-template-columns: 2fr 1fr 1fr 1fr;
            gap: 5px;
            padding: 8px 0;
            border-bottom: 1px dashed #ccc;
            font-size: 10pt;
          }
          
          .totals {
            margin-top: 15px;
            padding-top: 10px;
            border-top: 2px solid #000;
          }
          
          .total-row {
            display: flex;
            justify-content: space-between;
            padding: 5px 0;
            font-size: 11pt;
          }
          
          .total-row.grand-total {
            font-size: 14pt;
            font-weight: bold;
            padding-top: 10px;
            border-top: 1px solid #000;
          }
          
          .footer {
            margin-top: 20px;
            padding-top: 15px;
            border-top: 1px solid #ccc;
            text-align: center;
            font-size: 9pt;
            color: #666;
          }
          
          .barcode {
            text-align: center;
            margin: 10px 0;
            font-family: 'Courier New', monospace;
            font-size: 10pt;
          }
          
          @media print {
            body { padding: 5mm; }
            .receipt { max-width: 100%; }
          }
        </style>
      </head>
      <body>
        <div class="receipt">
          <!-- Header -->
          <div class="header">
            <div class="company-name">عبيدين للكهرومنزلية</div>
            <div class="company-info">Abidin Électroménager</div>
            <div class="company-info">العنوان: الجزائر</div>
            <div class="company-info">الهاتف: 0123 45 67 89</div>
          </div>

          <!-- Invoice Info -->
          <div class="invoice-info">
            <div>
              <span>رقم الفاتورة:</span>
              <span><strong>${order.id}</strong></span>
            </div>
            <div>
              <span>التاريخ:</span>
              <span>${new Date(order.date).toLocaleDateString("ar-DZ")}</span>
            </div>
            <div>
              <span>الوقت:</span>
              <span>${new Date(order.date).toLocaleTimeString("ar-DZ")}</span>
            </div>
            ${
              order.customerName
                ? `
            <div>
              <span>العميل:</span>
              <span>${order.customerName}</span>
            </div>
            `
                : ""
            }
          </div>

          <!-- Items -->
          <div class="items">
            <div class="items-header">
              <div>المنتج</div>
              <div>الكمية</div>
              <div>السعر</div>
              <div>المجموع</div>
            </div>
            ${order.items
              .map(
                (item) => `
              <div class="item">
                <div>${item.name}</div>
                <div>${item.quantity}</div>
                <div>${item.price.toFixed(2)}</div>
                <div>${(item.quantity * item.price).toFixed(2)}</div>
              </div>
            `
              )
              .join("")}
          </div>

          <!-- Totals -->
          <div class="totals">
            <div class="total-row">
              <span>المجموع الجزئي:</span>
              <span>${order.subtotal.toFixed(2)} دج</span>
            </div>
            ${
              order.discount > 0
                ? `
            <div class="total-row">
              <span>الخصم:</span>
              <span>-${order.discount.toFixed(2)} دج</span>
            </div>
            `
                : ""
            }
            ${
              order.tax > 0
                ? `
            <div class="total-row">
              <span>الضريبة:</span>
              <span>${order.tax.toFixed(2)} دج</span>
            </div>
            `
                : ""
            }
            <div class="total-row grand-total">
              <span>المجموع الكلي:</span>
              <span>${order.total.toFixed(2)} دج</span>
            </div>
          </div>

          <!-- Payment Info -->
          ${
            order.paymentMethod
              ? `
          <div class="invoice-info" style="margin-top: 15px;">
            <div>
              <span>طريقة الدفع:</span>
              <span>${order.paymentMethod}</span>
            </div>
            ${
              order.amountPaid
                ? `
            <div>
              <span>المبلغ المدفوع:</span>
              <span>${order.amountPaid.toFixed(2)} دج</span>
            </div>
            ${
              order.change > 0
                ? `
            <div>
              <span>الباقي:</span>
              <span>${order.change.toFixed(2)} دج</span>
            </div>
            `
                : ""
            }
            `
                : ""
            }
          </div>
          `
              : ""
          }

          <!-- Barcode -->
          <div class="barcode">
            *${order.id}*
          </div>

          <!-- Footer -->
          <div class="footer">
            <p>شكراً لتعاملكم معنا</p>
            <p>نتمنى لكم يوماً سعيداً</p>
            <p style="margin-top: 5px;">www.abidin-electromenager.com</p>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const handlePrint = async () => {
    if (!window.electronAPI?.print) {
      alert("الطباعة متاحة فقط في تطبيق سطح المكتب");
      return;
    }

    setPrinting(true);

    try {
      const receiptHTML = generateReceiptHTML(orderData);

      const result = await window.electronAPI.print.printHTML(receiptHTML, {
        printBackground: true,
        margins: { marginType: "default" },
      });

      if (result.success) {
        console.log("Receipt printed successfully");
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error("Print error:", error);
      alert("فشل طباعة الفاتورة");
    } finally {
      setPrinting(false);
    }
  };

  return (
    <button
      onClick={handlePrint}
      disabled={printing}
      className="btn btn-success"
    >
      {printing ? "⏳ جاري الطباعة..." : "🧾 طباعة الإيصال"}
    </button>
  );
}

// =============================================================================
// Example 3: Universal Print Hook (React)
// =============================================================================

/**
 * Custom hook for printing with Electron or browser fallback
 */
export function usePrint() {
  const [printing, setPrinting] = React.useState(false);

  const printURL = async (url, options = {}) => {
    setPrinting(true);

    try {
      if (window.electronAPI?.print) {
        // Electron: Use IPC print API
        const result = await window.electronAPI.print.printURL(url, options);

        if (!result.success) {
          throw new Error(result.error);
        }

        return true;
      } else {
        // Browser: Use traditional window.open
        const printWindow = window.open(url, "_blank");

        if (printWindow) {
          printWindow.addEventListener("load", () => {
            printWindow.print();
          });
          return true;
        } else {
          throw new Error("يرجى السماح بالنوافذ المنبثقة للطباعة");
        }
      }
    } catch (error) {
      console.error("Print error:", error);
      return false;
    } finally {
      setPrinting(false);
    }
  };

  const printHTML = async (html, options = {}) => {
    if (!window.electronAPI?.print) {
      throw new Error("HTML printing only available in Electron");
    }

    setPrinting(true);

    try {
      const result = await window.electronAPI.print.printHTML(html, options);

      if (!result.success) {
        throw new Error(result.error);
      }

      return true;
    } catch (error) {
      console.error("Print error:", error);
      return false;
    } finally {
      setPrinting(false);
    }
  };

  const isElectron = () => {
    return !!window.electronAPI?.print;
  };

  return {
    printURL,
    printHTML,
    printing,
    isElectron: isElectron(),
  };
}

// Usage of usePrint hook:
/*
function InvoiceComponent({ invoiceId }) {
  const { printURL, printing, isElectron } = usePrint();

  const handlePrint = async () => {
    const success = await printURL(`/invoice/${invoiceId}/print`);
    if (success) {
      alert('تم الطباعة بنجاح');
    } else {
      alert('فشل الطباعة');
    }
  };

  return (
    <div>
      <button onClick={handlePrint} disabled={printing}>
        {printing ? 'جاري الطباعة...' : 'طباعة'}
      </button>
      {!isElectron && (
        <p className="text-warning">
          للحصول على أفضل تجربة طباعة، استخدم تطبيق سطح المكتب
        </p>
      )}
    </div>
  );
}
*/

// =============================================================================
// Example 4: Utility Functions
// =============================================================================

/**
 * Check if print API is available
 */
export function isPrintAvailable() {
  return (
    typeof window !== "undefined" && window.electronAPI?.print !== undefined
  );
}

/**
 * Show appropriate message based on environment
 */
export function showPrintUnavailableMessage() {
  if (isPrintAvailable()) {
    return null;
  }

  return (
    <div className="alert alert-info">
      💡 <strong>نصيحة:</strong> للحصول على تجربة طباعة احترافية بدون نوافذ
      منبثقة، استخدم تطبيق سطح المكتب.
    </div>
  );
}

/**
 * Format order data for printing
 */
export function formatOrderForPrint(order) {
  return {
    id: order.id || order.invoice_number,
    date: order.created_at || new Date().toISOString(),
    customerName: order.customer?.name || order.customer_name,
    items: order.items.map((item) => ({
      name: item.product_name || item.name,
      quantity: item.quantity,
      price: parseFloat(item.unit_price || item.price),
    })),
    subtotal: parseFloat(order.subtotal),
    discount: parseFloat(order.discount || 0),
    tax: parseFloat(order.tax || 0),
    total: parseFloat(order.total),
    paymentMethod: order.payment_method,
    amountPaid: order.amount_paid ? parseFloat(order.amount_paid) : null,
    change: order.change ? parseFloat(order.change) : 0,
  };
}

// =============================================================================
// Example 5: Print Service (for use with API routes)
// =============================================================================

/**
 * Print service wrapper
 */
export const PrintService = {
  /**
   * Print invoice by ID
   */
  async printInvoice(invoiceId, options = {}) {
    if (!isPrintAvailable()) {
      throw new Error("Print API not available");
    }

    const printURL = `/api/invoice/${invoiceId}/print`;
    const result = await window.electronAPI.print.printURL(printURL, {
      printBackground: true,
      margins: { marginType: "none" },
      ...options,
    });

    if (!result.success) {
      throw new Error(result.error);
    }

    return true;
  },

  /**
   * Print daily sales report
   */
  async printDailyReport(date, options = {}) {
    if (!isPrintAvailable()) {
      throw new Error("Print API not available");
    }

    const printURL = `/api/reports/daily?date=${date}&print=true`;
    const result = await window.electronAPI.print.printURL(printURL, {
      printBackground: true,
      landscape: true, // Reports often look better in landscape
      ...options,
    });

    if (!result.success) {
      throw new Error(result.error);
    }

    return true;
  },

  /**
   * Print custom receipt
   */
  async printReceipt(orderData, options = {}) {
    if (!isPrintAvailable()) {
      throw new Error("Print API not available");
    }

    // Use the generateReceiptHTML function from Example 2
    // (You would need to export it or include it here)
    const html = generateReceiptHTML(orderData);

    const result = await window.electronAPI.print.printHTML(html, {
      printBackground: true,
      margins: { marginType: "default" },
      ...options,
    });

    if (!result.success) {
      throw new Error(result.error);
    }

    return true;
  },
};

// =============================================================================
// Example 6: TypeScript Types (for TypeScript projects)
// =============================================================================

/*
interface ElectronPrintAPI {
  printURL: (url: string, options?: PrintOptions) => Promise<PrintResult>;
  printHTML: (html: string, options?: PrintOptions) => Promise<PrintResult>;
}

interface PrintOptions {
  silent?: boolean;
  printBackground?: boolean;
  color?: boolean;
  margins?: {
    marginType: 'default' | 'none' | 'printableArea' | 'custom';
  };
  landscape?: boolean;
  scaleFactor?: number;
  pagesPerSheet?: number;
  collate?: boolean;
  copies?: number;
}

interface PrintResult {
  success: boolean;
  error?: string;
}

declare global {
  interface Window {
    electronAPI?: {
      app: {
        name: string;
        version: string;
        isElectron: boolean;
        buildType: string;
        isProduction: boolean;
        isPreview: boolean;
      };
      platform: {
        os: string;
        arch: string;
        versions: {
          electron: string;
          chrome: string;
          node: string;
        };
      };
      print: ElectronPrintAPI;
    };
  }
}
*/
