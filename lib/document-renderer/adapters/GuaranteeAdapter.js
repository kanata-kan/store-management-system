/**
 * Document Renderer — Guarantee Adapter
 *
 * Transforms a Mongoose Guarantee document + StoreSettings into a
 * validated DocumentModel that the Layout Engine can consume.
 *
 * Data flow:
 *   Guarantee (Mongoose) + StoreSettings → GuaranteeAdapter.adapt() → DocumentModel
 *
 * Key differences from InvoiceAdapter:
 *   - No financial data (no prices, no TVA, no totals)
 *   - Uses warrantyItems instead of items
 *   - Always shows warranty terms
 *   - Document type is always GUARANTEE / BON DE GARANTIE
 *
 * @module document-renderer/adapters/GuaranteeAdapter
 */

import { validateDocumentModel } from "../core/DocumentModel.js";
import { getStoreLegalInfo } from "../../utils/storeLegalInfo.js";

/**
 * Adapt a Mongoose Guarantee + StoreSettings into a DocumentModel.
 *
 * @param {Object} guarantee - Populated Mongoose Guarantee document
 * @param {Object} [storeSettings=null] - StoreSettings document (optional)
 * @returns {Object} Validated DocumentModel
 * @throws {ZodError} If the adapted data fails validation
 */
export function adapt(guarantee, storeSettings = null) {
  const storeLegalInfo = getStoreLegalInfo(storeSettings);

  const model = {
    // --- Meta ---
    meta: {
      type: "GUARANTEE",
      documentTitle: "BON DE GARANTIE",
      number: guarantee.guaranteeNumber,
      date: toISODate(guarantee.createdAt),
      generatedAt: new Date().toISOString(),
      status: guarantee.status || "active",
    },

    // --- Store ---
    store: {
      name: storeLegalInfo.storeName,
      address: storeLegalInfo.address || null,
      phoneLandline: storeLegalInfo.phoneLandline || null,
      phoneWhatsApp: storeLegalInfo.phoneWhatsApp || null,
      email: storeLegalInfo.email || null,
      taxIdentifiers: null,
      footer: {
        mainText: storeLegalInfo.invoice?.footerText || null,
        warrantyNotice: storeLegalInfo.invoice?.warrantyNotice || null,
      },
      logoPath: storeLegalInfo.logoPath || null,
    },

    // --- Customer ---
    customer: adaptCustomer(guarantee.customer),

    // --- Cashier ---
    cashier: {
      name: guarantee.cashier?.name || null,
    },

    // --- Warranty Items (no financial data) ---
    warrantyItems: (guarantee.items || []).map(adaptGuaranteeItem),

    // --- Totals (none for guarantee) ---
    totals: null,

    // --- Section visibility ---
    sections: {
      showTaxIdentifiers: false,
      showLegalNote: false,
      showWarrantyTerms: true,
      showWarrantyItems: false,
      showSignatureZone: true,
    },
  };

  return validateDocumentModel(model);
}

// =================================================================
// Internal helpers
// =================================================================

/**
 * Adapt a single guarantee item from Mongoose shape to DocumentModel shape.
 *
 * @param {Object} item - Mongoose guaranteeItemSchema subdocument
 * @returns {Object} Flat warranty item for DocumentModel
 */
function adaptGuaranteeItem(item) {
  const snapshot = item.productSnapshot || {};

  return {
    reference: snapshot.reference || null,
    designation: snapshot.designation || snapshot.name || "N/A",
    quantity: item.quantity || 1,
    warranty: {
      hasWarranty: true,
      durationMonths: item.warranty?.durationMonths || 12,
      startDate: toISODate(item.warranty?.startDate),
      expirationDate: toISODate(item.warranty?.expirationDate),
      serialNumber: item.warranty?.serialNumber || null,
    },
  };
}

/**
 * Adapt customer data from Mongoose shape.
 *
 * @param {Object} [customer] - Guarantee.customer subdocument
 * @returns {Object} Customer for DocumentModel
 */
function adaptCustomer(customer) {
  if (!customer) {
    return { type: "PERSON", name: null, phone: null };
  }

  const type = customer.type || "PERSON";

  return {
    type,
    name: customer.name || null,
    phone: customer.phone || null,
    email: customer.email || null,
    companyName: type === "COMPANY" ? customer.companyName || null : null,
    legalIdentifier:
      type === "COMPANY" ? customer.legalIdentifier || null : null,
    companyAddress:
      type === "COMPANY" && customer.companyAddress
        ? {
            street: customer.companyAddress.street || null,
            city: customer.companyAddress.city || null,
            postalCode: customer.companyAddress.postalCode || null,
            country: customer.companyAddress.country || null,
          }
        : null,
    contactPerson:
      type === "COMPANY" && customer.contactPerson
        ? {
            name: customer.contactPerson.name || null,
            phone: customer.contactPerson.phone || null,
            email: customer.contactPerson.email || null,
          }
        : null,
  };
}

/**
 * Safely convert a date value to ISO date string.
 *
 * @param {Date|string|null} value
 * @returns {string} ISO date string or empty string
 */
function toISODate(value) {
  if (!value) return "";
  try {
    const d = new Date(value);
    if (isNaN(d.getTime())) return "";
    return d.toISOString();
  } catch {
    return "";
  }
}

const GuaranteeAdapter = { adapt };
export default GuaranteeAdapter;
