/**
 * PageLayoutEngine Unit Tests
 *
 * Tests the deterministic pagination algorithm that splits
 * DocumentModels into independent, fixed-height pages.
 *
 * Coverage:
 *   - Single-page documents (most common case)
 *   - Multi-page documents (10-50+ items)
 *   - Edge cases (0 items, 1 item, 100 items)
 *   - Determinism (same input → same output)
 *   - Height constraints (no page exceeds 277mm)
 *   - Section correctness (header, footer, totals placement)
 *   - Document types (INVOICE vs GUARANTEE)
 */

import { paginate } from "../../lib/document-renderer/core/PageLayoutEngine.js";
import {
  A4,
  SECTION_TYPES,
} from "../../lib/document-renderer/core/constants.js";

// =================================================================
// Test Factories
// =================================================================

/**
 * Create a mock invoice DocumentModel.
 *
 * @param {Object} [overrides]
 * @param {number} [overrides.itemCount=3]
 * @param {boolean} [overrides.hasTVA=true]
 * @param {boolean} [overrides.hasReference=true] - Whether items have reference codes
 * @param {string} [overrides.customerType="PERSON"]
 * @param {boolean} [overrides.showTaxIdentifiers=true]
 * @param {boolean} [overrides.showLegalNote=false]
 * @param {boolean} [overrides.showWarrantyTerms=false]
 * @param {boolean} [overrides.showWarrantyItems=false]
 * @param {string} [overrides.documentTitle="FACTURE"]
 * @returns {Object} DocumentModel
 */
function createMockInvoice(overrides = {}) {
  const {
    itemCount = 3,
    hasTVA = true,
    hasReference = true,
    customerType = "PERSON",
    showTaxIdentifiers = true,
    showLegalNote = false,
    showWarrantyTerms = false,
    showWarrantyItems = false,
    documentTitle = "FACTURE",
  } = overrides;

  const items = Array.from({ length: itemCount }, (_, i) => ({
    reference: hasReference ? `REF-${String(i + 1).padStart(3, "0")}` : null,
    designation: `Product ${i + 1}`,
    quantity: 1,
    unitPriceHT: 1000,
    tvaRate: hasTVA ? 0.2 : 0,
    tvaAmount: hasTVA ? 200 : 0,
    totalPriceHT: 1000,
    totalPriceTTC: hasTVA ? 1200 : 1000,
    warranty: null,
  }));

  const subtotalHT = itemCount * 1000;
  const tvaAmount = hasTVA ? itemCount * 200 : 0;

  return {
    meta: {
      type: "INVOICE",
      documentTitle,
      number: "FAC-2025-000001",
      date: "2025-01-15",
      generatedAt: "2025-01-15T14:00:00Z",
      status: "active",
    },
    store: {
      name: "Test Store",
      address: "123 Rue Test, Casablanca",
      phoneLandline: "+212 522 000 000",
      phoneWhatsApp: "+212 600 000 000",
      email: "test@store.ma",
      taxIdentifiers: {
        ICE: "001234567890123",
        IF: "12345678",
        RC: "12345",
        Patente: "123456",
      },
      footer: {
        mainText: "Merci pour votre confiance",
        warrantyNotice: "Garantie selon conditions",
      },
      logoPath: "/assets/logo/test-logo.png",
    },
    customer: {
      type: customerType,
      name: "Client Test",
      phone: "+212 600 111 111",
      email: null,
      companyName: customerType === "COMPANY" ? "Test Company SARL" : null,
      legalIdentifier: customerType === "COMPANY" ? "RC-123456" : null,
      companyAddress:
        customerType === "COMPANY"
          ? { street: "456 Rue Company", city: "Rabat" }
          : null,
      contactPerson: null,
    },
    cashier: { name: "Cashier 1" },
    items,
    totals: {
      hasTVA,
      subtotalHT,
      tvaRate: hasTVA ? 0.2 : 0,
      tvaAmount,
      totalTTC: subtotalHT + tvaAmount,
      totalAmount: subtotalHT + tvaAmount,
    },
    sections: {
      showTaxIdentifiers,
      showLegalNote,
      showWarrantyTerms,
      showWarrantyItems,
      showSignatureZone: true,
    },
  };
}

/**
 * Create a mock guarantee DocumentModel.
 *
 * @param {Object} [overrides]
 * @param {number} [overrides.itemCount=2]
 * @returns {Object} DocumentModel
 */
function createMockGuarantee(overrides = {}) {
  const { itemCount = 2 } = overrides;

  const warrantyItems = Array.from({ length: itemCount }, (_, i) => ({
    reference: `REF-${String(i + 1).padStart(3, "0")}`,
    designation: `Warranty Product ${i + 1}`,
    quantity: 1,
    warranty: {
      durationMonths: 12,
      startDate: "2025-01-15",
      expirationDate: "2026-01-15",
      serialNumber: `SN-${String(i + 1).padStart(6, "0")}`,
    },
  }));

  return {
    meta: {
      type: "GUARANTEE",
      documentTitle: "BON DE GARANTIE",
      number: "GAR-2025-0001",
      date: "2025-01-15",
      generatedAt: "2025-01-15T14:00:00Z",
      status: "active",
    },
    store: {
      name: "Test Store",
      address: "123 Rue Test",
      footer: {
        mainText: "Merci",
        warrantyNotice: "Garantie valable",
      },
    },
    customer: {
      type: "PERSON",
      name: "Client Test",
      phone: "+212 600 111 111",
    },
    cashier: { name: "Cashier 1" },
    warrantyItems,
    totals: null,
    sections: {
      showTaxIdentifiers: false,
      showLegalNote: false,
      showWarrantyTerms: true,
      showWarrantyItems: false,
      showSignatureZone: true,
    },
  };
}

// =================================================================
// Helper: count section types in a page
// =================================================================

function hasSectionType(page, type) {
  return page.sections.some((s) => s.type === type);
}

function getItemsOnPage(page) {
  const rowSection = page.sections.find(
    (s) => s.type === SECTION_TYPES.ITEMS_TABLE_ROWS
  );
  return rowSection ? rowSection.data.items : [];
}

// =================================================================
// Tests
// =================================================================

describe("PageLayoutEngine", () => {
  // ---------------------------------------------------------------
  // Single Page Documents
  // ---------------------------------------------------------------
  describe("Single page documents", () => {
    test("Invoice with 3 items → 1 page", () => {
      const model = createMockInvoice({ itemCount: 3 });
      const result = paginate(model);

      expect(result.totalPages).toBe(1);
      expect(result.pages[0].isFirstPage).toBe(true);
      expect(result.pages[0].isLastPage).toBe(true);
    });

    test("Invoice with 1 item → 1 page", () => {
      const model = createMockInvoice({ itemCount: 1 });
      const result = paginate(model);

      expect(result.totalPages).toBe(1);
    });

    test("Single page contains all required sections in order", () => {
      const model = createMockInvoice({ itemCount: 3 });
      const result = paginate(model);
      const types = result.pages[0].sections.map((s) => s.type);

      expect(types).toEqual([
        SECTION_TYPES.HEADER,
        SECTION_TYPES.INFO_GRID,
        SECTION_TYPES.TAX_IDENTIFIERS,
        SECTION_TYPES.ITEMS_TABLE_HEADER,
        SECTION_TYPES.ITEMS_TABLE_ROWS,
        SECTION_TYPES.TOTALS,
        SECTION_TYPES.SIGNATURE_ZONE,
        SECTION_TYPES.FOOTER,
      ]);
    });

    test("BON DE VENTE shows LEGAL_NOTE instead of TAX_IDENTIFIERS", () => {
      const model = createMockInvoice({
        itemCount: 3,
        documentTitle: "BON DE VENTE",
        showTaxIdentifiers: false,
        showLegalNote: true,
        hasTVA: false,
      });
      const result = paginate(model);
      const types = result.pages[0].sections.map((s) => s.type);

      expect(types).toContain(SECTION_TYPES.LEGAL_NOTE);
      expect(types).not.toContain(SECTION_TYPES.TAX_IDENTIFIERS);
    });

    test("FACTURE SANS TVA — no tax identifiers if not enabled", () => {
      const model = createMockInvoice({
        itemCount: 3,
        hasTVA: false,
        showTaxIdentifiers: false,
        documentTitle: "FACTURE SANS TVA",
      });
      const result = paginate(model);
      const types = result.pages[0].sections.map((s) => s.type);

      expect(types).not.toContain(SECTION_TYPES.TAX_IDENTIFIERS);
    });

    test("Guarantee with 2 items → 1 page", () => {
      const model = createMockGuarantee({ itemCount: 2 });
      const result = paginate(model);

      expect(result.totalPages).toBe(1);
      const types = result.pages[0].sections.map((s) => s.type);
      expect(types).toContain(SECTION_TYPES.WARRANTY_TERMS);
      expect(types).not.toContain(SECTION_TYPES.TOTALS);
      expect(types).not.toContain(SECTION_TYPES.TAX_IDENTIFIERS);
    });
  });

  // ---------------------------------------------------------------
  // Multi Page Documents
  // ---------------------------------------------------------------
  describe("Multi page documents", () => {
    test("Invoice with 20 items → multiple pages", () => {
      const model = createMockInvoice({ itemCount: 20 });
      const result = paginate(model);

      expect(result.totalPages).toBeGreaterThan(1);
    });

    test("First page has full HEADER, continuation pages have HEADER_CONTINUATION", () => {
      const model = createMockInvoice({ itemCount: 30 });
      const result = paginate(model);

      expect(result.totalPages).toBeGreaterThan(1);

      // First page
      expect(hasSectionType(result.pages[0], SECTION_TYPES.HEADER)).toBe(true);
      expect(
        hasSectionType(result.pages[0], SECTION_TYPES.HEADER_CONTINUATION)
      ).toBe(false);

      // Continuation pages
      for (let i = 1; i < result.pages.length; i++) {
        expect(
          hasSectionType(result.pages[i], SECTION_TYPES.HEADER_CONTINUATION)
        ).toBe(true);
        expect(hasSectionType(result.pages[i], SECTION_TYPES.HEADER)).toBe(
          false
        );
      }
    });

    test("Table header repeats on every page that has items", () => {
      const model = createMockInvoice({ itemCount: 30 });
      const result = paginate(model);

      result.pages.forEach((page) => {
        const hasItems = hasSectionType(page, SECTION_TYPES.ITEMS_TABLE_ROWS);
        const hasTableHeader = hasSectionType(
          page,
          SECTION_TYPES.ITEMS_TABLE_HEADER
        );
        if (hasItems) {
          expect(hasTableHeader).toBe(true);
        }
      });
    });

    test("TOTALS + SIGNATURE only on last page", () => {
      const model = createMockInvoice({ itemCount: 30 });
      const result = paginate(model);

      // Non-last pages should NOT have TOTALS or SIGNATURE_ZONE
      for (let i = 0; i < result.pages.length - 1; i++) {
        expect(hasSectionType(result.pages[i], SECTION_TYPES.TOTALS)).toBe(
          false
        );
        expect(
          hasSectionType(result.pages[i], SECTION_TYPES.SIGNATURE_ZONE)
        ).toBe(false);
      }

      // Last page MUST have TOTALS + SIGNATURE_ZONE
      const lastPage = result.pages[result.pages.length - 1];
      expect(lastPage.isLastPage).toBe(true);
      expect(hasSectionType(lastPage, SECTION_TYPES.TOTALS)).toBe(true);
      expect(hasSectionType(lastPage, SECTION_TYPES.SIGNATURE_ZONE)).toBe(true);
    });

    test("Footer on every page", () => {
      const model = createMockInvoice({ itemCount: 30 });
      const result = paginate(model);

      result.pages.forEach((page) => {
        expect(hasSectionType(page, SECTION_TYPES.FOOTER)).toBe(true);
      });
    });

    test("All items are accounted for across pages", () => {
      const itemCount = 25;
      const model = createMockInvoice({ itemCount });
      const result = paginate(model);

      let totalItemsAcrossPages = 0;
      result.pages.forEach((page) => {
        totalItemsAcrossPages += getItemsOnPage(page).length;
      });

      expect(totalItemsAcrossPages).toBe(itemCount);
    });

    test("Items order is preserved across pages", () => {
      const itemCount = 25;
      const model = createMockInvoice({ itemCount });
      const result = paginate(model);

      const allItems = [];
      result.pages.forEach((page) => {
        allItems.push(...getItemsOnPage(page));
      });

      for (let i = 0; i < itemCount; i++) {
        expect(allItems[i].designation).toBe(`Product ${i + 1}`);
      }
    });

    test("Page numbers are sequential", () => {
      const model = createMockInvoice({ itemCount: 30 });
      const result = paginate(model);

      for (let i = 0; i < result.pages.length; i++) {
        expect(result.pages[i].pageNumber).toBe(i + 1);
      }
    });

    test("Only first page is marked isFirstPage", () => {
      const model = createMockInvoice({ itemCount: 30 });
      const result = paginate(model);

      expect(result.pages[0].isFirstPage).toBe(true);
      for (let i = 1; i < result.pages.length; i++) {
        expect(result.pages[i].isFirstPage).toBe(false);
      }
    });

    test("Only last page is marked isLastPage", () => {
      const model = createMockInvoice({ itemCount: 30 });
      const result = paginate(model);

      const lastIdx = result.pages.length - 1;
      for (let i = 0; i < lastIdx; i++) {
        expect(result.pages[i].isLastPage).toBe(false);
      }
      expect(result.pages[lastIdx].isLastPage).toBe(true);
    });
  });

  // ---------------------------------------------------------------
  // Height Constraints
  // ---------------------------------------------------------------
  describe("Height constraints", () => {
    test.each([1, 3, 5, 8, 10, 15, 20, 30, 50])(
      "Invoice with %i items — no page exceeds 277mm",
      (itemCount) => {
        const model = createMockInvoice({ itemCount });
        const result = paginate(model);

        result.pages.forEach((page) => {
          expect(page.layout.usedHeight).toBeLessThanOrEqual(
            A4.printableHeight
          );
        });
      }
    );

    test.each([1, 2, 5, 10, 20])(
      "Guarantee with %i items — no page exceeds 277mm",
      (itemCount) => {
        const model = createMockGuarantee({ itemCount });
        const result = paginate(model);

        result.pages.forEach((page) => {
          expect(page.layout.usedHeight).toBeLessThanOrEqual(
            A4.printableHeight
          );
        });
      }
    );

    test("COMPANY customer uses taller INFO_GRID", () => {
      const person = createMockInvoice({
        itemCount: 3,
        customerType: "PERSON",
      });
      const company = createMockInvoice({
        itemCount: 3,
        customerType: "COMPANY",
      });

      const personResult = paginate(person);
      const companyResult = paginate(company);

      // Company page uses more height due to taller INFO_GRID
      expect(companyResult.pages[0].layout.usedHeight).toBeGreaterThan(
        personResult.pages[0].layout.usedHeight
      );
    });

    test("TVA invoice uses taller TOTALS section", () => {
      const withTVA = createMockInvoice({ itemCount: 3, hasTVA: true });
      const noTVA = createMockInvoice({ itemCount: 3, hasTVA: false });

      const withTVAResult = paginate(withTVA);
      const noTVAResult = paginate(noTVA);

      expect(withTVAResult.pages[0].layout.usedHeight).toBeGreaterThan(
        noTVAResult.pages[0].layout.usedHeight
      );
    });
  });

  // ---------------------------------------------------------------
  // Reference items (taller rows)
  // ---------------------------------------------------------------
  describe("Reference vs no-reference items", () => {
    test("Items with references use taller rows", () => {
      const withRef = createMockInvoice({
        itemCount: 5,
        hasReference: true,
      });
      const noRef = createMockInvoice({
        itemCount: 5,
        hasReference: false,
      });

      const withRefResult = paginate(withRef);
      const noRefResult = paginate(noRef);

      // Both should be single page with 5 items — with references uses more height
      expect(withRefResult.totalPages).toBe(1);
      expect(noRefResult.totalPages).toBe(1);
      expect(withRefResult.pages[0].layout.usedHeight).toBeGreaterThan(
        noRefResult.pages[0].layout.usedHeight
      );
    });

    test("More items fit without references", () => {
      // With refs: 12mm per row → fewer items per page
      // Without refs: 8mm per row → more items per page
      const withRef = createMockInvoice({
        itemCount: 30,
        hasReference: true,
      });
      const noRef = createMockInvoice({
        itemCount: 30,
        hasReference: false,
      });

      const withRefResult = paginate(withRef);
      const noRefResult = paginate(noRef);

      // No-reference version should need fewer pages (or same)
      expect(noRefResult.totalPages).toBeLessThanOrEqual(
        withRefResult.totalPages
      );
    });
  });

  // ---------------------------------------------------------------
  // Determinism
  // ---------------------------------------------------------------
  describe("Determinism", () => {
    test("Same input → same output (100 iterations)", () => {
      const model = createMockInvoice({ itemCount: 15 });
      const first = paginate(model);

      for (let i = 0; i < 100; i++) {
        const result = paginate(model);
        expect(result.totalPages).toBe(first.totalPages);
        expect(result.pages.length).toBe(first.pages.length);

        for (let p = 0; p < result.pages.length; p++) {
          expect(result.pages[p].layout.usedHeight).toBe(
            first.pages[p].layout.usedHeight
          );
          expect(result.pages[p].sections.length).toBe(
            first.pages[p].sections.length
          );
          expect(getItemsOnPage(result.pages[p]).length).toBe(
            getItemsOnPage(first.pages[p]).length
          );
        }
      }
    });

    test("Guarantee: same input → same output (50 iterations)", () => {
      const model = createMockGuarantee({ itemCount: 10 });
      const first = paginate(model);

      for (let i = 0; i < 50; i++) {
        const result = paginate(model);
        expect(result).toEqual(first);
      }
    });
  });

  // ---------------------------------------------------------------
  // Section Data
  // ---------------------------------------------------------------
  describe("Section data payloads", () => {
    test("HEADER section contains store and meta data", () => {
      const model = createMockInvoice({ itemCount: 3 });
      const result = paginate(model);

      const headerSection = result.pages[0].sections.find(
        (s) => s.type === SECTION_TYPES.HEADER
      );
      expect(headerSection.data.store.name).toBe("Test Store");
      expect(headerSection.data.meta.number).toBe("FAC-2025-000001");
    });

    test("INFO_GRID section contains customer and cashier data", () => {
      const model = createMockInvoice({ itemCount: 3 });
      const result = paginate(model);

      const infoSection = result.pages[0].sections.find(
        (s) => s.type === SECTION_TYPES.INFO_GRID
      );
      expect(infoSection.data.customer.name).toBe("Client Test");
      expect(infoSection.data.cashier.name).toBe("Cashier 1");
    });

    test("TAX_IDENTIFIERS section contains tax data", () => {
      const model = createMockInvoice({
        itemCount: 3,
        showTaxIdentifiers: true,
      });
      const result = paginate(model);

      const taxSection = result.pages[0].sections.find(
        (s) => s.type === SECTION_TYPES.TAX_IDENTIFIERS
      );
      expect(taxSection.data.taxIdentifiers.ICE).toBe("001234567890123");
    });

    test("ITEMS_TABLE_ROWS section contains correct items and indices", () => {
      const model = createMockInvoice({ itemCount: 5 });
      const result = paginate(model);

      const rowsSection = result.pages[0].sections.find(
        (s) => s.type === SECTION_TYPES.ITEMS_TABLE_ROWS
      );
      expect(rowsSection.data.items).toHaveLength(5);
      expect(rowsSection.data.startIndex).toBe(0);
      expect(rowsSection.data.endIndex).toBe(4);
    });

    test("TOTALS section contains totals data", () => {
      const model = createMockInvoice({ itemCount: 3, hasTVA: true });
      const result = paginate(model);

      const totalsSection = result.pages[0].sections.find(
        (s) => s.type === SECTION_TYPES.TOTALS
      );
      expect(totalsSection.data.totals.hasTVA).toBe(true);
      expect(totalsSection.data.totals.subtotalHT).toBe(3000);
      expect(totalsSection.data.totals.tvaAmount).toBe(600);
    });

    test("Multi-page: startIndex/endIndex are correct across pages", () => {
      const model = createMockInvoice({ itemCount: 25 });
      const result = paginate(model);

      let expectedStartIndex = 0;
      result.pages.forEach((page) => {
        const rowsSection = page.sections.find(
          (s) => s.type === SECTION_TYPES.ITEMS_TABLE_ROWS
        );
        if (rowsSection) {
          expect(rowsSection.data.startIndex).toBe(expectedStartIndex);
          expect(rowsSection.data.endIndex).toBe(
            expectedStartIndex + rowsSection.data.items.length - 1
          );
          expectedStartIndex += rowsSection.data.items.length;
        }
      });

      expect(expectedStartIndex).toBe(25);
    });
  });

  // ---------------------------------------------------------------
  // PagedDocument top-level structure
  // ---------------------------------------------------------------
  describe("PagedDocument structure", () => {
    test("Contains meta, store, customer, cashier, totals, totalPages, pages", () => {
      const model = createMockInvoice({ itemCount: 3 });
      const result = paginate(model);

      expect(result).toHaveProperty("meta");
      expect(result).toHaveProperty("store");
      expect(result).toHaveProperty("customer");
      expect(result).toHaveProperty("cashier");
      expect(result).toHaveProperty("totals");
      expect(result).toHaveProperty("totalPages");
      expect(result).toHaveProperty("pages");
      expect(result.meta.type).toBe("INVOICE");
      expect(result.store.name).toBe("Test Store");
    });

    test("Guarantee PagedDocument has null totals", () => {
      const model = createMockGuarantee({ itemCount: 2 });
      const result = paginate(model);

      expect(result.totals).toBeNull();
      expect(result.meta.type).toBe("GUARANTEE");
    });
  });

  // ---------------------------------------------------------------
  // Guarantee-specific tests
  // ---------------------------------------------------------------
  describe("Guarantee documents", () => {
    test("Guarantee has WARRANTY_TERMS on last page", () => {
      const model = createMockGuarantee({ itemCount: 2 });
      const result = paginate(model);
      const lastPage = result.pages[result.pages.length - 1];

      expect(hasSectionType(lastPage, SECTION_TYPES.WARRANTY_TERMS)).toBe(true);
    });

    test("Guarantee does NOT have TOTALS", () => {
      const model = createMockGuarantee({ itemCount: 2 });
      const result = paginate(model);

      result.pages.forEach((page) => {
        expect(hasSectionType(page, SECTION_TYPES.TOTALS)).toBe(false);
      });
    });

    test("Guarantee with many items → multi-page", () => {
      const model = createMockGuarantee({ itemCount: 20 });
      const result = paginate(model);

      expect(result.totalPages).toBeGreaterThan(1);
      // WARRANTY_TERMS only on last page
      const lastPage = result.pages[result.pages.length - 1];
      expect(hasSectionType(lastPage, SECTION_TYPES.WARRANTY_TERMS)).toBe(true);
    });
  });

  // ---------------------------------------------------------------
  // Large documents (stress test)
  // ---------------------------------------------------------------
  describe("Large documents", () => {
    test("50 items — all items accounted for, no overflow", () => {
      const model = createMockInvoice({ itemCount: 50 });
      const result = paginate(model);

      let totalItems = 0;
      result.pages.forEach((page) => {
        totalItems += getItemsOnPage(page).length;
        expect(page.layout.usedHeight).toBeLessThanOrEqual(A4.printableHeight);
      });
      expect(totalItems).toBe(50);
    });

    test("100 items — completes without error", () => {
      const model = createMockInvoice({ itemCount: 100 });
      const result = paginate(model);

      expect(result.totalPages).toBeGreaterThan(3);
      let totalItems = 0;
      result.pages.forEach((page) => {
        totalItems += getItemsOnPage(page).length;
      });
      expect(totalItems).toBe(100);
    });
  });
});
