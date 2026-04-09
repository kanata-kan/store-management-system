/**
 * Guarantee Print HTML API Route
 *
 * GET /api/guarantees/[id]/html - Returns print-ready HTML for guarantee
 *
 * Authorization: Manager (all guarantees) or Cashier (own guarantees only)
 */

import GuaranteeService from "@/lib/services/GuaranteeService.js";
import { requireCashier } from "@/lib/auth/middleware.js";
import connectDB from "@/lib/db/connect.js";
import StoreSettings from "@/lib/models/StoreSettings.js";
import { NextResponse } from "next/server";

/**
 * GET /api/guarantees/[id]/html
 * Returns print-ready HTML using the guarantee template
 */
export async function GET(request, { params }) {
  try {
    await connectDB();
    await requireCashier(request);

    const { id } = await params;

    if (!id || typeof id !== "string" || id.trim().length === 0) {
      return new NextResponse(generateErrorHTML("Guarantee ID is required"), {
        status: 400,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }

    const guaranteeId = id.trim();

    // Get store settings from database (same pattern as Invoice)
    const storeSettings = await StoreSettings.getActiveSettings();

    const html = await GuaranteeService.getGuaranteeHtml(
      guaranteeId,
      storeSettings
    );

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    });
  } catch (err) {
    console.error("[Guarantee Print HTML Route Error]:", err.message);

    if (err.code === "UNAUTHORIZED" || err.status === 401) {
      return new NextResponse(
        generateErrorHTML("Authentification requise. Veuillez vous connecter."),
        {
          status: 401,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }

    if (err.code === "NOT_FOUND" || err.status === 404) {
      return new NextResponse(
        generateErrorHTML("Bon de garantie introuvable."),
        {
          status: 404,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }
      );
    }

    return new NextResponse(
      generateErrorHTML(
        err.message || "Erreur lors du chargement du bon de garantie"
      ),
      {
        status: err.status || 500,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  }
}

/**
 * Generate error HTML page
 */
function generateErrorHTML(message) {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Erreur - Bon de Garantie</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      margin: 0;
      background: #f3f4f6;
    }
    .error-container {
      background: white;
      padding: 40px;
      border-radius: 12px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.1);
      text-align: center;
      max-width: 400px;
    }
    .error-icon {
      font-size: 48px;
      margin-bottom: 20px;
    }
    h1 {
      color: #dc2626;
      font-size: 24px;
      margin-bottom: 10px;
    }
    p {
      color: #6b7280;
      line-height: 1.6;
    }
  </style>
</head>
<body>
  <div class="error-container">
    <div class="error-icon">⚠️</div>
    <h1>Erreur</h1>
    <p>${escapeHtml(message)}</p>
  </div>
</body>
</html>`;
}

/**
 * Escape HTML special characters
 */
function escapeHtml(text) {
  if (!text) return "";
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return String(text).replace(/[&<>"']/g, (m) => map[m]);
}
