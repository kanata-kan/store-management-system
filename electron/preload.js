/**
 * Electron Preload Script - Abidin Électroménager
 * Secure Bridge between Main and Renderer Processes
 *
 * @description Minimal API exposure following security best practices.
 *              This script runs in an isolated context with contextIsolation enabled.
 * @version 2.0.0
 * @security
 *   - contextIsolation: true
 *   - nodeIntegration: false
 *   - sandbox: true
 */

const { contextBridge, ipcRenderer } = require("electron");

// =============================================================================
// BUILD CONFIGURATION
// =============================================================================

/**
 * Build configuration - hardcoded values for sandbox compatibility
 * In sandbox mode, require() is restricted, so we use environment variables
 * passed through contextBridge or hardcode safe values.
 *
 * The actual config details are not critical for the renderer -
 * it only needs to know it's running in Electron.
 */
const buildConfig = {
  name: "Abidin Électroménager",
  buildType: process.env.BUILD_TYPE || "PRODUCTION",
};

// =============================================================================
// EXPOSED API
// =============================================================================

/**
 * Expose minimal, safe information to the renderer process
 * Only system metadata, no functionality that could be exploited
 */
contextBridge.exposeInMainWorld("electronAPI", {
  /**
   * Application metadata (read-only)
   */
  app: {
    name: buildConfig.name,
    version: "1.0.0",
    isElectron: true, // Critical flag for PrintService
    buildType: buildConfig.buildType,
    isProduction: buildConfig.buildType === "PRODUCTION",
    isPreview: buildConfig.buildType === "PREVIEW",
  },

  /**
   * Platform information (read-only)
   */
  platform: {
    os: process.platform,
    arch: process.arch,
    versions: {
      electron: process.versions.electron,
      chrome: process.versions.chrome,
      node: process.versions.node,
    },
  },

  /**
   * Printing API (secure IPC)
   * Allows web app to request printing without popups
   *
   * @security Uses invoke pattern (async, one-way communication)
   * @security No direct Node.js access exposed
   */
  print: {
    /**
     * Print content by URL
     * @param {string} url - URL to print
     * @param {Object} options - Print options
     * @returns {Promise<{success: boolean, error?: string}>}
     */
    printURL: (url, options = {}) => {
      return ipcRenderer.invoke("print:url", { url, options });
    },

    /**
     * Print HTML content directly
     * @param {string} html - HTML content to print
     * @param {Object} options - Print options
     * @returns {Promise<{success: boolean, error?: string}>}
     */
    printHTML: (html, options = {}) => {
      return ipcRenderer.invoke("print:html", { html, options });
    },
  },
});

// =============================================================================
// SECURITY NOTES
// =============================================================================

/**
 * IMPORTANT: This preload script is intentionally minimal.
 *
 * DO NOT add:
 * - File system access
 * - Shell execution
 * - Native module access
 * - Any IPC channels that could be exploited
 *
 * The web app should remain fully functional via URL only.
 * Any additional features should be implemented in the web app itself,
 * not in Electron.
 */
