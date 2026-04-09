/**
 * Guarantee Print Page - Render-Only
 *
 * @description Server Component that renders guarantee HTML for printing.
 *              Fetches pre-rendered HTML from the API and displays it.
 *
 * @flow
 *   Browser: User navigates here → sees guarantee → presses Ctrl+P
 *   Electron: Hidden window loads this → webContents.print()
 *
 * @security Server-side rendering with cookie-based authentication
 */

import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import connectDB from "@/lib/db/connect.js";
import GuaranteeService from "@/lib/services/GuaranteeService.js";
import AuthService from "@/lib/services/AuthService.js";
import { renderGuaranteeHTML } from "@/lib/utils/guaranteeHelpers.js";
import StoreSettings from "@/lib/models/StoreSettings.js";
import {
  shouldUseNewDocumentRenderer,
  isDocumentRendererShadowMode,
} from "@/lib/utils/featureFlags.js";
import { renderGuarantee as renderGuaranteeV3 } from "@/lib/document-renderer/index.js";

/**
 * Get guarantee data and render HTML server-side
 */
async function getGuaranteeHTML(guaranteeId) {
  try {
    await connectDB();

    const cookieStore = cookies();
    const token = cookieStore.get("session_token")?.value;

    if (!token) {
      return { error: "Non autorisé", status: 401 };
    }

    const user = await AuthService.getUserFromSession(token);
    if (!user || !user.id) {
      return { error: "Session expirée", status: 401 };
    }

    const guarantee = await GuaranteeService.getGuaranteeById(guaranteeId);

    if (!guarantee) {
      return { error: "Bon de garantie non trouvé", status: 404 };
    }

    // Get store settings from database (same pattern as Invoice)
    const storeSettings = await StoreSettings.getActiveSettings();

    // Determine renderer based on feature flag
    const useV3 = shouldUseNewDocumentRenderer();
    const shadowMode = isDocumentRendererShadowMode();

    let html;
    if (useV3) {
      html = renderGuaranteeV3(guarantee, storeSettings);
    } else {
      html = renderGuaranteeHTML(guarantee, storeSettings);
    }

    // Shadow mode: run v3 in parallel for comparison
    if (shadowMode) {
      try {
        const _v3Html = renderGuaranteeV3(guarantee, storeSettings);
        console.warn(
          `[DocRenderer Shadow] Guarantee print page v3 OK for ${guarantee.guaranteeNumber}, ` +
            `v2=${html.length}b, v3=${_v3Html.length}b`
        );
      } catch (shadowErr) {
        console.error(
          `[DocRenderer Shadow] Guarantee print page v3 FAILED: ${shadowErr.message}`
        );
      }
    }

    return { html };
  } catch (error) {
    console.error("[Guarantee Print Page] Error:", error);
    return { error: error.message || "Erreur serveur", status: 500 };
  }
}

/**
 * Error display component
 */
function ErrorDisplay({ message, status }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif",
        background: "#f3f4f6",
      }}
    >
      <div
        style={{
          background: "white",
          padding: "40px",
          borderRadius: "12px",
          boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
          textAlign: "center",
          maxWidth: "400px",
        }}
      >
        <div style={{ fontSize: "48px", marginBottom: "20px" }}>⚠️</div>
        <h1
          style={{ color: "#dc2626", fontSize: "24px", marginBottom: "10px" }}
        >
          Erreur {status}
        </h1>
        <p style={{ color: "#6b7280", lineHeight: 1.6, marginBottom: "20px" }}>
          {message}
        </p>
        <a
          href="javascript:history.back()"
          style={{
            display: "inline-block",
            padding: "10px 20px",
            background: "#2563eb",
            color: "white",
            textDecoration: "none",
            borderRadius: "6px",
          }}
        >
          Retour
        </a>
      </div>
    </div>
  );
}

/**
 * Guarantee Print Page Component
 */
export default async function GuaranteePrintPage({ params }) {
  const { id } = params;

  if (!id || typeof id !== "string") {
    notFound();
  }

  const result = await getGuaranteeHTML(id);

  if (result.error) {
    if (result.status === 404) {
      notFound();
    }
    return <ErrorDisplay message={result.error} status={result.status} />;
  }

  return (
    <div
      dangerouslySetInnerHTML={{ __html: result.html }}
      style={{ margin: 0, padding: 0 }}
    />
  );
}

/**
 * Generate metadata
 */
export async function generateMetadata({ params }) {
  return {
    title: `Bon de Garantie ${params.id} - Impression`,
  };
}
