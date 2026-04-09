/**
 * VAT Customer Validator
 * 
 * Phase 2: Validation helper for customer data when VAT is enabled.
 * 
 * This module provides centralized validation logic for customer data
 * when creating VAT invoices (tvaRate > 0 and documentType === "INVOICE").
 * 
 * Validation Rules:
 * - If tvaRate > 0 AND documentType === "INVOICE":
 *   - COMPANY: Requires companyName, legalIdentifier, companyAddress (street, city, country)
 *   - PERSON: Requires name
 * - If tvaRate = 0: No validation (backward compatibility)
 */

import { createError } from "./errorFactory.js";

/**
 * Validate customer data for VAT invoice
 * 
 * @param {Object} customer - Customer data object
 * @param {number} tvaRate - TVA rate (0 = no VAT, > 0 = VAT enabled)
 * @param {string} documentType - Document type: "RECEIPT" | "INVOICE"
 * @throws {Error} Business validation error if customer data is invalid
 */
export function validateCustomerForVATInvoice(customer, tvaRate, documentType) {
  // If TVA is disabled (tvaRate = 0), no validation required
  // This preserves backward compatibility
  if (tvaRate === 0 || tvaRate == null) {
    return; // No validation needed
  }

  // If document type is not INVOICE, no validation required
  if (documentType !== "INVOICE") {
    return; // No validation needed
  }

  // If TVA is enabled AND document type is INVOICE, validation is required
  if (tvaRate > 0 && documentType === "INVOICE") {
    // Customer must be provided
    if (!customer || typeof customer !== "object") {
      throw createError(
        "Les informations client sont requises pour les factures avec TVA",
        "VAT_CUSTOMER_REQUIRED",
        400,
        { field: "customer" }
      );
    }

    // Customer type must be specified
    const customerType = customer.type;
    if (!customerType) {
      throw createError(
        "Le type de client est requis pour les factures avec TVA",
        "VAT_CUSTOMER_TYPE_REQUIRED",
        400,
        { field: "customer.type" }
      );
    }

    // Validate based on customer type
    if (customerType === "COMPANY") {
      validateCompanyCustomer(customer);
    } else if (customerType === "PERSON") {
      validatePersonCustomer(customer);
    } else {
      // Invalid customer type
      throw createError(
        `Type de client invalide: ${customerType}. Doit être "PERSON" ou "COMPANY"`,
        "VAT_INVALID_CUSTOMER_TYPE",
        400,
        { field: "customer.type" }
      );
    }
  }
}

/**
 * Validate company customer data
 * 
 * @param {Object} customer - Company customer data
 * @throws {Error} Business validation error if company data is invalid
 */
function validateCompanyCustomer(customer) {
  // Company name is required
  if (!customer.companyName || typeof customer.companyName !== "string" || customer.companyName.trim().length === 0) {
    throw createError(
      "Le nom de l'entreprise est requis pour les factures entreprise avec TVA",
      "VAT_COMPANY_NAME_REQUIRED",
      400,
      { field: "customer.companyName" }
    );
  }

  // Legal identifier is required
  if (!customer.legalIdentifier || typeof customer.legalIdentifier !== "string" || customer.legalIdentifier.trim().length === 0) {
    throw createError(
      "L'identifiant légal (ICE/VAT ID/RC) est requis pour les factures entreprise avec TVA",
      "VAT_LEGAL_IDENTIFIER_REQUIRED",
      400,
      { field: "customer.legalIdentifier" }
    );
  }

  // Company address is required
  if (!customer.companyAddress || typeof customer.companyAddress !== "object") {
    throw createError(
      "L'adresse de l'entreprise est requise pour les factures entreprise avec TVA",
      "VAT_COMPANY_ADDRESS_REQUIRED",
      400,
      { field: "customer.companyAddress" }
    );
  }

  // Street is required
  if (!customer.companyAddress.street || typeof customer.companyAddress.street !== "string" || customer.companyAddress.street.trim().length === 0) {
    throw createError(
      "La rue de l'adresse entreprise est requise pour les factures entreprise avec TVA",
      "VAT_COMPANY_ADDRESS_STREET_REQUIRED",
      400,
      { field: "customer.companyAddress.street" }
    );
  }

  // City is required
  if (!customer.companyAddress.city || typeof customer.companyAddress.city !== "string" || customer.companyAddress.city.trim().length === 0) {
    throw createError(
      "La ville de l'adresse entreprise est requise pour les factures entreprise avec TVA",
      "VAT_COMPANY_ADDRESS_CITY_REQUIRED",
      400,
      { field: "customer.companyAddress.city" }
    );
  }

  // Country is required
  if (!customer.companyAddress.country || typeof customer.companyAddress.country !== "string" || customer.companyAddress.country.trim().length === 0) {
    throw createError(
      "Le pays de l'adresse entreprise est requis pour les factures entreprise avec TVA",
      "VAT_COMPANY_ADDRESS_COUNTRY_REQUIRED",
      400,
      { field: "customer.companyAddress.country" }
    );
  }

  // Postal code is optional (not required by law in all countries)
  // Contact person is optional (not required by law)
}

/**
 * Validate person customer data
 * 
 * @param {Object} customer - Person customer data
 * @throws {Error} Business validation error if person data is invalid
 */
function validatePersonCustomer(customer) {
  // Name is required
  if (!customer.name || typeof customer.name !== "string" || customer.name.trim().length === 0) {
    throw createError(
      "Le nom du client est requis pour les factures individuelles avec TVA",
      "VAT_PERSON_NAME_REQUIRED",
      400,
      { field: "customer.name" }
    );
  }

  // Phone and email are optional (not required by law)
}

