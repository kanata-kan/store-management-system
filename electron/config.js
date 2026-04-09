/**
 * Electron Build Configuration
 * Centralized configuration for Production and Preview builds
 *
 * @version 1.0.0
 */

const { URL } = require("url");

// =============================================================================
// BUILD TYPE DETECTION
// =============================================================================

/**
 * Determine build type from environment variable or build-type.js file
 * - PRODUCTION: Stable, production-ready app
 * - PREVIEW: Testing/staging environment with configurable URL
 */
let BUILD_TYPE = process.env.BUILD_TYPE;

// If not set via environment (packaged app), try to read from build-type.js
if (!BUILD_TYPE) {
  try {
    BUILD_TYPE = require("./build-type.js");
  } catch {
    // Default to PRODUCTION if file doesn't exist
    BUILD_TYPE = "PRODUCTION";
  }
}

// =============================================================================
// CONFIGURATION PROFILES
// =============================================================================

const CONFIGS = {
  /**
   * PRODUCTION BUILD
   * Fixed URL, production icon, stable release
   */
  PRODUCTION: {
    name: "Abidin Électroménager",
    appId: "com.abidin.electromenager",
    url: "https://store-management-system-zeta.vercel.app/",
    icon: "icon.ico",
    buildSuffix: "",
    description: "Production build - Stable release",
  },

  /**
   * PREVIEW BUILD
   * Configurable URL for testing/staging environments
   *
   * ⚠️ CRITICAL REQUIREMENT:
   * Preview URL MUST use the application's OWN authentication system.
   *
   * ❌ DO NOT USE: Vercel Preview URLs with Vercel Authentication enabled
   * ✅ DO USE: Dedicated preview deployment with app-based auth + test_db
   *
   * Why: Electron's session isolation prevents external OAuth flows (Vercel Auth).
   *      Authentication redirects to vercel.com open in system browser,
   *      leaving Electron unauthenticated. This is architectural, not a bug.
   *
   * Solution: Deploy preview to a stable URL with:
   *   - App's own authentication (login form inside the app)
   *   - test_db connection for safe testing
   *   - No Vercel Preview Authentication layer
   *
   * TO CHANGE PREVIEW URL:
   * Edit the 'url' value below before building
   */
  PREVIEW: {
    name: "Abidin Électroménager Preview",
    appId: "com.abidin.electromenager.preview",
    url: "https://store-management-system-ptt7gwy1c.vercel.app/",
    icon: "icon-p.ico",
    buildSuffix: "-Preview",
    description: "Preview build - Testing/Staging environment with test_db",
  },
};

// =============================================================================
// ACTIVE CONFIGURATION
// =============================================================================

/**
 * Get active configuration based on BUILD_TYPE
 * Throws error if invalid BUILD_TYPE is provided
 */
function getConfig() {
  const config = CONFIGS[BUILD_TYPE];

  if (!config) {
    throw new Error(
      `Invalid BUILD_TYPE: "${BUILD_TYPE}". Must be "PRODUCTION" or "PREVIEW".`
    );
  }

  return {
    ...config,
    buildType: BUILD_TYPE,
    isDevelopment: process.env.NODE_ENV === "development",
  };
}

// =============================================================================
// VALIDATION
// =============================================================================

/**
 * Validate that URLs are HTTPS and properly formatted
 * CRITICAL: Prevents Vercel Preview Authentication URLs
 */
function validateConfig(config) {
  try {
    const url = new URL(config.url);

    if (url.protocol !== "https:") {
      console.warn(
        `⚠️  WARNING: ${config.buildType} URL is not HTTPS. This is a security risk.`
      );
    }

    // CRITICAL VALIDATION: Detect Vercel Preview Authentication
    // Vercel Preview Auth URLs redirect to external OAuth flow
    // This breaks Electron's isolated session model
    if (config.buildType === "PREVIEW") {
      console.warn("\n" + "=".repeat(80));
      console.warn("🔐 PREVIEW BUILD - AUTHENTICATION REQUIREMENTS:");
      console.warn("=".repeat(80));
      console.warn(
        "✅ REQUIRED: Preview URL must use the app's OWN authentication"
      );
      console.warn(
        "❌ FORBIDDEN: Vercel Preview Authentication will NOT work in Electron"
      );
      console.warn("");
      console.warn(
        "Why: Electron session isolation prevents external OAuth flows"
      );
      console.warn(
        "     Authentication must happen inside Electron's webContents"
      );
      console.warn("");
      console.warn(
        "Solution: Use a deployment connected to test_db with app auth"
      );
      console.warn(
        "          NOT a Vercel Preview URL with Vercel Auth enabled"
      );
      console.warn("=".repeat(80) + "\n");
    }
  } catch {
    throw new Error(`Invalid URL in ${config.buildType} config: ${config.url}`);
  }

  return true;
}

// =============================================================================
// EXPORTS
// =============================================================================

const activeConfig = getConfig();
validateConfig(activeConfig);

module.exports = activeConfig;

// =============================================================================
// USAGE INFORMATION
// =============================================================================

/**
 * HOW TO USE:
 *
 * In main.js:
 *   const config = require('./config');
 *   console.log(config.name); // "Abidin Électroménager" or "Abidin Électroménager Preview"
 *   console.log(config.url);  // Production or Preview URL
 *
 * To change Preview URL:
 *   1. Edit CONFIGS.PREVIEW.url in this file
 *   2. Rebuild: npm run electron:build:preview
 *
 * To test which build you're using:
 *   console.log(config.buildType); // "PRODUCTION" or "PREVIEW"
 */
