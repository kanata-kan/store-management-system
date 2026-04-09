/**
 * Safety Guards Utility
 *
 * Provides safety checks to prevent dangerous operations in production.
 * These guards ensure that destructive operations can only be performed
 * in development or test environments.
 *
 * ⚠️ IMPORTANT: These guards are a safety net, not a replacement for
 * proper validation and business logic checks.
 */

/**
 * Prevent destructive operations in production environment
 * 
 * This guard blocks operations that could cause data loss or corruption
 * when executed in production. It ensures that:
 * - deleteMany({}) without filters
 * - dropDatabase()
 * - clearDatabase()
 * - Other destructive operations
 * 
 * Can only be performed in development or test environments.
 * 
 * @param {string} operationName - Name of the operation being performed (for error message)
 * @param {string} [context] - Additional context about the operation (optional)
 * @throws {Error} If operation is attempted in production environment
 * 
 * @example
 * // In a service method:
 * preventDestructiveOperationInProduction("deleteAllProducts");
 * 
 * @example
 * // With context:
 * preventDestructiveOperationInProduction("clearDatabase", "This will delete all data");
 */
export function preventDestructiveOperationInProduction(operationName, context = "") {
  const nodeEnv = process.env.NODE_ENV;

  // Block if NODE_ENV is explicitly "production"
  if (nodeEnv === "production") {
    const contextMessage = context ? `\nContext: ${context}` : "";
    throw new Error(
      `❌ SAFETY BLOCK: "${operationName}" is blocked in production environment.${contextMessage}\n` +
      `This operation can only be performed in development or test environments.\n` +
      `Current NODE_ENV: ${nodeEnv}\n` +
      `To perform this operation, set NODE_ENV to "development" or "test".`
    );
  }

  // Log warning in development (for awareness)
  if (nodeEnv === "development") {
    console.warn(
      `⚠️  [SAFETY] Destructive operation "${operationName}" executed in development environment.`
    );
  }
}

/**
 * Prevent database-wide operations in production
 * 
 * Specifically blocks operations that affect entire collections or databases:
 * - deleteMany({}) without filters
 * - dropDatabase()
 * - dropCollection()
 * 
 * @param {string} operationName - Name of the operation
 * @param {string} [target] - Target collection or database name (optional)
 * @throws {Error} If operation is attempted in production
 * 
 * @example
 * preventDatabaseWideOperation("deleteAllUsers", "users");
 */
export function preventDatabaseWideOperation(operationName, target = "") {
  const nodeEnv = process.env.NODE_ENV;

  if (nodeEnv === "production") {
    const targetMessage = target ? ` on "${target}"` : "";
    throw new Error(
      `❌ SAFETY BLOCK: Database-wide operation "${operationName}"${targetMessage} is blocked in production.\n` +
      `This operation affects entire collections or databases and is too dangerous for production.\n` +
      `Current NODE_ENV: ${nodeEnv}\n` +
      `If you need to perform this operation, use a script with proper safeguards and explicit confirmation.`
    );
  }
}

/**
 * Check if current environment allows destructive operations
 * 
 * @returns {boolean} True if destructive operations are allowed (development/test), false otherwise
 */
export function isDestructiveOperationAllowed() {
  const nodeEnv = process.env.NODE_ENV;
  return nodeEnv !== "production";
}

/**
 * Get current environment safety status
 * 
 * @returns {Object} Safety status information
 */
export function getSafetyStatus() {
  const nodeEnv = process.env.NODE_ENV;
  const isProduction = nodeEnv === "production";
  const isDevelopment = nodeEnv === "development";
  const isTest = nodeEnv === "test";

  return {
    nodeEnv,
    isProduction,
    isDevelopment,
    isTest,
    destructiveOperationsAllowed: !isProduction,
    safetyLevel: isProduction ? "HIGH" : isDevelopment ? "MEDIUM" : "LOW",
  };
}

