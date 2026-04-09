/**
 * Document Renderer — Invoice Adapter
 *
 * Transforms a Mongoose Invoice document + StoreSettings into a
 * validated DocumentModel that the Layout Engine can consume.
 *
 * Data flow:
 *   Invoice (Mongoose) + StoreSettings → InvoiceAdapter.adapt() → DocumentModel
 *
 * This adapter handles:
 *   - Mapping productSnapshot.* to flat item fields
 *   - Deprecated field fallbacks (unitPrice → unitPriceHT)
 *   - Customer type detection (PERSON vs COMPANY)
 *   - Section visibility logic (tax identifiers, legal note, warranty)
 *   - Date formatting to ISO strings
 *
 * @module document-renderer/adapters/InvoiceAdapter
 */

import { validateDocumentModel } from "../core/DocumentModel.js";
import { getStoreLegalInfo, hasCompleteTaxIdentifiers } from "../../utils/storeLegalInfo.js";

/**
 * Adapt a Mongoose Invoice + StoreSettings into a DocumentModel.
 *
 * @param {Object} invoice - Populated Mongoose Invoice document
 * @param {Object} [storeSettings=null] - StoreSettings document (optional)
 * @returns {Object} Validated DocumentModel
 * @throws {ZodError} If the adapted data fails validation
 */
export function adapt(invoice, storeSettings = null) {
  const storeLegalInfo = getStoreLegalInfo(storeSettings);

  const hasTVA = (invoice.tvaAmount || 0) > 0;
  const documentTitle = invoice.documentTitle || "FACTURE";
  const isReceipt = documentTitle === "BON DE VENTE";
  const showTaxIdentifiers =
    (documentTitle === "FACTURE" || documentTitle === "FACTURE SANS TVA") &&
    hasCompleteTaxIdentifiers(storeSettings);

  const model = {
    // --- Meta ---
    meta: {
      type: "INVOICE",
      documentTitle,
      number: invoice.invoiceNumber,
      date: toISODate(invoice.createdAt),
      generatedAt: new Date().toISOString(),
      status: invoice.status || "active",
    },

    // --- Store ---
    store: {
      name: storeLegalInfo.storeName,
      address: storeLegalInfo.address || null,
      phoneLandline: storeLegalInfo.phoneLandline || null,
      phoneWhatsApp: storeLegalInfo.phoneWhatsApp || null,
      email: storeLegalInfo.email || null,
      taxIdentifiers: storeLegalInfo.taxIdentifiers || null,
      footer: {
        mainText: storeLegalInfo.invoice?.footerText || null,
        warrantyNotice: storeLegalInfo.invoice?.warrantyNotice || null,
      },
      logoPath: storeLegalInfo.logoPath || null,
    },

    // --- Customer ---
    customer: adaptCustomer(invoice.customer),

    // --- Cashier ---
    cashier: {
      name: invoice.cashier?.name || null,
    },

    // --- Items ---
    items: (invoice.items || []).map(adaptInvoiceItem),

    // --- Totals ---
    totals: {
      hasTVA,
      subtotalHT: invoice.subtotal || 0,
      tvaRate: invoice.items?.[0]?.tvaRate || 0,
      tvaAmount: invoice.tvaAmount || 0,
      totalTTC: hasTVA ? invoice.totalAmount : invoice.subtotal || 0,
      totalAmount: invoice.totalAmount || 0,
    },

    // --- Section visibility ---
    sections: {
      showTaxIdentifiers,
      showLegalNote: isReceipt,
      showWarrantyTerms: false,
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
 * Adapt a single invoice item from Mongoose shape to DocumentModel shape.
 *
 * Handles:
 *   - productSnapshot.reference → reference
 *   - productSnapshot.designation / name → designation
 *   - Deprecated unitPrice fallback
 *
 * @param {Object} item - Mongoose invoiceItemSchema subdocument
 * @returns {Object} Flat item for DocumentModel
 */
function adaptInvoiceItem(item) {
  const snapshot = item.productSnapshot || {};

  return {
    reference: snapshot.reference || null,
    designation: snapshot.designation || snapshot.name || "N/A",
    quantity: item.quantity || 1,
    unitPriceHT: item.unitPriceHT || item.unitPrice || 0,
    tvaRate: item.tvaRate || 0,
    tvaAmount: item.tvaAmount || 0,
    totalPriceHT: item.totalPriceHT || item.totalPrice || 0,
    totalPriceTTC: item.totalPriceTTC || item.totalPrice || 0,
    warranty: item.warranty?.hasWarranty
      ? {
          hasWarranty: true,
          durationMonths: item.warranty.durationMonths || null,
          startDate: toISODate(item.warranty.startDate),
          expirationDate: toISODate(item.warranty.expirationDate),
          serialNumber: item.warranty.serialNumber || null,
        }
      : null,
  };
}

/**
 * Adapt customer data from Mongoose shape.
 *
 * @param {Object} [customer] - Invoice.customer subdocument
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
    companyName: type === "COMPANY" ? (customer.companyName || null) : null,
    legalIdentifier: type === "COMPANY" ? (customer.legalIdentifier || null) : null,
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
 * Safely convert a date value to ISO date string (YYYY-MM-DD).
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

const InvoiceAdapter = { adapt };
export default InvoiceAdapter;
