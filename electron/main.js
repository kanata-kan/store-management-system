/**
 * Electron Main Process - Abidin Électroménager
 * Multi-Build Production-Ready Secure Web App Wrapper
 *
 * @description Secure shell that wraps the web application.
 *              No business logic, no local database, no API duplication.
 * @version 2.0.0
 * @security Follows Electron security best practices
 */

const { app, BrowserWindow, ipcMain, shell } = require("electron");
const path = require("path");
const fs = require("fs");

// =============================================================================
// CONFIGURATION
// =============================================================================

/**
 * Load build-specific configuration
 * Config is determined by BUILD_TYPE environment variable
 */
const buildConfig = require("./config");

const APP_CONFIG = {
  name: buildConfig.name,
  url: buildConfig.url,
  buildType: buildConfig.buildType,
  isDevelopment: buildConfig.isDevelopment,
  window: {
    width: 1280,
    height: 800,
    minWidth: 1024,
    minHeight: 700,
  },
  icon: path.join(__dirname, "assets", buildConfig.icon),
};

// Log build information at startup
console.log("\n========================================");
console.log(`🚀 Starting Electron Application`);
console.log(`📦 Build Type: ${APP_CONFIG.buildType}`);
console.log(`📝 App Name: ${APP_CONFIG.name}`);
console.log(`🌐 Target URL: ${APP_CONFIG.url}`);
console.log(
  `🔧 Environment: ${APP_CONFIG.isDevelopment ? "Development" : "Production"}`
);
console.log("========================================\n");

// =============================================================================
// GLOBALS
// =============================================================================

let mainWindow = null;
let printWindow = null; // Hidden window for printing

// =============================================================================
// PRINTING SYSTEM
// =============================================================================

/**
 * Create hidden print window
 * This window loads content and handles printing without showing UI
 *
 * @security Same security settings as main window
 * @param {string} contentType - 'url' or 'html'
 * @param {string} content - URL or HTML content
 * @returns {Promise<BrowserWindow>}
 */
async function createPrintWindow(contentType, content) {
  // Clean up existing print window if any
  if (printWindow && !printWindow.isDestroyed()) {
    printWindow.close();
    printWindow = null;
  }

  return new Promise((resolve, reject) => {
    printWindow = new BrowserWindow({
      show: true, // Show but position offscreen for better rendering
      x: -32000, // Position far offscreen (invisible to user)
      y: 0,
      width: 1200, // A4-friendly size
      height: 900,
      focusable: false, // Don't steal focus
      webPreferences: {
        // Same security as main window
        nodeIntegration: false,
        contextIsolation: true,
        sandbox: true,
        webSecurity: true,
        allowRunningInsecureContent: false,
        // Share session with main window for authentication
        partition: "persist:main",
      },
    });

    // Handle load completion with advanced readiness checks
    printWindow.webContents.once("did-finish-load", async () => {
      try {
        // CRITICAL: Wait for document.readyState === 'complete' AND fonts ready
        await printWindow.webContents.executeJavaScript(`
          new Promise((resolve) => {
            function whenReady() {
              if (document.readyState === 'complete') {
                if (document.fonts && document.fonts.ready) {
                  document.fonts.ready.then(() => resolve(true)).catch(() => resolve(true));
                } else {
                  resolve(true);
                }
              } else {
                window.addEventListener('load', () => {
                  if (document.fonts && document.fonts.ready) {
                    document.fonts.ready.then(() => resolve(true)).catch(() => resolve(true));
                  } else {
                    resolve(true);
                  }
                });
              }
            }
            whenReady();
          });
        `);

        // Additional small delay for final paints
        await new Promise((r) => setTimeout(r, 300));
      } catch (err) {
        console.warn("[Print] Fonts/readiness wait failed, continuing:", err);
      }
      resolve(printWindow);
    });

    // Handle load errors
    printWindow.webContents.once(
      "did-fail-load",
      (event, errorCode, errorDescription) => {
        reject(new Error(`Failed to load print content: ${errorDescription}`));
      }
    );

    // Load content based on type
    if (contentType === "url") {
      printWindow.loadURL(content);
    } else if (contentType === "html") {
      // Use base64 encoding for reliable HTML loading
      const base64Html = Buffer.from(content, "utf-8").toString("base64");
      printWindow.loadURL(`data:text/html;base64,${base64Html}`);
    } else {
      reject(new Error("Invalid content type"));
    }
  });
}

/**
 * Print content with user-selected printer
 * @param {BrowserWindow} window - Window containing content to print
 * @param {Object} options - Print options
 * @returns {Promise<void>}
 */
async function printContent(window, options = {}) {
  return new Promise((resolve, reject) => {
    const printOptions = {
      silent: false, // Show printer dialog - user selects printer
      printBackground: true,
      margins: {
        marginType: "printableArea",
      },
      ...options,
    };

    window.webContents.print(printOptions, (success, failureReason) => {
      // Clean up print window after print attempt
      if (printWindow && !printWindow.isDestroyed()) {
        printWindow.close();
        printWindow = null;
      }

      if (success) {
        resolve();
      } else {
        reject(new Error(failureReason || "Print cancelled or failed"));
      }
    });
  });
}

// =============================================================================
// IPC HANDLERS
// =============================================================================

/**
 * Handle print by URL request from renderer
 * With DOM validation and PDF fallback
 */
ipcMain.handle("print:url", async (event, { url, options }) => {
  let win = null;
  try {
    // Validate URL
    if (!url || typeof url !== "string") {
      throw new Error("Invalid URL provided");
    }

    // Create window and load URL
    win = await createPrintWindow("url", url);

    // Additional small delay for final rendering
    await new Promise((resolve) => setTimeout(resolve, 300));

    // Sanity check: verify page has body content
    const hasContent = await win.webContents.executeJavaScript(
      "!!(document && document.body && document.body.innerText && document.body.innerText.trim().length > 0)"
    );

    if (!hasContent) {
      throw new Error("Print target appears empty (body has no text)");
    }

    // Print with user dialog
    await printContent(win, options);

    return { success: true };
  } catch (error) {
    console.error("[Print URL] Primary print failed:", error);

    // Fallback: Generate PDF programmatically and open it
    try {
      if (win && !win.isDestroyed()) {
        const pdfData = await win.webContents.printToPDF({
          printBackground: true,
          pageSize: "A4",
          marginsType: 1,
        });

        const tmpPath = path.join(
          app.getPath("temp"),
          `print-${Date.now()}.pdf`
        );
        fs.writeFileSync(tmpPath, pdfData);
        await shell.openPath(tmpPath);

        // Close print window
        win.close();

        return { success: true, fallback: "pdf" };
      }
    } catch (fallbackError) {
      console.error("[Print URL] Fallback PDF failed:", fallbackError);
    }

    // Clean up window
    if (win && !win.isDestroyed()) {
      win.close();
    }

    return { success: false, error: error.message };
  }
});

/**
 * Handle print by HTML request from renderer
 * ALWAYS uses printToPDF (reliable) instead of print dialog (unreliable)
 *
 * @description Prints complete HTML document with embedded CSS.
 *              Generates PDF and opens it automatically - more reliable than print dialog.
 */
ipcMain.handle("print:html", async (event, { html, options }) => {
  let win = null;
  try {
    // Validate HTML
    if (!html || typeof html !== "string") {
      throw new Error("Invalid HTML provided");
    }

    console.log("[Print HTML] Creating print window...");

    // Create window and load HTML
    win = await createPrintWindow("html", html);

    console.log("[Print HTML] Window created, waiting for render...");

    // Additional small delay for final rendering
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Verify content loaded
    const hasContent = await win.webContents.executeJavaScript(
      "!!(document && document.body && document.body.innerText && document.body.innerText.trim().length > 0)"
    );

    console.log("[Print HTML] Has content:", hasContent);

    if (!hasContent) {
      throw new Error("Print target appears empty (body has no text)");
    }

    // DIRECT TO PDF: More reliable than print dialog preview
    console.log("[Print HTML] Generating PDF...");
    const pdfData = await win.webContents.printToPDF({
      printBackground: true,
      pageSize: "A4",
      marginsType: 1,
      landscape: false,
    });

    const tmpPath = path.join(app.getPath("temp"), `invoice-${Date.now()}.pdf`);
    fs.writeFileSync(tmpPath, pdfData);

    console.log("[Print HTML] PDF generated:", tmpPath);

    // Open PDF in default viewer
    await shell.openPath(tmpPath);

    // Close print window
    if (win && !win.isDestroyed()) {
      win.close();
    }

    return { success: true, method: "pdf", path: tmpPath };
  } catch (error) {
    console.error("[Print HTML] Error:", error);

    // Clean up window
    if (win && !win.isDestroyed()) {
      win.close();
    }

    return { success: false, error: error.message };
  }
});

// =============================================================================
// WINDOW CREATION
// =============================================================================

/**
 * Creates the main application window with secure defaults
 */
function createWindow() {
  mainWindow = new BrowserWindow({
    title: APP_CONFIG.name,
    width: APP_CONFIG.window.width,
    height: APP_CONFIG.window.height,
    minWidth: APP_CONFIG.window.minWidth,
    minHeight: APP_CONFIG.window.minHeight,
    icon: APP_CONFIG.icon,
    autoHideMenuBar: true,
    show: false,
    backgroundColor: "#ffffff",
    webPreferences: {
      // SECURITY: Critical settings
      nodeIntegration: false,
      contextIsolation: true,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,

      // Preload script for secure IPC
      preload: path.join(__dirname, "preload.js"),

      // Share session for print window authentication
      partition: "persist:main",

      // Additional security
      enableRemoteModule: false,
      disableBlinkFeatures: "Auxclick",
    },
  });

  // Load the web application
  mainWindow.loadURL(APP_CONFIG.url);

  // Show window when ready (prevents flash)
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
    mainWindow.focus();
  });

  // =============================================================================
  // NAVIGATION & SECURITY HANDLERS
  // =============================================================================

  /**
   * Prevent navigation outside the application domain
   * External URLs open in system browser
   */
  mainWindow.webContents.on("will-navigate", (event, navigationUrl) => {
    const parsedUrl = new URL(navigationUrl);
    const appUrl = new URL(APP_CONFIG.url);

    if (parsedUrl.origin !== appUrl.origin) {
      event.preventDefault();
      shell.openExternal(navigationUrl);
    }
  });

  /**
   * Handle new window requests (target="_blank", window.open, etc.)
   * All external links open in system browser
   */
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    const parsedUrl = new URL(url);
    const appUrl = new URL(APP_CONFIG.url);

    // If it's same origin, allow (will be handled by will-navigate)
    // Otherwise open in external browser and deny in Electron
    if (parsedUrl.origin !== appUrl.origin) {
      shell.openExternal(url);
    }

    return { action: "deny" };
  });

  /**
   * Handle load failures (network issues, server down, etc.)
   */
  mainWindow.webContents.on(
    "did-fail-load",
    (event, errorCode, _errorDescription) => {
      // Ignore aborted loads (user navigation)
      if (errorCode === -3) return;

      const errorPage = `
      <!DOCTYPE html>
      <html lang="ar" dir="rtl">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>خطأ في الاتصال</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            display: flex;
            justify-content: center;
            align-items: center;
            height: 100vh;
            color: #333;
          }
          .container {
            background: white;
            padding: 3rem;
            border-radius: 1rem;
            box-shadow: 0 20px 60px rgba(0,0,0,0.3);
            text-align: center;
            max-width: 500px;
          }
          h1 {
            color: #667eea;
            margin-bottom: 1rem;
            font-size: 2rem;
          }
          p {
            color: #666;
            line-height: 1.6;
            margin-bottom: 1.5rem;
          }
          .icon {
            font-size: 4rem;
            margin-bottom: 1rem;
          }
          button {
            background: #667eea;
            color: white;
            border: none;
            padding: 0.8rem 2rem;
            border-radius: 0.5rem;
            font-size: 1rem;
            cursor: pointer;
            transition: background 0.3s;
          }
          button:hover {
            background: #764ba2;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">⚠️</div>
          <h1>تعذر الاتصال بالتطبيق</h1>
          <p>يرجى التحقق من اتصال الإنترنت وإعادة المحاولة</p>
          <p style="font-size: 0.9rem; color: #999;">رمز الخطأ: ${errorCode}</p>
          <button onclick="location.reload()">إعادة المحاولة</button>
        </div>
      </body>
      </html>
    `;

      mainWindow.loadURL(
        `data:text/html;charset=utf-8,${encodeURIComponent(errorPage)}`
      );
    }
  );

  /**
   * Clean up when window is closed
   */
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

// =============================================================================
// APP LIFECYCLE
// =============================================================================

// Set application name
app.setName(APP_CONFIG.name);

// Disable hardware acceleration if needed (uncomment for compatibility)
// app.disableHardwareAcceleration();

/**
 * App ready event - create window
 */
app.whenReady().then(() => {
  createWindow();

  // Additional security: limit permissions
  app.on("web-contents-created", (event, contents) => {
    // Prevent navigation to non-app URLs at creation
    contents.on("will-navigate", (event, navigationUrl) => {
      const parsedUrl = new URL(navigationUrl);
      const appUrl = new URL(APP_CONFIG.url);

      if (parsedUrl.origin !== appUrl.origin) {
        event.preventDefault();
      }
    });
  });
});

/**
 * All windows closed - quit app (except on macOS)
 */
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

/**
 * macOS specific: recreate window when dock icon clicked
 */
app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
