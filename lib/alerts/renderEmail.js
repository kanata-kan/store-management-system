/**
 * Email Template Renderer
 * Routes to appropriate template based on severity
 */

import { renderCriticalEmail } from "./templates/critical.js";
import { renderWarningEmail } from "./templates/warning.js";
import { renderInfoEmail } from "./templates/info.js";

/**
 * Render email HTML based on severity
 * @param {Object} data - Email data
 * @param {string} data.severity - "CRITICAL" | "WARNING" | "INFO"
 * @param {string} data.title - Alert title
 * @param {string} data.technicalMessage - Technical explanation (English)
 * @param {string} data.darijaMessage - Simple explanation (Darija)
 * @param {Array<string>} [data.actions] - List of actions
 * @param {Object} [data.metadata] - Additional metadata
 * @returns {string} HTML email content
 */
export function renderEmail(data) {
  const { severity } = data;

  // Normalize severity to uppercase
  const normalizedSeverity = severity?.toUpperCase() || "CRITICAL";

  switch (normalizedSeverity) {
    case "CRITICAL":
      return renderCriticalEmail(data);

    case "WARNING":
      return renderWarningEmail(data);

    case "INFO":
      return renderInfoEmail(data);

    default:
      // Default to critical if unknown severity
      console.warn(`[AlertService] Unknown severity: ${severity}, defaulting to CRITICAL`);
      return renderCriticalEmail(data);
  }
}

/**
 * Generate email subject line
 * @param {string} severity - Alert severity
 * @param {string} title - Alert title
 * @returns {string} Email subject
 */
export function generateSubject(severity, title) {
  const normalizedSeverity = severity?.toUpperCase() || "CRITICAL";

  switch (normalizedSeverity) {
    case "CRITICAL":
      return `🚨 CRITICAL – ${title}`;

    case "WARNING":
      return `⚠️ WARNING – ${title}`;

    case "INFO":
      return `ℹ️ INFO – ${title}`;

    default:
      return `🚨 ALERT – ${title}`;
  }
}
