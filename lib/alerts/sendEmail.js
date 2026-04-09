/**
 * Email Sending Service
 * Uses SMTP (NodeMailer) to send alert emails
 */

import nodemailer from "nodemailer";
import { renderEmail, generateSubject } from "./renderEmail.js";

// Validate required environment variables
function validateEmailConfig() {
  const required = [
    "ALERT_EMAIL_FROM",
    "ALERT_EMAIL_TO",
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_USER",
    "SMTP_PASS",
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(
      `Missing required email configuration: ${missing.join(", ")}`
    );
  }
}

/**
 * Create SMTP transporter
 * @returns {Object} Nodemailer transporter
 */
function createTransporter() {
  validateEmailConfig();

  const config = {
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT, 10),
    secure: process.env.SMTP_PORT === "465", // true for 465, false for other ports
    auth: {
      user: process.env.SMTP_USER,
      // Remove spaces from App Password (Gmail App Passwords may have spaces)
      pass: process.env.SMTP_PASS?.replace(/\s+/g, "") || process.env.SMTP_PASS,
    },
  };

  // For Gmail App Password or non-secure SMTP
  if (config.port === 587 || config.port === 25) {
    config.secure = false;
    config.requireTLS = true;
  }

  return nodemailer.createTransport(config);
}

/**
 * Send alert email
 * @param {Object} data - Email data
 * @param {string} data.severity - "CRITICAL" | "WARNING" | "INFO"
 * @param {string} data.title - Alert title
 * @param {string} data.technicalMessage - Technical explanation
 * @param {string} data.darijaMessage - Darija explanation
 * @param {Array<string>} [data.actions] - Actions list
 * @param {Object} [data.metadata] - Metadata
 * @returns {Promise<Object>} Send result
 */
export async function sendAlertEmail(data) {
  try {
    // Validate configuration
    validateEmailConfig();

    // Only send CRITICAL alerts
    const severity = data.severity?.toUpperCase() || "CRITICAL";
    if (severity !== "CRITICAL") {
      console.log(
        `[AlertService] Skipping email for ${severity} alert. Only CRITICAL alerts are sent.`
      );
      return {
        sent: false,
        reason: `Only CRITICAL alerts are sent. Received: ${severity}`,
      };
    }

    // Prepare email data
    const metadata = {
      timestamp: new Date().toISOString(),
      environment: process.env.APP_RUNTIME || "unknown",
      serviceName: "Store Management System",
      ...data.metadata,
    };

    const emailData = {
      ...data,
      metadata,
    };

    // Render email HTML
    const html = renderEmail(emailData);
    const subject = generateSubject(severity, data.title);

    // Create transporter
    const transporter = createTransporter();

    // Parse recipients (support comma-separated)
    const recipients = process.env.ALERT_EMAIL_TO.split(",").map((email) =>
      email.trim()
    );

    // Send email
    const info = await transporter.sendMail({
      from: process.env.ALERT_EMAIL_FROM,
      to: recipients.join(", "),
      subject,
      html,
      // Plain text fallback
      text: `${data.title}\n\n${data.technicalMessage}\n\n${data.darijaMessage}`,
    });

    console.log(`[AlertService] Alert email sent successfully. MessageId: ${info.messageId}`);

    return {
      sent: true,
      messageId: info.messageId,
      recipients,
    };
  } catch (error) {
    console.error("[AlertService] Failed to send alert email:", error);
    throw error;
  }
}
