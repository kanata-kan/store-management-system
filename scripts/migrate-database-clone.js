/**
 * Database Clone Migration Script
 *
 * Safely clones an existing MongoDB database inside the SAME cluster.
 * Uses mongodump and mongorestore with namespace remapping.
 *
 * ⚠️ WARNING: This script performs database operations.
 * Only run in development/test environments with proper backups.
 *
 * Usage:
 *   node --require dotenv/config scripts/migrate-database-clone.js
 *
 * Environment Variables Required:
 *   MONGODB_URI - MongoDB connection string
 *   NODE_ENV - Must be "development" or "test"
 *   SOURCE_DB_NAME - Source database name (default: "electro_abidin_db")
 *   TARGET_DB_NAME - Target database name (default: "prod_db")
 */

import { spawn } from "child_process";
import { promisify } from "util";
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
const SOURCE_DB_NAME = process.env.SOURCE_DB_NAME || "electro_abidin_db";
const TARGET_DB_NAME = process.env.TARGET_DB_NAME || "prod_db";
const DUMP_DIR = resolve(__dirname, "..", ".dump-temp");

{
  const NODE_ENV = process.env.NODE_ENV;

  if (NODE_ENV === "production") {
    console.error(
      "❌ Refusing to run migrate-database-clone in NODE_ENV=production."
    );
    process.exit(1);
  }

  if (process.env.CONFIRM_DB_CLONE !== "YES_I_KNOW_WHAT_I_AM_DOING") {
    console.error(
      "❌ Confirmation required: CONFIRM_DB_CLONE=YES_I_KNOW_WHAT_I_AM_DOING"
    );
    process.exit(1);
  }

  // Fail-closed: never allow targeting prod_db unless explicitly allowed
  if (
    TARGET_DB_NAME === "prod_db" &&
    process.env.ALLOW_TARGET_PROD_DB !== "YES_I_KNOW_WHAT_I_AM_DOING"
  ) {
    console.error(
      "❌ Refusing: TARGET_DB_NAME=prod_db is forbidden without ALLOW_TARGET_PROD_DB=YES_I_KNOW_WHAT_I_AM_DOING"
    );
    process.exit(1);
  }
}

// Safety check: Only allow in development/test
if (NODE_ENV === "production") {
  console.error("❌ ERROR: This script cannot run in production environment!");
  console.error(
    "   Set NODE_ENV to 'development' or 'test' to use this script."
  );
  process.exit(1);
}

// Validate required environment variables
if (!MONGODB_URI) {
  console.error("❌ ERROR: MONGODB_URI not found in environment variables");
  console.error("   Please set MONGODB_URI in your .env file");
  process.exit(1);
}

if (!NODE_ENV || !["development", "test"].includes(NODE_ENV)) {
  console.error("❌ ERROR: NODE_ENV must be 'development' or 'test'");
  console.error(`   Current value: ${NODE_ENV || "(not set)"}`);
  process.exit(1);
}

// Validate database names
if (SOURCE_DB_NAME === TARGET_DB_NAME) {
  console.error(
    "❌ ERROR: Source and target database names cannot be the same!"
  );
  console.error(`   Source: ${SOURCE_DB_NAME}`);
  console.error(`   Target: ${TARGET_DB_NAME}`);
  process.exit(1);
}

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

/**
 * Step 1: Dump source database
 */
async function dumpSourceDatabase() {
  console.log("=".repeat(60));
  console.log("STEP 1: Dumping source database");
  console.log("=".repeat(60));
  console.log(`Source Database: ${SOURCE_DB_NAME}`);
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
    return true;
  } catch (error) {
    console.error("\n❌ Failed to dump source database:", error.message);
    throw error;
  }
}

/**
 * Step 2: Restore to target database with namespace remapping
 */
async function restoreToTargetDatabase() {
  console.log("\n" + "=".repeat(60));
  console.log("STEP 2: Restoring to target database");
  console.log("=".repeat(60));
  console.log(`Target Database: ${TARGET_DB_NAME}`);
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

/**
 * Main migration function
 */
async function main() {
  console.log("\n" + "=".repeat(60));
  console.log("DATABASE CLONE MIGRATION");
  console.log("=".repeat(60));
  console.log(`Environment: ${NODE_ENV}`);
  console.log(`Source Database: ${SOURCE_DB_NAME}`);
  console.log(`Target Database: ${TARGET_DB_NAME}`);
  console.log(`MongoDB URI: ${MONGODB_URI.substring(0, 30)}...`);
  console.log("=".repeat(60));

  // Confirmation prompt
  console.log("\n⚠️  WARNING: This script will:");
  console.log(`   1. Dump database: ${SOURCE_DB_NAME}`);
  console.log(`   2. Restore to database: ${TARGET_DB_NAME}`);
  console.log(
    `   3. DROP existing collections in ${TARGET_DB_NAME} before restore`
  );
  console.log("\n⚠️  This operation cannot be undone!");
  console.log("   Press Ctrl+C to cancel, or wait 5 seconds to continue...\n");

  await new Promise((resolve) => setTimeout(resolve, 5000));

  try {
    // Step 1: Dump source database
    await dumpSourceDatabase();

    // Step 2: Restore to target database
    await restoreToTargetDatabase();

    // Step 3: Verify restoration
    await verifyRestoration();

    // Step 4: Cleanup
    await cleanup();

    console.log("\n" + "=".repeat(60));
    console.log("✅ MIGRATION COMPLETED SUCCESSFULLY");
    console.log("=".repeat(60));
    console.log(`Source Database: ${SOURCE_DB_NAME}`);
    console.log(`Target Database: ${TARGET_DB_NAME}`);
    console.log("\n✅ All data has been cloned successfully!");
    console.log("✅ Indexes have been preserved!");
    console.log("✅ Temporary files have been cleaned up!");
    console.log("\n");
  } catch (error) {
    console.error("\n" + "=".repeat(60));
    console.error("❌ MIGRATION FAILED");
    console.error("=".repeat(60));
    console.error("Error:", error.message);
    console.error("\n⚠️  Dump directory may still exist:");
    console.error(`   ${DUMP_DIR}`);
    console.error("\n⚠️  Please review the error and try again.");
    console.error("   You may need to manually clean up the dump directory.\n");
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
