/**
 * Alert Test Endpoint
 * 
 * POST /api/system/alerts/test
 * 
 * Allows manual triggering of alert emails in test mode
 * Protected by ALERT_TEST_SECRET token
 */

import { sendCustomAlert } from "@/lib/alerts/alertService.js";
import { success, error } from "@/lib/api/response.js";
import { createError } from "@/lib/utils/errorFactory.js";

/**
 * POST /api/system/alerts/test
 * Trigger test alert email
 */
export async function POST(request) {
  try {
    // Check if test mode is enabled
    if (process.env.ALERTS_TEST_MODE !== "true") {
      throw createError(
        "Alert test mode is not enabled. Set ALERTS_TEST_MODE=true to enable.",
        "TEST_MODE_DISABLED",
        403
      );
    }

    // Validate test secret
    const authHeader = request.headers.get("authorization");
    const expectedSecret = process.env.ALERT_TEST_SECRET;

    if (!expectedSecret) {
      throw createError(
        "ALERT_TEST_SECRET is not configured",
        "CONFIG_ERROR",
        500
      );
    }

    // Check authorization
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw createError(
        "Missing or invalid authorization header. Use: Bearer <ALERT_TEST_SECRET>",
        "UNAUTHORIZED",
        401
      );
    }

    const providedSecret = authHeader.substring(7); // Remove "Bearer " prefix

    if (providedSecret !== expectedSecret) {
      throw createError("Invalid test secret", "UNAUTHORIZED", 401);
    }

    // Parse request body
    const body = await request.json();

    // Validate required fields
    if (!body.title || !body.technicalMessage || !body.darijaMessage) {
      throw createError(
        "Missing required fields: title, technicalMessage, darijaMessage",
        "VALIDATION_ERROR",
        400
      );
    }

    // Validate severity (optional, defaults to CRITICAL)
    const severity = body.severity?.toUpperCase() || "CRITICAL";
    if (!["CRITICAL", "WARNING", "INFO"].includes(severity)) {
      throw createError(
        "Invalid severity. Must be one of: CRITICAL, WARNING, INFO",
        "VALIDATION_ERROR",
        400
      );
    }

    // Build alert data
    const alertData = {
      severity,
      title: body.title,
      technicalMessage: body.technicalMessage,
      darijaMessage: body.darijaMessage,
      actions: body.actions || [],
      metadata: {
        ...body.metadata,
        testMode: true,
        triggeredBy: "manual_test",
      },
    };

    // Send alert
    const result = await sendCustomAlert(alertData);

    if (!result.sent && severity === "CRITICAL") {
      // If it's CRITICAL and not sent, that's an error
      throw createError(
        result.reason || "Failed to send alert email",
        "ALERT_SEND_FAILED",
        500
      );
    }

    return success(
      {
        message: "Test alert triggered successfully",
        alertSent: result.sent,
        severity,
        result,
      },
      200
    );
  } catch (err) {
    return error(err);
  }
}
