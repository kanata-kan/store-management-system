/**
 * 🖥️ ELECTRON NAVIGATION BRIDGE
 * ==============================
 *
 * Bridges the centralized navigation system with Electron's IPC.
 *
 * This file should be imported in the Electron preload script to expose
 * navigation controls to the renderer process.
 *
 * @module lib/navigation/electron/ElectronNavigationBridge
 * @version 1.0.0
 */

/**
 * Setup navigation IPC handlers in Electron main process.
 * Call this in electron/main.js
 *
 * @param {BrowserWindow} mainWindow - The main Electron window
 * @param {ipcMain} ipcMain - Electron's ipcMain
 */
export function setupElectronNavigationHandlers(mainWindow, ipcMain) {
  // Go back in history
  ipcMain.handle("nav:goBack", () => {
    if (mainWindow?.webContents.canGoBack()) {
      mainWindow.webContents.goBack();
      return true;
    }
    return false;
  });

  // Go forward in history
  ipcMain.handle("nav:goForward", () => {
    if (mainWindow?.webContents.canGoForward()) {
      mainWindow.webContents.goForward();
      return true;
    }
    return false;
  });

  // Check if can go back
  ipcMain.handle("nav:canGoBack", () => {
    return mainWindow?.webContents.canGoBack() || false;
  });

  // Check if can go forward
  ipcMain.handle("nav:canGoForward", () => {
    return mainWindow?.webContents.canGoForward() || false;
  });

  // Get current URL
  ipcMain.handle("nav:getCurrentUrl", () => {
    return mainWindow?.webContents.getURL() || "";
  });

  // Reload (controlled)
  ipcMain.handle("nav:reload", () => {
    mainWindow?.webContents.reload();
    return true;
  });

  // Receive navigation notifications from renderer
  ipcMain.on("nav:notifyNavigation", (_event, data) => {
    // Can be used for logging, analytics, or custom behavior
    if (process.env.NODE_ENV === "development") {
      console.warn(
        "[Electron] Navigation:",
        data.path,
        data.success ? "✓" : "✗"
      );
    }
  });

  // Prevent external navigation
  mainWindow.webContents.on("will-navigate", (event, navigationUrl) => {
    const currentUrl = mainWindow.webContents.getURL();

    try {
      const currentOrigin = new URL(currentUrl).origin;
      const targetOrigin = new URL(navigationUrl).origin;

      if (currentOrigin !== targetOrigin) {
        event.preventDefault();
        // Open external links in system browser
        require("electron").shell.openExternal(navigationUrl);
      }
    } catch (error) {
      console.error("[Electron] Navigation URL parse error:", error);
    }
  });

  // Log navigation events in development
  if (process.env.NODE_ENV === "development") {
    mainWindow.webContents.on("did-navigate", (_event, url) => {
      console.warn("[Electron] Navigated to:", url);
    });

    mainWindow.webContents.on("did-navigate-in-page", (_event, url) => {
      console.warn("[Electron] In-page navigation:", url);
    });
  }
}

/**
 * Preload script exports for Electron.
 * Add these to contextBridge.exposeInMainWorld in preload.js
 *
 * @param {ipcRenderer} ipcRenderer - Electron's ipcRenderer
 * @returns {Object} Navigation API for renderer
 */
export function createElectronNavigationAPI(ipcRenderer) {
  return {
    navigation: {
      goBack: () => ipcRenderer.invoke("nav:goBack"),
      goForward: () => ipcRenderer.invoke("nav:goForward"),
      canGoBack: () => ipcRenderer.invoke("nav:canGoBack"),
      canGoForward: () => ipcRenderer.invoke("nav:canGoForward"),
      getCurrentUrl: () => ipcRenderer.invoke("nav:getCurrentUrl"),
      reload: () => ipcRenderer.invoke("nav:reload"),
      notifyNavigation: (data) =>
        ipcRenderer.send("nav:notifyNavigation", data),
    },
  };
}

/**
 * Example usage in electron/main.js:
 *
 * ```javascript
 * const { setupElectronNavigationHandlers } = require('./lib/navigation/electron/ElectronNavigationBridge');
 *
 * function createWindow() {
 *   const mainWindow = new BrowserWindow({...});
 *
 *   // Setup navigation handlers
 *   setupElectronNavigationHandlers(mainWindow, ipcMain);
 *
 *   // ... rest of setup
 * }
 * ```
 *
 * Example usage in electron/preload.js:
 *
 * ```javascript
 * const { contextBridge, ipcRenderer } = require('electron');
 * const { createElectronNavigationAPI } = require('./lib/navigation/electron/ElectronNavigationBridge');
 *
 * contextBridge.exposeInMainWorld('electronAPI', {
 *   ...createElectronNavigationAPI(ipcRenderer),
 *   // ... other APIs
 * });
 * ```
 */
