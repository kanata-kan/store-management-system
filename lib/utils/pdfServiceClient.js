/**
 * PDF Service Client
 *
 * Client for communicating with the external PDF microservice.
 * This replaces direct Puppeteer usage in Next.js.
 *
 * Architecture:
 * - Next.js prepares HTML (existing logic)
 * - This client sends HTML to PDF service
 * - PDF service generates PDF using Puppeteer
 * - Client receives PDF buffer and returns it
 */

import { createError } from "./errorFactory.js";

/**
 * PDF Service Client
 */
class PdfServiceClient {
  /**
   * Get PDF service URL from environment variable
   * @returns {string} PDF service URL
   * @throws {Error} If PDF_SERVICE_URL is not set in production
   */
  static getServiceUrl() {
    const url = process.env.PDF_SERVICE_URL || "http://127.0.0.1:3001";

    // In production, PDF_SERVICE_URL must be explicitly set
    if (
      process.env.NODE_ENV === "production" &&
      url === "http://127.0.0.1:3001"
    ) {
      throw createError(
        "PDF_SERVICE_URL environment variable is not configured. " +
          "Please set PDF_SERVICE_URL to your deployed PDF service URL (e.g., https://pdf-service.onrender.com).",
        "PDF_SERVICE_NOT_CONFIGURED",
        500
      );
    }

    return url.trim().replace(/\/$/, ""); // Remove trailing slash
  }

  /**
   * Generate PDF from HTML
   *
   * @param {string} html - Raw HTML content
   * @param {Object} options - PDF generation options (optional)
   * @param {string} options.format - Paper format (default: "A4")
   * @param {Object} options.margin - Margins (default: 40px all sides)
   * @param {boolean} options.printBackground - Print background (default: true)
   * @returns {Promise<Buffer>} PDF buffer
   * @throws {Error} If PDF generation fails
   */
  static async generatePDF(html, options = {}) {
    const serviceUrl = this.getServiceUrl();

    // Retry config: 1 initial attempt + 1 retry for transient failures
    const MAX_ATTEMPTS = 2;
    const TIMEOUT_MS = 60000; // 60s — allows for free-tier cold starts

    for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
      const controller = new AbortController(); // eslint-disable-line no-undef
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

      try {
        const response = await fetch(`${serviceUrl}/generate-pdf`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            html,
            options: {
              format: options.format || "A4",
              margin: options.margin || {
                top: "40px",
                right: "40px",
                bottom: "40px",
                left: "40px",
              },
              printBackground:
                options.printBackground !== undefined
                  ? options.printBackground
                  : true,
            },
          }),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        // Check if response is OK
        if (!response.ok) {
          let errorMessage = `PDF service returned status ${response.status}`;

          try {
            const errorData = await response.json();
            errorMessage = errorData.message || errorMessage;
          } catch (_e) {
            errorMessage = response.statusText || errorMessage;
          }

          // Retry on 502/503/504 (transient server errors)
          if (
            attempt < MAX_ATTEMPTS &&
            [502, 503, 504].includes(response.status)
          ) {
            console.warn(
              `[PDF] Attempt ${attempt} failed (${response.status}), retrying...`
            );
            continue;
          }

          throw createError(
            `Failed to generate PDF: ${errorMessage}`,
            "PDF_GENERATION_ERROR",
            500
          );
        }

        // Get PDF buffer
        const arrayBuffer = await response.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);

        if (!buffer || buffer.length === 0) {
          throw createError(
            "Generated PDF is empty",
            "PDF_GENERATION_ERROR",
            500
          );
        }

        return buffer;
      } catch (error) {
        clearTimeout(timeoutId);

        // Re-throw if already a proper error (not retryable)
        if (error.code && error.status) {
          throw error;
        }

        // Retry on transient network errors
        const isTransient =
          error.name === "AbortError" ||
          error.code === "ECONNREFUSED" ||
          error.message?.includes("fetch failed");

        if (attempt < MAX_ATTEMPTS && isTransient) {
          console.warn(
            `[PDF] Attempt ${attempt} failed (${error.message}), retrying...`
          );
          continue;
        }

        // Final attempt failed — throw descriptive error
        if (error.name === "AbortError") {
          throw createError(
            `Le service PDF n'a pas répondu dans les ${TIMEOUT_MS / 1000} secondes. ` +
              `Vérifiez que le service est actif à ${serviceUrl}`,
            "PDF_SERVICE_TIMEOUT",
            500
          );
        }

        if (
          error.code === "ECONNREFUSED" ||
          error.message?.includes("fetch failed")
        ) {
          throw createError(
            `Service PDF indisponible: Impossible de se connecter à ${serviceUrl}. ` +
              `Vérifiez que le service PDF est déployé et que PDF_SERVICE_URL est correctement configuré.`,
            "PDF_SERVICE_UNAVAILABLE",
            503
          );
        }

        throw createError(
          `Échec de génération PDF: ${error.message}. Service URL: ${serviceUrl}`,
          "PDF_GENERATION_ERROR",
          500
        );
      }
    }
  }
}

export default PdfServiceClient;
