/**
 * Document Renderer — Main HTML Renderer
 *
 * Takes a PagedDocument (output of PageLayoutEngine.paginate()) and
 * produces a complete, self-contained HTML string ready for:
 *   - Puppeteer PDF generation
 *   - Electron printToPDF
 *   - Browser HTML preview
 *
 * Architecture:
 *   PagedDocument → DocumentRenderer.renderHTML() → Complete HTML string
 *
 * @module document-renderer/components/DocumentRenderer
 */

import { generatePrintCSS } from "./PrintStyles.js";
import { renderSection } from "./SectionRenderer.js";
import { SECTION_TYPES } from "../core/constants.js";

/**
 * Section types that belong to the bottom anchor group.
 * On the last page, these get wrapped in a flex container
 * with margin-top:auto so they "sink" to the bottom half,
 * eliminating the "dead page" problem.
 */
const BOTTOM_ANCHOR_TYPES = new Set([
  SECTION_TYPES.TOTALS,
  SECTION_TYPES.WARRANTY_TERMS,
  SECTION_TYPES.WARRANTY_ITEMS,
  SECTION_TYPES.SIGNATURE_ZONE,
  SECTION_TYPES.FOOTER,
]);

/**
 * Render a PagedDocument into a complete HTML document string.
 *
 * @param {Object} pagedDocument - Output of PageLayoutEngine.paginate()
 * @returns {string} Complete HTML string (<!DOCTYPE html>...</html>)
 */
export function renderHTML(pagedDocument) {
  const { meta, totalPages, pages } = pagedDocument;
  const css = generatePrintCSS();

  const pagesHTML = pages
    .map((page) => renderPage(page, totalPages, pagedDocument))
    .join("\n");

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeAttr(meta.documentTitle)} ${escapeAttr(meta.number)}</title>
  <style>
    ${css}
  </style>
</head>
<body>
  ${pagesHTML}
</body>
</html>`;
}

/**
 * Render a single page.
 *
 * On the last page, sections are split into two groups:
 *   - Top sections (header continuation, items, info, etc.)
 *   - Bottom-anchored sections (totals, signature, footer)
 *
 * The bottom group is wrapped in a .bottom-anchor div that uses
 * margin-top:auto to push content toward the bottom of the page,
 * creating a balanced, professional layout.
 *
 * @param {Object} page - Page object from PagedDocument.pages[]
 * @param {number} totalPages
 * @param {Object} pagedDocument - Full pagedDocument for context
 * @returns {string} HTML for one .document-page div
 */
function renderPage(page, totalPages, pagedDocument) {
  const context = {
    pageNumber: page.pageNumber,
    totalPages,
    pagedDocument,
  };

  const isLastPage = page.pageNumber === totalPages;

  if (isLastPage && totalPages > 1) {
    return renderLastPage(page, context, totalPages);
  }

  const sectionsHTML = page.sections
    .map((section) => renderSection(section, context))
    .join("\n");

  return `
  <div class="document-page" data-page="${page.pageNumber}" data-total-pages="${totalPages}">
    ${sectionsHTML}
  </div>`;
}

/**
 * Render the last page with Clamped Space Distribution.
 *
 * Uses CSS flex spacers to distribute free space proportionally:
 *
 *   [header]
 *   [top sections if any]
 *   <spacer-top  flex-grow: 3, max: 80mm>  ← capped top space
 *   [totals + signature + footer]
 *   <spacer-bottom flex-grow: 2>            ← absorbs remaining
 *
 * Result: content sits at ~40-55% page height — balanced, professional.
 */
function renderLastPage(page, context, totalPages) {
  const topSections = [];
  const bottomSections = [];

  for (const section of page.sections) {
    if (BOTTOM_ANCHOR_TYPES.has(section.type)) {
      bottomSections.push(section);
    } else {
      topSections.push(section);
    }
  }

  const topHTML = topSections.map((s) => renderSection(s, context)).join("\n");

  const bottomHTML = bottomSections
    .map((s) => renderSection(s, context))
    .join("\n");

  const hasBottom = bottomSections.length > 0;

  if (!hasBottom) {
    return `
  <div class="document-page last-page" data-page="${page.pageNumber}" data-total-pages="${totalPages}">
    ${topHTML}
  </div>`;
  }

  return `
  <div class="document-page last-page" data-page="${page.pageNumber}" data-total-pages="${totalPages}">
    ${topHTML}
    <div class="space-distributor top-space"></div>
    <div class="bottom-anchor">
${bottomHTML}
    </div>
    <div class="space-distributor bottom-space"></div>
  </div>`;
}

/**
 * Escape for HTML attribute context.
 * @param {string} text
 * @returns {string}
 */
function escapeAttr(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const DocumentRenderer = { renderHTML };
export default DocumentRenderer;
