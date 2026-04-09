/**
 * Alert Service
 * Main service for sending alerts based on monitoring signals
 */

import { sendAlertEmail } from "./sendEmail.js";

/**
 * Map monitoring signal types to alert templates
 */
const ALERT_TEMPLATES = {
  TRANSACTION_ABORT: {
    title: "Transaction Abort Rate Exceeded",
    getTechnicalMessage: (data) =>
      `Transaction abort rate has exceeded 1% threshold. ` +
      `Transaction type: ${data.transactionType || "UNKNOWN"}. ` +
      `Abort rate: ${data.abortRate ? (data.abortRate * 100).toFixed(2) + "%" : "N/A"}.`,
    getDarijaMessage: () =>
      "الخدمة ديالنا عندها مشكل كبير. المعاملات كتلفش بزاف. خاصنا نشيكو قاعدة البيانات والخدمات ديالها.",
    getActions: (data) => [
      "Review transaction logs for abort reasons",
      "Check MongoDB transaction timeout settings",
      "Verify transaction session management",
      "Review recent code changes to transaction logic",
      `Check ${data.transactionType || "transaction"} service for errors`,
    ],
  },
  STI_CREATION_FAILED: {
    title: "STI Creation Failure",
    getTechnicalMessage: (data) =>
      `Failed to create SalesTransactionItem (STI) for ${data.sourceType || "UNKNOWN"} source. ` +
      `Source ID: ${data.sourceId || "N/A"}. ` +
      `Error: ${data.errorMessage || "Unknown error"}.`,
    getDarijaMessage: () =>
      "مشكل كبور: النظام ما قدرش يخلق السجلات المالية ديال البيع. هادا يمكن يسبب مشاكل فالحسابات.",
    getActions: (data) => [
      "Review transaction logs for STI creation errors",
      "Check STI model validation rules",
      "Verify STI creation is within transaction",
      `Run reconciliation check: detectMissingSTI() for ${data.sourceType || "source"}`,
      "Check database connection and constraints",
    ],
  },
  DB_CONNECTION_ERROR: {
    title: "Database Connection Error Rate Exceeded",
    getTechnicalMessage: (data) =>
      `Database connection error rate has exceeded 1% threshold. ` +
      `MongoDB connection state: ${data.mongooseState || "unknown"}. ` +
      `Error rate: ${data.errorRate ? (data.errorRate * 100).toFixed(2) + "%" : "N/A"}.`,
    getDarijaMessage: () =>
      "قاعدة البيانات مقطوعة أو عندها مشاكل كبيرة. هادا يعني أن النظام ما يقدروش يعمل.",
    getActions: () => [
      "Check MongoDB Atlas cluster status",
      "Verify MONGODB_URI environment variable",
      "Check MongoDB Atlas network access whitelist",
      "Review MongoDB Atlas logs",
      "Verify connection pool settings",
      "Check for network connectivity issues",
    ],
  },
};

/**
 * Send alert for a monitoring signal
 * @param {string} signalType - Type of monitoring signal
 * @param {Object} signalData - Signal data from monitoring
 * @returns {Promise<Object>} Send result
 */
export async function sendAlert(signalType, signalData = {}) {
  try {
    const template = ALERT_TEMPLATES[signalType];

    if (!template) {
      console.warn(
        `[AlertService] No alert template found for signal type: ${signalType}`
      );
      return {
        sent: false,
        reason: `No template for signal type: ${signalType}`,
      };
    }

    // Build alert data
    const alertData = {
      severity: "CRITICAL", // All alerts are CRITICAL per requirements
      title: template.title,
      technicalMessage: template.getTechnicalMessage(signalData),
      darijaMessage: template.getDarijaMessage(signalData),
      actions: template.getActions(signalData),
      metadata: {
        signalType,
        ...signalData.metadata,
      },
    };

    // Send email
    return await sendAlertEmail(alertData);
  } catch (error) {
    console.error(`[AlertService] Failed to send alert for ${signalType}:`, error);
    throw error;
  }
}

/**
 * Send custom alert (for test mode or custom scenarios)
 * @param {Object} alertData - Custom alert data
 * @returns {Promise<Object>} Send result
 */
export async function sendCustomAlert(alertData) {
  try {
    // Validate required fields
    if (!alertData.title || !alertData.technicalMessage || !alertData.darijaMessage) {
      throw new Error(
        "Missing required fields: title, technicalMessage, darijaMessage"
      );
    }

    // Ensure severity is set (default to CRITICAL)
    const severity = alertData.severity?.toUpperCase() || "CRITICAL";

    // Build full alert data
    const fullAlertData = {
      severity,
      title: alertData.title,
      technicalMessage: alertData.technicalMessage,
      darijaMessage: alertData.darijaMessage,
      actions: alertData.actions || [],
      metadata: {
        ...alertData.metadata,
        customAlert: true,
      },
    };

    // Send email
    return await sendAlertEmail(fullAlertData);
  } catch (error) {
    console.error("[AlertService] Failed to send custom alert:", error);
    throw error;
  }
}
