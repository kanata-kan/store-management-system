/**
 * Warning Alert Email Template
 * Orange theme for WARNING severity
 * Note: Currently only for template, alerts not sent for WARNING
 */

export function renderWarningEmail(data) {
  const {
    title,
    technicalMessage,
    darijaMessage,
    actions = [],
    metadata = {},
  } = data;

  const timestamp = metadata.timestamp || new Date().toISOString();
  const environment = metadata.environment || process.env.APP_RUNTIME || "unknown";
  const serviceName = metadata.serviceName || "Store Management System";

  const actionsHtml = actions.length > 0
    ? `
      <h3 style="color: #f57c00; font-size: 18px; margin-top: 24px; margin-bottom: 12px;">🛠️ Action Required</h3>
      <ol style="margin: 0; padding-left: 20px; color: #333;">
        ${actions.map((action) => `<li style="margin-bottom: 8px;">${action}</li>`).join("")}
      </ol>
    `
    : "";

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>⚠️ WARNING Alert - ${title}</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-left: 4px solid #ff9800;">
    <!-- Header -->
    <div style="background-color: #ff9800; color: #ffffff; padding: 20px; text-align: center;">
      <h1 style="margin: 0; font-size: 24px; font-weight: bold;">⚠️ WARNING ALERT</h1>
      <p style="margin: 8px 0 0 0; font-size: 14px; opacity: 0.9;">${title}</p>
    </div>

    <!-- Content -->
    <div style="padding: 24px;">
      <!-- Technical Summary -->
      <div style="background-color: #fff3e0; border-left: 3px solid #ff9800; padding: 16px; margin-bottom: 20px; border-radius: 4px;">
        <h2 style="color: #f57c00; font-size: 18px; margin-top: 0; margin-bottom: 12px;">🔴 Technical Summary</h2>
        <p style="color: #333; line-height: 1.6; margin: 0;">${technicalMessage}</p>
      </div>

      <!-- Darija Explanation -->
      <div style="background-color: #fff9c4; border-left: 3px solid #fbc02d; padding: 16px; margin-bottom: 20px; border-radius: 4px;">
        <h2 style="color: #f57c00; font-size: 18px; margin-top: 0; margin-bottom: 12px;">🟡 شرح مبسّط</h2>
        <p style="color: #333; line-height: 1.6; margin: 0; direction: rtl; text-align: right;">${darijaMessage}</p>
      </div>

      ${actionsHtml}

      <!-- Metadata -->
      <div style="margin-top: 32px; padding-top: 20px; border-top: 1px solid #e0e0e0;">
        <h3 style="color: #666; font-size: 14px; margin-top: 0; margin-bottom: 12px;">ℹ️ Metadata</h3>
        <table style="width: 100%; border-collapse: collapse; color: #666; font-size: 13px;">
          <tr>
            <td style="padding: 4px 0; font-weight: 600;">Timestamp:</td>
            <td style="padding: 4px 0;">${timestamp}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; font-weight: 600;">Environment:</td>
            <td style="padding: 4px 0;">${environment}</td>
          </tr>
          <tr>
            <td style="padding: 4px 0; font-weight: 600;">Service:</td>
            <td style="padding: 4px 0;">${serviceName}</td>
          </tr>
        </table>
      </div>
    </div>

    <!-- Footer -->
    <div style="background-color: #f5f5f5; padding: 16px; text-align: center; color: #999; font-size: 12px;">
      <p style="margin: 0;">This is an automated alert from ${serviceName}</p>
      <p style="margin: 4px 0 0 0;">Do not reply to this email</p>
    </div>
  </div>
</body>
</html>
  `.trim();
}
