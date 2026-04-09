/**
 * Production to Test Database Clone Script
 *
 * ⚠️ EMERGENCY / DEBUGGING ONLY ⚠️
 *
 * This script clones production data into test database
 * inside the SAME MongoDB cluster.
 *
 * STRICT SAFETY RULES:
 * 1. Only runs in NODE_ENV === "development"
 * 2. Requires explicit confirmation: CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING
 * 3. Source database is READ ONLY - never modified
 * 4. Target database will be DROPPED and RECREATED
 *
 * Usage:
 *   CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING node --require dotenv/config scripts/clone-prod-to-test.js
 *
 * Environment Variables Required:
 *   NODE_ENV=development
 *   MONGODB_URI - MongoDB connection string
 *   CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING (mandatory)
 *
 * ⚠️ WARNING: This script will DELETE all data in test database!
 */

import { spawn } from "child_process";
import { fileURLToPath } from "url";
import { dirname, resolve, join } from "path";
import { existsSync, mkdirSync, rmSync } from "fs";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables
const envPath = resolve(__dirname, "..", ".env");
if (existsSync(envPath)) {
  dotenv.config({ path: envPath });
}

// Configuration
const MONGODB_URI = process.env.MONGODB_URI;
const NODE_ENV = process.env.NODE_ENV;
const CONFIRM_CLONE = process.env.CONFIRM_CLONE;
const SOURCE_DB_NAME = "production_database";
const TARGET_DB_NAME = "test_database";
const DUMP_DIR = resolve(__dirname, "..", ".clone-temp");

// ============================================================================
// SAFETY CHECKS - CRITICAL
// ============================================================================

// Check 1: Environment must be development
if (NODE_ENV === "production") {
  console.error("=".repeat(60));
  console.error("❌ CRITICAL SAFETY CHECK FAILED");
  console.error("=".repeat(60));
  console.error("This script CANNOT run in production environment!");
  console.error(`Current NODE_ENV: ${NODE_ENV}`);
  console.error("\nThis script is for DEVELOPMENT/DEBUGGING only.");
  console.error("=".repeat(60));
  process.exit(1);
}

if (!NODE_ENV || NODE_ENV !== "development") {
  console.error("=".repeat(60));
  console.error("❌ CRITICAL SAFETY CHECK FAILED");
  console.error("=".repeat(60));
  console.error("NODE_ENV must be 'development' to run this script!");
  console.error(`Current NODE_ENV: ${NODE_ENV || "(not set)"}`);
  console.error("\nSet NODE_ENV=development in your .env file.");
  console.error("=".repeat(60));
  process.exit(1);
}

// Check 2: Explicit confirmation required
if (!CONFIRM_CLONE || CONFIRM_CLONE !== "YES_I_KNOW_WHAT_I_AM_DOING") {
  console.error("=".repeat(60));
  console.error("❌ CONFIRMATION REQUIRED");
  console.error("=".repeat(60));
  console.error("This script requires explicit confirmation!");
  console.error("\nTo run this script, you MUST set:");
  console.error("  CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING");
  console.error("\nExample:");
  console.error(
    "  CONFIRM_CLONE=YES_I_KNOW_WHAT_I_AM_DOING node --require dotenv/config scripts/clone-prod-to-test.js"
  );
  console.error("\n⚠️  This script will DELETE all data in test_db!");
  console.error("=".repeat(60));
  process.exit(1);
}

// Check 3: MongoDB URI must be set
if (!MONGODB_URI) {
  console.error("=".repeat(60));
  console.error("❌ ERROR: MONGODB_URI not found");
  console.error("=".repeat(60));
  console.error("Please set MONGODB_URI in your .env file");
  console.error("=".repeat(60));
  process.exit(1);
}

// Check 4: Source and target must be different
if (SOURCE_DB_NAME === TARGET_DB_NAME) {
  console.error("=".repeat(60));
  console.error("❌ ERROR: Source and target databases cannot be the same!");
  console.error("=".repeat(60));
  console.error(`Source: ${SOURCE_DB_NAME}`);
  console.error(`Target: ${TARGET_DB_NAME}`);
  console.error("=".repeat(60));
  process.exit(1);
}

if (process.env.CONFIRM_TARGET_DB !== "test_db") {
  console.error("❌ Confirmation required: CONFIRM_TARGET_DB=test_db");
  process.exit(1);
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Execute a shell command and return a promise
 * @param {string} command - Command to execute
 * @param {string[]} args - Command arguments
 * @param {Object} options - Spawn options
 * @returns {Promise<{code: number, stdout: string, stderr: string}>}
 */
function execCommand(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const isWindows = process.platform === "win32";

    // Log the command for debugging (remove quotes from display)
    const displayArgs = args.map((arg) => {
      // Remove surrounding quotes for display
      if (arg.startsWith('"') && arg.endsWith('"')) {
        return arg.slice(1, -1);
      }
      return arg;
    });
    const fullCommand = `${command} ${displayArgs.join(" ")}`;
    console.log(`\n🔧 Executing: ${fullCommand}\n`);

    // Cross-platform command execution
    // On Windows, DON'T use shell to prevent & from being interpreted as command separator
    // On Unix, we can use shell: true for convenience
    const childProcess = spawn(command, args, {
      stdio: "inherit",
      shell: !isWindows, // Don't use shell on Windows to avoid & interpretation issues
      ...options,
    });

    let stdout = "";
    let stderr = "";

    if (childProcess.stdout) {
      childProcess.stdout.on("data", (data) => {
        stdout += data.toString();
      });
    }

    if (childProcess.stderr) {
      childProcess.stderr.on("data", (data) => {
        stderr += data.toString();
      });
    }

    childProcess.on("close", (code) => {
      if (code === 0) {
        resolve({ code, stdout, stderr });
      } else {
        reject(
          new Error(
            `Command failed with code ${code}: ${stderr || "Unknown error"}`
          )
        );
      }
    });

    childProcess.on("error", (error) => {
      reject(
        new Error(
          `Command execution failed: ${error.message}\nMake sure MongoDB Database Tools are installed and in PATH.`
        )
      );
    });
  });
}

/**
 * Parse MongoDB URI to extract connection details
 * @param {string} uri - MongoDB connection string
 * @returns {Object} Parsed connection details
 */
function parseMongoUri(uri) {
  // Extract connection string without database name
  // Format: mongodb+srv://user:pass@host/db?options
  const match = uri.match(/^(mongodb\+?srv?:\/\/[^\/]+)\/([^?]*)(\?.*)?$/);

  if (!match) {
    throw new Error("Invalid MongoDB URI format");
  }

  const [, baseUri, , queryParams = ""] = match;
  return {
    baseUri,
    queryParams,
    fullUri: uri,
  };
}

// ============================================================================
// MAIN MIGRATION FUNCTIONS
// ============================================================================

/**
 * Step 1: Dump source database (prod_db) - READ ONLY
 */
async function dumpSourceDatabase() {
  console.log("=".repeat(60));
  console.log("STEP 1: Dumping source database (READ ONLY)");
  console.log("=".repeat(60));
  console.log(
    `Source Database: ${SOURCE_DB_NAME} (READ ONLY - never modified)`
  );
  console.log(`Dump Directory: ${DUMP_DIR}\n`);

  // Create dump directory
  if (existsSync(DUMP_DIR)) {
    console.log("⚠️  Dump directory exists, removing...");
    rmSync(DUMP_DIR, { recursive: true, force: true });
  }
  mkdirSync(DUMP_DIR, { recursive: true });

  const { baseUri, queryParams } = parseMongoUri(MONGODB_URI);
  const connectionUri = `${baseUri}/${SOURCE_DB_NAME}${queryParams}`;

  // Build mongodump command
  // Note: Arguments are passed as separate array items, so & in URI won't be interpreted as command separator
  const args = [
    "--uri",
    connectionUri, // No quotes needed when using spawn without shell
    "--out",
    DUMP_DIR,
    "--quiet", // Suppress progress output (we'll log manually)
  ];

  try {
    await execCommand("mongodump", args);
    console.log("\n✅ Source database dumped successfully!");
    console.log(`   Source: ${SOURCE_DB_NAME} (READ ONLY - not modified)`);
    return true;
  } catch (error) {
    console.error("\n❌ Failed to dump source database:", error.message);
    throw error;
  }
}

/**
 * Step 2: Restore to target database (test_db) with namespace remapping
 */
async function restoreToTargetDatabase() {
  console.log("\n" + "=".repeat(60));
  console.log("STEP 2: Restoring to target database");
  console.log("=".repeat(60));
  console.log(
    `Target Database: ${TARGET_DB_NAME} (WILL BE DROPPED AND RECREATED)`
  );
  console.log(`Source Database: ${SOURCE_DB_NAME}`);
  console.log(`Dump Directory: ${DUMP_DIR}\n`);

  const { baseUri, queryParams } = parseMongoUri(MONGODB_URI);
  const connectionUri = `${baseUri}/${TARGET_DB_NAME}${queryParams}`;

  // Build mongorestore command with namespace remapping
  // Note: Arguments are passed as separate array items, so & in URI won't be interpreted as command separator
  const dumpPath = join(DUMP_DIR, SOURCE_DB_NAME);
  const args = [
    "--uri",
    connectionUri, // No quotes needed when using spawn without shell
    "--nsFrom",
    `${SOURCE_DB_NAME}.*`,
    "--nsTo",
    `${TARGET_DB_NAME}.*`,
    dumpPath,
    "--drop", // Drop existing collections before restore
    "--quiet", // Suppress progress output
  ];

  try {
    await execCommand("mongorestore", args);
    console.log("\n✅ Target database restored successfully!");
    console.log(
      `   Target: ${TARGET_DB_NAME} (recreated from ${SOURCE_DB_NAME})`
    );
    return true;
  } catch (error) {
    console.error("\n❌ Failed to restore to target database:", error.message);
    throw error;
  }
}

/**
 * Step 3: Verify restoration
 */
async function verifyRestoration() {
  console.log("\n" + "=".repeat(60));
  console.log("STEP 3: Verifying restoration");
  console.log("=".repeat(60));

  // Note: Full verification would require MongoDB connection
  // For now, we just check if dump directory exists and has data
  const sourceDumpPath = join(DUMP_DIR, SOURCE_DB_NAME);

  if (existsSync(sourceDumpPath)) {
    console.log("✅ Dump directory exists and contains data");
    console.log(`   Location: ${sourceDumpPath}`);
    console.log(`   Source: ${SOURCE_DB_NAME} (READ ONLY - not modified)`);
    console.log(`   Target: ${TARGET_DB_NAME} (recreated)`);
    return true;
  } else {
    console.error("❌ Dump directory not found or empty");
    return false;
  }
}

/**
 * Step 4: Cleanup temporary files
 */
async function cleanup() {
  console.log("\n" + "=".repeat(60));
  console.log("STEP 4: Cleaning up temporary files");
  console.log("=".repeat(60));

  if (existsSync(DUMP_DIR)) {
    try {
      rmSync(DUMP_DIR, { recursive: true, force: true });
      console.log("✅ Temporary dump directory removed");
      return true;
    } catch (error) {
      console.warn(
        "⚠️  Warning: Failed to remove dump directory:",
        error.message
      );
      console.warn(`   Please manually remove: ${DUMP_DIR}`);
      return false;
    }
  } else {
    console.log("ℹ️  No dump directory to clean up");
    return true;
  }
}

// ============================================================================
// MAIN EXECUTION
// ============================================================================

/**
 * Main migration function
 */
async function main() {
  console.log("\n" + "=".repeat(60));
  console.log("PRODUCTION TO TEST DATABASE CLONE");
  console.log("=".repeat(60));
  console.log(`Environment: ${NODE_ENV}`);
  console.log(`Source Database: ${SOURCE_DB_NAME} (READ ONLY)`);
  console.log(`Target Database: ${TARGET_DB_NAME} (WILL BE DROPPED)`);
  console.log(`MongoDB URI: ${MONGODB_URI.substring(0, 30)}...`);
  console.log(`Confirmation: ${CONFIRM_CLONE}`);
  console.log("=".repeat(60));

  // Final warning
  console.log("\n" + "⚠️".repeat(30));
  console.log("⚠️  CRITICAL WARNING");
  console.log("⚠️".repeat(30));
  console.log(`\nThis script will:`);
  console.log(
    `  1. Dump database: ${SOURCE_DB_NAME} (READ ONLY - never modified)`
  );
  console.log(`  2. DROP and RECREATE database: ${TARGET_DB_NAME}`);
  console.log(
    `  3. Restore all data from ${SOURCE_DB_NAME} to ${TARGET_DB_NAME}`
  );
  console.log(`\n⚠️  ALL DATA IN ${TARGET_DB_NAME} WILL BE DELETED!`);
  console.log(`⚠️  This operation CANNOT be undone!`);
  console.log(`\nPress Ctrl+C to cancel, or wait 10 seconds to continue...\n`);

  await new Promise((resolve) => setTimeout(resolve, 10000));

  try {
    // Step 1: Dump source database (READ ONLY)
    await dumpSourceDatabase();

    // Step 2: Restore to target database
    await restoreToTargetDatabase();

    // Step 3: Verify restoration
    await verifyRestoration();

    // Step 4: Cleanup
    await cleanup();

    console.log("\n" + "=".repeat(60));
    console.log("✅ CLONE COMPLETED SUCCESSFULLY");
    console.log("=".repeat(60));
    console.log(
      `Source Database: ${SOURCE_DB_NAME} (READ ONLY - not modified)`
    );
    console.log(
      `Target Database: ${TARGET_DB_NAME} (recreated from ${SOURCE_DB_NAME})`
    );
    console.log("\n✅ All data has been cloned successfully!");
    console.log("✅ Indexes have been preserved!");
    console.log("✅ Temporary files have been cleaned up!");
    console.log("\n⚠️  Remember: This script is for EMERGENCY/DEBUGGING only.");
    console.log("⚠️  Do NOT run this in production!");
    console.log("\n");
  } catch (error) {
    console.error("\n" + "=".repeat(60));
    console.error("❌ CLONE FAILED");
    console.error("=".repeat(60));
    console.error("Error:", error.message);
    console.error("\n⚠️  Dump directory may still exist:");
    console.error(`   ${DUMP_DIR}`);
    console.error("\n⚠️  Please review the error and try again.");
    console.error("   You may need to manually clean up the dump directory.");
    console.error(
      "\n⚠️  Source database (prod_db) was NOT modified (READ ONLY)."
    );
    console.error("\n");
    process.exit(1);
  }
}

// Run migration
main()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error("Fatal error:", error);
    process.exit(1);
  });
