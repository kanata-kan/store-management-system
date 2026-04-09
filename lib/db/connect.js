/**
 * MongoDB connection helper using Mongoose
 * Implements singleton pattern to reuse connection across requests
 * 
 * Environment-based database separation:
 * - APP_RUNTIME === "production" → uses "prod_db"
 * - APP_RUNTIME === "preview" → uses "test_db"
 * - APP_RUNTIME === "development" → uses "test_db"
 * 
 * Safety: Production database is only accessible when APP_RUNTIME === "production"
 */

import mongoose from "mongoose";
// Import env validation (auto-validates on import, fail-fast)
// Use relative path for Node.js scripts compatibility
// In Next.js, this will be resolved by webpack, in Node.js scripts it uses relative path
import "../config/env.js";
import { getFeatureFlagStatus } from "../utils/featureFlags.js";
import {
  logDBConnectionError,
  recordDBConnectionAttempt,
} from "../utils/monitoring.js";

const MONGODB_URI = process.env.MONGODB_URI;

/**
 * Get database name based on APP_RUNTIME
 * @returns {string} Database name: "prod_db" for production, "test_db" for preview/development
 * @throws {Error} If APP_RUNTIME is not set or invalid
 */
function getDatabaseName() {
  const appRuntime = process.env.APP_RUNTIME;
  
  if (!appRuntime) {
    throw new Error(
      "APP_RUNTIME is required but not set. " +
      "Set APP_RUNTIME to 'production', 'preview', or 'development'."
    );
  }
  
  // Only production runtime uses prod_db
  // Preview and development always use test_db
  if (appRuntime === "production") {
    return "prod_db";
  }
  
  // Preview and development use test database
  if (appRuntime === "preview" || appRuntime === "development") {
    return "test_db";
  }
  
  // Invalid APP_RUNTIME value
  throw new Error(
    `Invalid APP_RUNTIME value: "${appRuntime}". ` +
    `Must be one of: "production", "preview", "development"`
  );
}

/**
 * Parse MongoDB URI and replace database name with environment-appropriate database
 * @param {string} uri - Original MongoDB connection string
 * @param {string} dbName - Target database name
 * @returns {string} Modified connection string with target database name
 */
function buildMongoUri(uri, dbName) {
  // MongoDB URI format: mongodb+srv://user:pass@host/database?options
  // or: mongodb://user:pass@host:port/database?options
  
  // Extract the base URI (everything before the database name)
  // Match pattern: protocol://credentials@host/database?options
  const uriPattern = /^(mongodb\+?srv?:\/\/[^\/]+)\/([^?]*)(\?.*)?$/;
  const match = uri.match(uriPattern);
  
  if (!match) {
    // If URI doesn't match expected pattern, append database name
    // This handles edge cases where database name might be missing
    const separator = uri.includes("?") ? "&" : "?";
    return `${uri}${separator}db=${dbName}`;
  }
  
  const [, baseUri, , queryParams = ""] = match;
  
  // Reconstruct URI with new database name
  return `${baseUri}/${dbName}${queryParams}`;
}

/**
 * Get the final MongoDB connection URI with environment-appropriate database
 * @returns {string} MongoDB connection string with correct database name
 */
function getMongoConnectionUri() {
  const dbName = getDatabaseName();
  return buildMongoUri(MONGODB_URI, dbName);
}

/**
 * Suppress Mongoose duplicate index warnings
 * These warnings occur because unique: true automatically creates indexes,
 * and Mongoose detects them during schema compilation in Next.js build.
 * This is safe to suppress as it doesn't affect functionality - the indexes
 * are created correctly, Mongoose just warns about the automatic creation.
 * 
 * We suppress these warnings to keep build logs clean in production.
 * This is set up in next.config.js webpack config, but we also add it here
 * as a fallback for runtime.
 */
if (typeof process !== "undefined" && process.emitWarning) {
  const originalEmitWarning = process.emitWarning;
  process.emitWarning = function (warning, ...args) {
    // Suppress Mongoose duplicate schema index warnings
    const warningMessage = typeof warning === "string" 
      ? warning 
      : warning?.message || "";
    
    if (warningMessage.includes("Duplicate schema index")) {
      // Silently ignore - this is expected behavior with unique: true
      return;
    }
    
    // Call original emitWarning for all other warnings
    return originalEmitWarning.call(process, warning, ...args);
  };
}

/**
 * Global is used here to maintain a cached connection across hot reloads
 * in development. This prevents connections growing exponentially
 * during API Route usage.
 */
let cached = global.mongoose;

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

async function connectDB() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
    };

    // Get environment-appropriate database name and connection URI
    const dbName = getDatabaseName();
    const connectionUri = getMongoConnectionUri();
    const appRuntime = process.env.APP_RUNTIME;
    const nodeEnv = process.env.NODE_ENV;
    const isLocal = process.env.VERCEL === undefined;

    // ============================================================
    // ENVIRONMENT BANNER - Clear Visual Identification
    // ============================================================
    console.log("\n" + "=".repeat(60));
    if (appRuntime === "development") {
      console.log("🟢 DEVELOPMENT MODE");
      console.log("   Database: test_db (Safe for experimentation)");
    } else if (appRuntime === "preview") {
      console.log("🟡 PREVIEW MODE");
      console.log("   Database: test_db (Preview/Staging data)");
    } else if (appRuntime === "production") {
      console.log("🔴 PRODUCTION MODE");
      console.log("   Database: prod_db (Production data)");
      console.log("   ⚠️  CRITICAL: This is PRODUCTION - be careful!");
    } else {
      console.log("⚠️  UNKNOWN RUNTIME MODE");
      console.log(`   APP_RUNTIME: ${appRuntime || "(not set)"}`);
    }
    console.log("=".repeat(60) + "\n");

    // Safety check: Log database selection for transparency
    console.log(`🔗 MongoDB Connection:`);
    console.log(`   APP_RUNTIME: ${appRuntime}`);
    console.log(`   NODE_ENV: ${nodeEnv}`);
    console.log(`   Database: ${dbName}`);
    
    // Safety check: Ensure production database is only accessed when APP_RUNTIME=production
    if (dbName === "prod_db" && appRuntime !== "production") {
      console.error(
        "❌ CRITICAL: Attempting to access production database with non-production APP_RUNTIME!"
      );
      throw new Error(
        `Database safety violation: Production database can only be accessed when APP_RUNTIME=production. ` +
        `Current APP_RUNTIME: "${appRuntime}"`
      );
    }
    
    // Additional safety: Warn if APP_RUNTIME and NODE_ENV seem misaligned
    if (appRuntime === "production" && nodeEnv !== "production") {
      console.warn(
        `⚠️  WARNING: APP_RUNTIME=production but NODE_ENV=${nodeEnv}. ` +
        `This may indicate misconfiguration.`
      );
    }

    cached.promise = mongoose.connect(connectionUri, opts).then((mongoose) => {
      // eslint-disable-next-line no-console
      console.log(`✅ MongoDB connected successfully to database: "${dbName}"`);

      // Log STI feature flag status in production (Phase 5.1: Dashboard STI Compliance)
      if (nodeEnv === "production") {
        const flagStatus = getFeatureFlagStatus();
        console.log(
          `[PRODUCTION] STI Feature Flag Status: ${flagStatus.mode.toUpperCase()} (Raw: ${flagStatus.flag || "unset"})`
        );
        if (!flagStatus.useSTI) {
          console.warn(
            "⚠️ [PRODUCTION WARNING] STI Feature Flag is NOT active. Statistics and financial reports might be reading from legacy models."
          );
        }
      }

      return mongoose;
    }).catch((error) => {
      // Log database connection error for monitoring (non-blocking)
      logDBConnectionError(error, mongoose.connection.readyState).catch((alertError) => {
        console.error("[Monitoring] Alert logging error:", alertError);
      });
      throw error;
    });
  }

  try {
    // Record connection attempt for monitoring
    recordDBConnectionAttempt();
    cached.conn = await cached.promise;
  } catch (e) {
    cached.promise = null;
    // Log database connection error for monitoring
    // Use await since logDBConnectionError is now async
    logDBConnectionError(e, mongoose.connection.readyState).catch((alertError) => {
      // Don't fail if alert logging fails
      console.error("[Monitoring] Alert logging error:", alertError);
    });
    console.error("❌ MongoDB connection error:", e);
    throw e;
  }

  return cached.conn;
}

export default connectDB;
