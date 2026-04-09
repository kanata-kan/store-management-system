/**
 * Real-time Monitoring Instrumentation
 * 
 * STEP 2: Real-time monitoring signals
 * In-memory counters and structured logging
 * 
 * ⚠️ DO NOT modify business logic - instrumentation only
 */

import mongoose from "mongoose";

/**
 * Rolling window counter for monitoring
 * Tracks events in a 15-minute rolling window
 */
class RollingWindowCounter {
  constructor(windowMinutes = 15) {
    this.windowMs = windowMinutes * 60 * 1000;
    this.events = [];
  }

  /**
   * Add an event timestamp
   */
  add() {
    const now = Date.now();
    this.events.push(now);
    // Clean old events outside window
    this.clean(now);
  }

  /**
   * Get count of events in rolling window
   */
  getCount() {
    const now = Date.now();
    this.clean(now);
    return this.events.length;
  }

  /**
   * Clean events outside rolling window
   */
  clean(now) {
    const cutoff = now - this.windowMs;
    this.events = this.events.filter((timestamp) => timestamp > cutoff);
  }
}

/**
 * Transaction monitoring counters
 */
const transactionCounters = {
  aborted: {
    SALE: new RollingWindowCounter(15),
    ORDER: new RollingWindowCounter(15),
    INVENTORY: new RollingWindowCounter(15),
  },
  total: {
    SALE: new RollingWindowCounter(15),
    ORDER: new RollingWindowCounter(15),
    INVENTORY: new RollingWindowCounter(15),
  },
};

/**
 * Database connection error counter
 */
const dbConnectionCounters = {
  errors: new RollingWindowCounter(15),
  attempts: new RollingWindowCounter(15),
};

/**
 * Log structured monitoring event
 */
function logMonitoringEvent(logData) {
  const logEntry = {
    ...logData,
    timestamp: logData.timestamp || new Date().toISOString(),
  };
  
  // Use console.error for CRITICAL, console.warn for WARNING
  if (logData.level === "CRITICAL") {
    console.error(JSON.stringify(logEntry));
  } else if (logData.level === "WARNING") {
    console.warn(JSON.stringify(logEntry));
  } else {
    console.log(JSON.stringify(logEntry));
  }
}

/**
 * Log transaction abort
 */
export async function logTransactionAbort(transactionType, error) {
  const errorMessage = error?.message || String(error) || "Unknown error";
  
  // Log structured event
  logMonitoringEvent({
    level: "CRITICAL",
    type: "TRANSACTION_ABORT",
    transactionType,
    errorMessage,
    timestamp: new Date().toISOString(),
  });

  // Increment counters
  transactionCounters.aborted[transactionType].add();
  transactionCounters.total[transactionType].add();

  // Calculate and check abort rate
  await checkTransactionAbortRate(transactionType);
}

/**
 * Record transaction attempt (before execution)
 */
export function recordTransactionAttempt(transactionType) {
  transactionCounters.total[transactionType].add();
}

/**
 * Check transaction abort rate and log if exceeded
 */
async function checkTransactionAbortRate(transactionType) {
  const aborted = transactionCounters.aborted[transactionType].getCount();
  const total = transactionCounters.total[transactionType].getCount();

  if (total > 0) {
    const abortRate = aborted / total;
    
    if (abortRate > 0.01) { // 1%
      console.error(
        `[CRITICAL] Transaction abort rate exceeded: ${(abortRate * 100).toFixed(2)}% (${aborted}/${total} ${transactionType} transactions)`
      );
      
      // Send alert (only if alerts are enabled and not in test mode)
      if (process.env.ALERTS_ENABLED === "true" && process.env.ALERTS_TEST_MODE !== "true") {
        try {
          const { sendAlert } = await import("../alerts/alertService.js");
          await sendAlert("TRANSACTION_ABORT", {
            transactionType,
            abortRate,
            aborted,
            total,
          });
        } catch (alertError) {
          // Don't fail if alert sending fails
          console.error("[Monitoring] Failed to send transaction abort alert:", alertError);
        }
      }
    }
  }
}

/**
 * Log STI creation failure
 */
export async function logSTICreationFailure(sourceType, sourceId, error) {
  const errorMessage = error?.message || String(error) || "Unknown error";
  
  logMonitoringEvent({
    level: "CRITICAL",
    type: "STI_CREATION_FAILED",
    sourceType,
    sourceId: sourceId?.toString() || String(sourceId),
    errorMessage,
    timestamp: new Date().toISOString(),
  });

  // Send alert (only if alerts are enabled and not in test mode)
  if (process.env.ALERTS_ENABLED === "true" && process.env.ALERTS_TEST_MODE !== "true") {
    try {
      const { sendAlert } = await import("../alerts/alertService.js");
      await sendAlert("STI_CREATION_FAILED", {
        sourceType,
        sourceId: sourceId?.toString() || String(sourceId),
        errorMessage,
      });
    } catch (alertError) {
      // Don't fail if alert sending fails
      console.error("[Monitoring] Failed to send STI creation failure alert:", alertError);
    }
  }
}

/**
 * Log database connection error
 */
export async function logDBConnectionError(error, mongooseState) {
  const errorMessage = error?.message || String(error) || "Unknown error";
  
  // Record attempt and error
  dbConnectionCounters.attempts.add();
  dbConnectionCounters.errors.add();

  // Log structured event
  logMonitoringEvent({
    level: "CRITICAL",
    type: "DB_CONNECTION_ERROR",
    mongooseState: mongooseState !== undefined ? mongooseState : null,
    errorMessage,
    timestamp: new Date().toISOString(),
  });

  // Check error rate
  await checkDBConnectionErrorRate();
}

/**
 * Record database connection attempt
 */
export function recordDBConnectionAttempt() {
  dbConnectionCounters.attempts.add();
}

/**
 * Check database connection error rate and log if exceeded
 */
async function checkDBConnectionErrorRate() {
  const errors = dbConnectionCounters.errors.getCount();
  const attempts = dbConnectionCounters.attempts.getCount();

  if (attempts > 0) {
    const errorRate = errors / attempts;
    
    if (errorRate > 0.01) { // 1%
      console.error(
        `[CRITICAL] Database connection error rate exceeded: ${(errorRate * 100).toFixed(2)}% (${errors}/${attempts} attempts)`
      );
      
      // Send alert (only if alerts are enabled and not in test mode)
      if (process.env.ALERTS_ENABLED === "true" && process.env.ALERTS_TEST_MODE !== "true") {
        try {
          const { sendAlert } = await import("../alerts/alertService.js");
          await sendAlert("DB_CONNECTION_ERROR", {
            errorRate,
            errors,
            attempts,
            mongooseState: mongoose.connection?.readyState ?? null,
          });
        } catch (alertError) {
          // Don't fail if alert sending fails
          console.error("[Monitoring] Failed to send DB connection error alert:", alertError);
        }
      }
    }
  }
}

/**
 * Log slow operation
 */
export function logSlowOperation(operationType, duration, details = {}) {
  logMonitoringEvent({
    level: "WARNING",
    type: "SLOW_OPERATION",
    operationType,
    duration,
    ...details,
    timestamp: new Date().toISOString(),
  });
}
