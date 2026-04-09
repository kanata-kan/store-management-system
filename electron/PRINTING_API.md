# 🖨️ Electron Printing API - Documentation

## Overview

Professional printing system for Electron desktop applications. Handles printing without browser popups, maintaining full security isolation.

---

## Architecture

```
┌──────────────────────────────────────────────────────┐
│ Web App (Renderer Process)                          │
│                                                      │
│ Button Click → window.electronAPI.print.printURL()  │
└─────────────────────┬────────────────────────────────┘
                      │ IPC Channel (secure)
┌─────────────────────▼────────────────────────────────┐
│ Preload Script                                       │
│ - contextBridge.exposeInMainWorld()                  │
│ - ipcRenderer.invoke('print:url', data)              │
└─────────────────────┬────────────────────────────────┘
                      │ IPC Handler
┌─────────────────────▼────────────────────────────────┐
│ Main Process                                         │
│                                                      │
│ 1. ipcMain.handle('print:url')                       │
│ 2. Create hidden BrowserWindow                       │
│ 3. Load print content (URL or HTML)                  │
│ 4. webContents.print() → User selects printer        │
│ 5. Close hidden window                               │
│ 6. Return result to renderer                         │
└──────────────────────────────────────────────────────┘
```

---

## API Reference

### Available Methods

#### `window.electronAPI.print.printURL(url, options)`

Print content from a URL.

**Parameters:**

- `url` (string, required): Full URL to print
- `options` (object, optional): Print options

**Returns:** `Promise<{success: boolean, error?: string}>`

**Example:**

```javascript
try {
  const result = await window.electronAPI.print.printURL(
    "https://your-app.com/invoice/123",
    {
      printBackground: true,
      margins: { marginType: "none" },
    }
  );

  if (result.success) {
    console.log("Print successful");
  } else {
    console.error("Print failed:", result.error);
  }
} catch (error) {
  console.error("Print error:", error);
}
```

---

#### `window.electronAPI.print.printHTML(html, options)`

Print HTML content directly.

**Parameters:**

- `html` (string, required): HTML content to print
- `options` (object, optional): Print options

**Returns:** `Promise<{success: boolean, error?: string}>`

**Example:**

```javascript
const invoiceHTML = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial; padding: 20px; }
    .invoice-header { font-size: 24px; font-weight: bold; }
    .total { font-size: 18px; margin-top: 20px; }
  </style>
</head>
<body>
  <div class="invoice-header">فاتورة رقم: 12345</div>
  <p>العميل: محمد أحمد</p>
  <p>التاريخ: 2026-01-19</p>
  <div class="total">المجموع: 1500 دج</div>
</body>
</html>
`;

try {
  const result = await window.electronAPI.print.printHTML(invoiceHTML);

  if (result.success) {
    alert("تم الطباعة بنجاح");
  } else {
    alert("فشل الطباعة: " + result.error);
  }
} catch (error) {
  console.error("Print error:", error);
}
```

---

## Print Options

Available options for both `printURL` and `printHTML`:

```javascript
{
  silent: false,              // false = show printer dialog (default)
  printBackground: true,      // Print background colors/images
  color: true,                // Print in color (true) or grayscale (false)
  margins: {
    marginType: 'default'     // 'default', 'none', 'printableArea', 'custom'
  },
  landscape: false,           // Portrait (false) or landscape (true)
  scaleFactor: 100,           // Scale percentage (1-100)
  pagesPerSheet: 1,           // Pages per sheet
  collate: true,              // Collate pages
  copies: 1,                  // Number of copies
  pageRanges: [],             // e.g., [{from: 0, to: 1}]
  duplexMode: 'simplex',      // 'simplex', 'shortEdge', 'longEdge'
  dpi: {
    horizontal: 72,
    vertical: 72
  },
  header: '',                 // Page header
  footer: ''                  // Page footer
}
```

---

## Usage Examples

### Example 1: Print Invoice Button (React/Next.js)

```jsx
// components/InvoicePrintButton.jsx
import { useState } from "react";

export default function InvoicePrintButton({ invoiceId }) {
  const [printing, setPrinting] = useState(false);

  const handlePrint = async () => {
    // Check if running in Electron
    if (!window.electronAPI?.print) {
      alert("الطباعة متاحة فقط في تطبيق سطح المكتب");
      return;
    }

    setPrinting(true);

    try {
      const result = await window.electronAPI.print.printURL(
        `/api/invoice/${invoiceId}/print`,
        {
          printBackground: true,
          margins: { marginType: "none" },
        }
      );

      if (result.success) {
        alert("تم الطباعة بنجاح");
      } else {
        alert("فشل الطباعة: " + result.error);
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
      {printing ? "جاري الطباعة..." : "🖨️ طباعة الفاتورة"}
    </button>
  );
}
```

---

### Example 2: Print Current Page

```javascript
// Print the current page as-is
const printCurrentPage = async () => {
  if (!window.electronAPI?.print) {
    console.error("Print API not available");
    return;
  }

  const currentURL = window.location.href;

  try {
    await window.electronAPI.print.printURL(currentURL);
  } catch (error) {
    console.error("Failed to print:", error);
  }
};
```

---

### Example 3: Generate and Print Receipt

```javascript
// Generate receipt HTML dynamically
const printReceipt = async (orderData) => {
  const receiptHTML = `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { 
          font-family: 'Arial', sans-serif;
          padding: 20mm;
          font-size: 12pt;
        }
        .header {
          text-align: center;
          border-bottom: 2px solid #000;
          padding-bottom: 10px;
          margin-bottom: 20px;
        }
        .company-name { 
          font-size: 20pt; 
          font-weight: bold;
          margin-bottom: 5px;
        }
        .items {
          margin: 20px 0;
        }
        .item {
          display: flex;
          justify-content: space-between;
          padding: 8px 0;
          border-bottom: 1px solid #ddd;
        }
        .total {
          margin-top: 20px;
          padding-top: 10px;
          border-top: 2px solid #000;
          font-size: 16pt;
          font-weight: bold;
          text-align: left;
        }
        .footer {
          margin-top: 30px;
          text-align: center;
          font-size: 10pt;
          color: #666;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-name">عبيدين للكهرومنزلية</div>
        <div>رقم الفاتورة: ${orderData.id}</div>
        <div>التاريخ: ${new Date().toLocaleDateString("ar-DZ")}</div>
      </div>

      <div class="items">
        ${orderData.items
          .map(
            (item) => `
          <div class="item">
            <span>${item.name} × ${item.quantity}</span>
            <span>${item.price.toFixed(2)} دج</span>
          </div>
        `
          )
          .join("")}
      </div>

      <div class="total">
        <div>المجموع الكلي: ${orderData.total.toFixed(2)} دج</div>
      </div>

      <div class="footer">
        <p>شكراً لتعاملكم معنا</p>
        <p>www.abidin-electromenager.com</p>
      </div>
    </body>
    </html>
  `;

  try {
    const result = await window.electronAPI.print.printHTML(receiptHTML, {
      printBackground: true,
      margins: { marginType: "default" },
    });

    return result.success;
  } catch (error) {
    console.error("Print error:", error);
    return false;
  }
};

// Usage
const orderData = {
  id: "2026-001",
  items: [
    { name: "ثلاجة سامسونج", quantity: 1, price: 45000 },
    { name: "غسالة LG", quantity: 1, price: 35000 },
  ],
  total: 80000,
};

await printReceipt(orderData);
```

---

### Example 4: Fallback for Web Browser

```javascript
// Universal print function (works in Electron and browsers)
const universalPrint = async (url) => {
  // Check if running in Electron
  if (window.electronAPI?.print) {
    // Electron: Use IPC print API
    try {
      const result = await window.electronAPI.print.printURL(url);
      if (!result.success) {
        throw new Error(result.error);
      }
    } catch (error) {
      console.error("Electron print failed:", error);
      alert("فشل الطباعة");
    }
  } else {
    // Browser: Use traditional window.open
    const printWindow = window.open(url, "_blank");
    if (printWindow) {
      printWindow.addEventListener("load", () => {
        printWindow.print();
      });
    } else {
      alert("يرجى السماح بالنوافذ المنبثقة للطباعة");
    }
  }
};
```

---

## Security Notes

✅ **Maintained Security:**

- `nodeIntegration: false` ✅
- `contextIsolation: true` ✅
- `sandbox: true` ✅
- IPC uses `invoke` pattern (async, one-way) ✅
- No direct Node.js access to renderer ✅

✅ **Print Window Security:**

- Same security settings as main window
- Hidden from user (no UI exposure)
- Automatically destroyed after print
- Cannot be manipulated by renderer

---

## Troubleshooting

### Issue: Print dialog doesn't appear

**Cause:** `silent: true` in options  
**Solution:** Set `silent: false` or remove it (default is false)

```javascript
await window.electronAPI.print.printURL(url, { silent: false });
```

---

### Issue: Content not fully loaded before printing

**Cause:** Print happens before images/fonts load  
**Solution:** The system waits 1 second for URLs, 500ms for HTML. For complex content, you can add a query parameter to signal ready state:

```javascript
// In your print page, signal when ready
window.printReady = true;

// Then check before printing (implement in main.js if needed)
```

---

### Issue: Styles not appearing in print

**Cause:** External stylesheets not loaded  
**Solution:** Use inline styles or ensure styles are embedded in HTML

```html
<style>
  /* Inline styles work best */
  @media print {
    /* Print-specific styles */
  }
</style>
```

---

### Issue: electronAPI.print is undefined

**Cause:** Running in web browser, not Electron  
**Solution:** Always check before using:

```javascript
if (window.electronAPI?.print) {
  // Electron environment
  await window.electronAPI.print.printURL(url);
} else {
  // Browser environment - use fallback
  window.open(url, "_blank");
}
```

---

## Best Practices

1. **Always validate Electron environment:**

   ```javascript
   if (!window.electronAPI?.print) {
     // Handle browser environment
   }
   ```

2. **Handle errors gracefully:**

   ```javascript
   try {
     const result = await window.electronAPI.print.printURL(url);
     if (!result.success) {
       // Handle failure
     }
   } catch (error) {
     // Handle exception
   }
   ```

3. **Provide user feedback:**

   ```javascript
   setLoading(true);
   try {
     await printFunction();
     showSuccess("تم الطباعة بنجاح");
   } catch {
     showError("فشل الطباعة");
   } finally {
     setLoading(false);
   }
   ```

4. **Use print-specific URLs:**

   ```javascript
   // Good: Dedicated print route with clean layout
   await window.electronAPI.print.printURL("/invoice/123/print");

   // Avoid: Printing current page with navigation/sidebars
   await window.electronAPI.print.printURL(window.location.href);
   ```

5. **Test with real printers:**
   - Test with different printer models
   - Test margins and page sizes
   - Test both portrait and landscape
   - Test with different paper sizes (A4, Letter, etc.)

---

## Migration from Browser Print

### Before (Browser with popups):

```javascript
// ❌ Old way - fails in Electron
const printWindow = window.open("/invoice/123", "_blank");
printWindow.print();
```

### After (Electron-compatible):

```javascript
// ✅ New way - works in Electron
if (window.electronAPI?.print) {
  await window.electronAPI.print.printURL("/invoice/123");
} else {
  // Fallback for browsers
  window.open("/invoice/123", "_blank")?.print();
}
```

---

## Technical Details

### IPC Channels

- `print:url` - Handle URL-based printing
- `print:html` - Handle HTML-based printing

### Print Flow

1. Renderer calls `window.electronAPI.print.printURL()`
2. Preload bridges to `ipcRenderer.invoke('print:url')`
3. Main process receives request via `ipcMain.handle()`
4. Creates hidden `BrowserWindow` with secure settings
5. Loads content (URL or HTML data URI)
6. Waits for `did-finish-load` event
7. Calls `webContents.print()` with user dialog
8. User selects printer and confirms
9. Cleans up hidden window
10. Returns result to renderer

### Memory Management

- Hidden print window is created only when needed
- Automatically destroyed after print completion
- Previous print window cleaned up before creating new one
- No memory leaks

---

## Version History

**v1.0.0** - January 2026

- Initial implementation
- URL and HTML printing support
- Secure IPC communication
- User-selectable printer dialog
- Production-ready

---

## Support

For issues or questions:

- Check `main.js` IPC handlers (lines 154-201)
- Check `preload.js` API exposure (lines 66-86)
- Review security settings in both files
- Ensure Electron version 30.0.0+

---

**Status:** ✅ Production-Ready  
**Security:** ✅ Fully Isolated  
**Compatibility:** Windows 10/11  
**Testing:** Required with real printers
