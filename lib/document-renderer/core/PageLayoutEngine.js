/**
 * Document Renderer — Page Layout Engine
 *
 * Deterministic pagination algorithm that splits a DocumentModel
 * into independent, fixed-height pages (PagedDocument).
 *
 * GOLDEN RULE: Never rely on the browser for page breaks.
 * All calculations are pure math in millimeters.
 *
 * Guarantees:
 *   ✅ Deterministic: same input → same output (no randomness)
 *   ✅ Browser-independent: pure mm calculations
 *   ✅ No row breaks: a product row is an atomic unit
 *   ✅ Repeating headers: table header on every page
 *   ✅ Footer always: footer with page number on every page
 *   ✅ Reserved space: last page reserves room for TOTALS + SIGNATURE
 *
 * @module document-renderer/core/PageLayoutEngine
 */

import {
  A4,
  SECTION_HEIGHTS,
  SECTION_TYPES,
  DOCUMENT_TYPES,
} from "./constants.js";

// =================================================================
// Helper: Calculate row height for an item
// =================================================================

/**
 * Get the height of a single item row based on whether it has a reference.
 * Items with a reference code render on two lines (reference + designation).
 *
 * @param {Object} item - An invoice or guarantee item
 * @returns {number} Height in mm
 */
function getItemRowHeight(item) {
  if (item.reference && item.reference.trim() !== "") {
    return SECTION_HEIGHTS.ITEMS_TABLE_ROW_WITH_REF;
  }
  return SECTION_HEIGHTS.ITEMS_TABLE_ROW;
}

// =================================================================
// Helper: Calculate fixed section heights per document type
// =================================================================

/**
 * Calculate the total height of fixed sections on the first page.
 *
 * @param {Object} model - Validated DocumentModel
 * @returns {{ height: number, sections: Array<{ type: string, height: number }> }}
 */
function getFirstPageFixedSections(model) {
  const sections = [];

  // Header (always)
  sections.push({
    type: SECTION_TYPES.HEADER,
    height: SECTION_HEIGHTS.HEADER_FULL,
  });

  // Info grid (varies by customer type)
  const infoHeight =
    model.customer.type === "COMPANY"
      ? SECTION_HEIGHTS.INFO_GRID_COMPANY
      : SECTION_HEIGHTS.INFO_GRID;
  sections.push({
    type: SECTION_TYPES.INFO_GRID,
    height: infoHeight,
  });

  // Tax identifiers (INVOICE with showTaxIdentifiers only)
  if (model.sections.showTaxIdentifiers) {
    sections.push({
      type: SECTION_TYPES.TAX_IDENTIFIERS,
      height: SECTION_HEIGHTS.TAX_IDENTIFIERS,
    });
  }

  // Legal note (BON DE VENTE only)
  if (model.sections.showLegalNote) {
    sections.push({
      type: SECTION_TYPES.LEGAL_NOTE,
      height: SECTION_HEIGHTS.LEGAL_NOTE,
    });
  }

  const height =
    sections.reduce((sum, s) => sum + s.height, 0) +
    sections.length * SECTION_HEIGHTS.SPACING;

  return { height, sections };
}

/**
 * Calculate the total height of fixed sections on the last page.
 *
 * @param {Object} model - Validated DocumentModel
 * @returns {{ height: number, sections: Array<{ type: string, height: number }> }}
 */
function getLastPageFixedSections(model) {
  const sections = [];

  if (model.meta.type === DOCUMENT_TYPES.INVOICE) {
    // Totals
    const totalsHeight =
      model.totals && model.totals.hasTVA
        ? SECTION_HEIGHTS.TOTALS_WITH_TVA
        : SECTION_HEIGHTS.TOTALS;
    sections.push({
      type: SECTION_TYPES.TOTALS,
      height: totalsHeight,
    });

    // Warranty items section (if invoice has warranty items to display)
    if (model.sections.showWarrantyItems) {
      const warrantyItemsCount = (model.items || []).filter(
        (item) => item.warranty && item.warranty.hasWarranty
      ).length;
      if (warrantyItemsCount > 0) {
        // Title + grid of warranty item cards (2 per row)
        const rows = Math.ceil(warrantyItemsCount / 2);
        const warrantyHeight =
          SECTION_HEIGHTS.ITEMS_TABLE_HEADER +
          rows * SECTION_HEIGHTS.WARRANTY_ITEM_CARD;
        sections.push({
          type: SECTION_TYPES.WARRANTY_ITEMS,
          height: warrantyHeight,
        });
      }
    }

    // Warranty terms (bilingual conditions)
    if (model.sections.showWarrantyTerms) {
      sections.push({
        type: SECTION_TYPES.WARRANTY_TERMS,
        height: SECTION_HEIGHTS.WARRANTY_TERMS,
      });
    }
  } else if (model.meta.type === DOCUMENT_TYPES.GUARANTEE) {
    // Warranty terms (always on guarantee)
    if (model.sections.showWarrantyTerms) {
      sections.push({
        type: SECTION_TYPES.WARRANTY_TERMS,
        height: SECTION_HEIGHTS.WARRANTY_TERMS,
      });
    }
  }

  // Signature zone
  if (model.sections.showSignatureZone) {
    sections.push({
      type: SECTION_TYPES.SIGNATURE_ZONE,
      height: SECTION_HEIGHTS.SIGNATURE_ZONE,
    });
  }

  // Footer (always)
  sections.push({
    type: SECTION_TYPES.FOOTER,
    height: SECTION_HEIGHTS.FOOTER,
  });

  const height =
    sections.reduce((sum, s) => sum + s.height, 0) +
    sections.length * SECTION_HEIGHTS.SPACING;

  return { height, sections };
}

// =================================================================
// Helper: Get the items array based on document type
// =================================================================

/**
 * @param {Object} model - Validated DocumentModel
 * @returns {Array} The items to paginate
 */
function getDocumentItems(model) {
  if (model.meta.type === DOCUMENT_TYPES.GUARANTEE) {
    return model.warrantyItems || [];
  }
  return model.items || [];
}

// =================================================================
// Helper: Create a new page object
// =================================================================

/**
 * @param {number} pageNumber
 * @param {boolean} isFirstPage
 * @returns {Object} Empty page skeleton
 */
function createPage(pageNumber, isFirstPage) {
  return {
    pageNumber,
    isFirstPage,
    isLastPage: false,
    sections: [],
    layout: {
      usedHeight: 0,
      availableHeight: A4.printableHeight,
      remainingHeight: A4.printableHeight,
    },
  };
}

/**
 * Add a section to a page and update height tracking.
 *
 * @param {Object} page
 * @param {string} type - SECTION_TYPES value
 * @param {number} height - Section height in mm
 * @param {Object} [data] - Optional data payload
 */
function addSection(page, type, height, data) {
  const section = { type };
  if (data !== undefined) {
    section.data = data;
  }
  page.sections.push(section);
  page.layout.usedHeight += height + SECTION_HEIGHTS.SPACING;
  page.layout.remainingHeight =
    page.layout.availableHeight - page.layout.usedHeight;
}

// =================================================================
// Main Pagination Algorithm
// =================================================================

/**
 * Paginate a DocumentModel into a PagedDocument.
 *
 * Algorithm overview:
 *   1. Calculate fixed section heights (first page & last page)
 *   2. Calculate individual item row heights
 *   3. Bin-pack items into pages respecting height constraints
 *   4. Single-page optimization when everything fits
 *   5. Update totalPages on all pages and return
 *
 * @param {Object} model - Validated DocumentModel
 * @returns {Object} PagedDocument with independent pages
 */
export function paginate(model) {
  const items = getDocumentItems(model);
  const itemHeights = items.map(getItemRowHeight);
  const totalItemsHeight = itemHeights.reduce((sum, h) => sum + h, 0);

  const firstPageFixed = getFirstPageFixedSections(model);
  const lastPageFixed = getLastPageFixedSections(model);

  // --- Single-page optimization (most common case ~95%) ---
  const singlePageContentHeight =
    firstPageFixed.height +
    SECTION_HEIGHTS.ITEMS_TABLE_HEADER +
    totalItemsHeight +
    lastPageFixed.height;

  if (singlePageContentHeight <= A4.printableHeight) {
    return buildSinglePageDocument(model, items, firstPageFixed, lastPageFixed);
  }

  // --- Multi-page pagination ---
  return buildMultiPageDocument(
    model,
    items,
    itemHeights,
    firstPageFixed,
    lastPageFixed
  );
}

// =================================================================
// Single-page builder
// =================================================================

/**
 * Build a single-page document (everything fits on one page).
 *
 * @param {Object} model
 * @param {Array} items
 * @param {Object} firstPageFixed
 * @param {Object} lastPageFixed
 * @returns {Object} PagedDocument
 */
function buildSinglePageDocument(model, items, firstPageFixed, lastPageFixed) {
  const page = createPage(1, true);
  page.isLastPage = true;

  // Add first-page fixed sections
  for (const sec of firstPageFixed.sections) {
    addSection(page, sec.type, sec.height, buildSectionData(sec.type, model));
  }

  // Add items table header + rows
  addSection(
    page,
    SECTION_TYPES.ITEMS_TABLE_HEADER,
    SECTION_HEIGHTS.ITEMS_TABLE_HEADER,
    {
      hasTVA: model.totals ? model.totals.hasTVA : false,
      isGuarantee: model.meta.type === DOCUMENT_TYPES.GUARANTEE,
      startIndex: 0,
      endIndex: items.length - 1,
      totalItems: items.length,
    }
  );
  addSection(
    page,
    SECTION_TYPES.ITEMS_TABLE_ROWS,
    items.reduce((sum, item) => sum + getItemRowHeight(item), 0),
    {
      items,
      isGuarantee: model.meta.type === DOCUMENT_TYPES.GUARANTEE,
      startIndex: 0,
      endIndex: items.length - 1,
    }
  );

  // Add last-page fixed sections
  for (const sec of lastPageFixed.sections) {
    addSection(page, sec.type, sec.height, buildSectionData(sec.type, model));
  }

  return buildPagedDocument(model, [page]);
}

// =================================================================
// Multi-page builder
// =================================================================

/**
 * Build a multi-page document using the bin-packing algorithm.
 *
 * @param {Object} model
 * @param {Array} items
 * @param {Array<number>} itemHeights
 * @param {Object} firstPageFixed
 * @param {Object} lastPageFixed
 * @returns {Object} PagedDocument
 */
function buildMultiPageDocument(
  model,
  items,
  itemHeights,
  firstPageFixed,
  lastPageFixed
) {
  const pages = [];
  let currentPage = createPage(1, true);
  let remainingHeight = A4.printableHeight;
  let itemIndex = 0;
  const totalItems = items.length;
  const hasTVA = model.totals ? model.totals.hasTVA : false;

  // --- Add first-page fixed sections ---
  for (const sec of firstPageFixed.sections) {
    addSection(
      currentPage,
      sec.type,
      sec.height,
      buildSectionData(sec.type, model)
    );
  }
  remainingHeight = currentPage.layout.remainingHeight;

  // --- Bin-packing loop ---
  while (itemIndex < totalItems) {
    // Check if remaining items can fit on this page with last-page sections
    const remainingItemsHeight =
      SECTION_HEIGHTS.ITEMS_TABLE_HEADER +
      itemHeights.slice(itemIndex).reduce((sum, h) => sum + h, 0);
    const isLastBatch =
      remainingItemsHeight + lastPageFixed.height <= remainingHeight;

    // Calculate effective available height for item rows
    let effectiveHeight;
    if (isLastBatch) {
      effectiveHeight = remainingHeight - lastPageFixed.height;
    } else {
      effectiveHeight =
        remainingHeight - SECTION_HEIGHTS.FOOTER - SECTION_HEIGHTS.SPACING;
    }

    // Count how many items fit (always include table header)
    let fittingItems = 0;
    let usedHeight =
      SECTION_HEIGHTS.ITEMS_TABLE_HEADER + SECTION_HEIGHTS.SPACING;

    while (itemIndex + fittingItems < totalItems) {
      const nextRowHeight = itemHeights[itemIndex + fittingItems];
      if (usedHeight + nextRowHeight > effectiveHeight) {
        break;
      }
      usedHeight += nextRowHeight;
      fittingItems++;
    }

    // ---------------------------------------------------------------
    // ITEM BORROWING: Prevent empty last page
    //
    // When all remaining items fit on this page but closing sections
    // don't, a "dead" last page would be created (header + totals only).
    // Instead, we "borrow" ~20% of items (min 2) to the next page
    // so the last page has items + totals = balanced, professional.
    // ---------------------------------------------------------------
    if (
      !isLastBatch &&
      itemIndex + fittingItems >= totalItems &&
      fittingItems > 3
    ) {
      const minBorrow = 2;
      const borrowTarget = Math.ceil(fittingItems * 0.2);
      const borrowCount = Math.max(minBorrow, borrowTarget);
      if (fittingItems - borrowCount >= 1) {
        fittingItems -= borrowCount;
      }
    }

    // Edge case: not even one item fits → start a new page
    if (fittingItems === 0) {
      // Close current page with footer
      addSection(
        currentPage,
        SECTION_TYPES.FOOTER,
        SECTION_HEIGHTS.FOOTER,
        buildSectionData(SECTION_TYPES.FOOTER, model)
      );
      pages.push(currentPage);

      // New continuation page
      currentPage = createPage(pages.length + 1, false);
      addSection(
        currentPage,
        SECTION_TYPES.HEADER_CONTINUATION,
        SECTION_HEIGHTS.HEADER_CONTINUATION,
        buildSectionData(SECTION_TYPES.HEADER_CONTINUATION, model)
      );
      remainingHeight = currentPage.layout.remainingHeight;
      continue;
    }

    // Add table header + item rows to current page
    addSection(
      currentPage,
      SECTION_TYPES.ITEMS_TABLE_HEADER,
      SECTION_HEIGHTS.ITEMS_TABLE_HEADER,
      {
        hasTVA,
        isGuarantee: model.meta.type === DOCUMENT_TYPES.GUARANTEE,
        startIndex: itemIndex,
        endIndex: itemIndex + fittingItems - 1,
        totalItems,
      }
    );

    const pageItems = items.slice(itemIndex, itemIndex + fittingItems);
    const rowsHeight = pageItems.reduce(
      (sum, item) => sum + getItemRowHeight(item),
      0
    );
    addSection(currentPage, SECTION_TYPES.ITEMS_TABLE_ROWS, rowsHeight, {
      items: pageItems,
      isGuarantee: model.meta.type === DOCUMENT_TYPES.GUARANTEE,
      startIndex: itemIndex,
      endIndex: itemIndex + fittingItems - 1,
    });

    itemIndex += fittingItems;
    remainingHeight = currentPage.layout.remainingHeight;

    // Are we done with all items?
    if (itemIndex >= totalItems) {
      // Check if lastPageFixed sections fit on this page
      if (lastPageFixed.height <= remainingHeight) {
        // They fit — add closing sections here
        for (const sec of lastPageFixed.sections) {
          addSection(
            currentPage,
            sec.type,
            sec.height,
            buildSectionData(sec.type, model)
          );
        }
        currentPage.isLastPage = true;

        pages.push(currentPage);
      } else {
        // They don't fit — close this page, put closing sections on a new page
        addSection(
          currentPage,
          SECTION_TYPES.FOOTER,
          SECTION_HEIGHTS.FOOTER,
          buildSectionData(SECTION_TYPES.FOOTER, model)
        );
        pages.push(currentPage);

        // New continuation page for closing sections only
        currentPage = createPage(pages.length + 1, false);
        addSection(
          currentPage,
          SECTION_TYPES.HEADER_CONTINUATION,
          SECTION_HEIGHTS.HEADER_CONTINUATION,
          buildSectionData(SECTION_TYPES.HEADER_CONTINUATION, model)
        );
        for (const sec of lastPageFixed.sections) {
          addSection(
            currentPage,
            sec.type,
            sec.height,
            buildSectionData(sec.type, model)
          );
        }
        currentPage.isLastPage = true;
        pages.push(currentPage);
      }
    } else {
      // More items remain — close this page with footer
      addSection(
        currentPage,
        SECTION_TYPES.FOOTER,
        SECTION_HEIGHTS.FOOTER,
        buildSectionData(SECTION_TYPES.FOOTER, model)
      );
      pages.push(currentPage);

      // Start a new continuation page
      currentPage = createPage(pages.length + 1, false);
      addSection(
        currentPage,
        SECTION_TYPES.HEADER_CONTINUATION,
        SECTION_HEIGHTS.HEADER_CONTINUATION,
        buildSectionData(SECTION_TYPES.HEADER_CONTINUATION, model)
      );
      remainingHeight = currentPage.layout.remainingHeight;
    }
  }

  return buildPagedDocument(model, pages);
}

// =================================================================
// Build section data payload
// =================================================================

/**
 * Build the data payload for a given section type.
 *
 * @param {string} type - SECTION_TYPES value
 * @param {Object} model - DocumentModel
 * @returns {Object|undefined} Section data or undefined
 */
function buildSectionData(type, model) {
  switch (type) {
    case SECTION_TYPES.HEADER:
    case SECTION_TYPES.HEADER_CONTINUATION:
      return {
        store: model.store,
        meta: model.meta,
      };

    case SECTION_TYPES.INFO_GRID:
      return {
        customer: model.customer,
        meta: model.meta,
        cashier: model.cashier,
      };

    case SECTION_TYPES.TAX_IDENTIFIERS:
      return {
        taxIdentifiers: model.store.taxIdentifiers,
      };

    case SECTION_TYPES.LEGAL_NOTE:
      return {
        documentTitle: model.meta.documentTitle,
      };

    case SECTION_TYPES.TOTALS:
      return {
        totals: model.totals,
      };

    case SECTION_TYPES.WARRANTY_TERMS:
      return {
        store: model.store,
      };

    case SECTION_TYPES.WARRANTY_ITEMS:
      return {
        items: (model.items || []).filter(
          (item) => item.warranty && item.warranty.hasWarranty
        ),
      };

    case SECTION_TYPES.SIGNATURE_ZONE:
      return {
        date: model.meta.date,
      };

    case SECTION_TYPES.FOOTER:
      return {
        store: model.store,
      };

    default:
      return undefined;
  }
}

// =================================================================
// Build final PagedDocument
// =================================================================

/**
 * Assemble the final PagedDocument from an array of pages.
 * Updates totalPages and pageNumber on each page.
 *
 * @param {Object} model - DocumentModel
 * @param {Array} pages - Array of page objects
 * @returns {Object} PagedDocument
 */
function buildPagedDocument(model, pages) {
  const totalPages = pages.length;

  // Update page numbers and totalPages
  for (let i = 0; i < pages.length; i++) {
    pages[i].pageNumber = i + 1;
  }

  return {
    meta: model.meta,
    store: model.store,
    customer: model.customer,
    cashier: model.cashier,
    totals: model.totals || null,
    totalPages,
    pages,
  };
}

// =================================================================
// Default export
// =================================================================

const PageLayoutEngine = { paginate };
export default PageLayoutEngine;
