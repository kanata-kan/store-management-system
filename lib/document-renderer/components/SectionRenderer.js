/**
 * Document Renderer — Section Renderer (v3 Professional)
 *
 * Renders individual page sections into HTML strings.
 * Each function corresponds to a SECTION_TYPE from constants.js.
 *
 * Pure functions: (data, context) → HTML string
 * Designed for SSR output consumed by Puppeteer/Electron/Browser.
 *
 * @module document-renderer/components/SectionRenderer
 */

import { SECTION_TYPES } from "../core/constants.js";
import { formatCurrency } from "../../utils/currencyConfig.js";
import { formatDateOnly } from "../../utils/dateFormatters.js";

/**
 * Escape HTML special characters to prevent XSS.
 * @param {string} text
 * @returns {string}
 */
function esc(text) {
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

/**
 * Render a section by its type.
 *
 * @param {Object} section - { type, data }
 * @param {Object} context - { pageNumber, totalPages, pagedDocument }
 * @returns {string} HTML string
 */
export function renderSection(section, context) {
  switch (section.type) {
    case SECTION_TYPES.HEADER:
      return renderHeader(section.data);
    case SECTION_TYPES.HEADER_CONTINUATION:
      return renderHeaderContinuation(section.data);
    case SECTION_TYPES.INFO_GRID:
      return renderInfoGrid(section.data);
    case SECTION_TYPES.TAX_IDENTIFIERS:
      return renderTaxIdentifiers(section.data);
    case SECTION_TYPES.LEGAL_NOTE:
      return renderLegalNote(section.data);
    case SECTION_TYPES.ITEMS_TABLE_HEADER:
      return renderItemsTableHeader(section.data);
    case SECTION_TYPES.ITEMS_TABLE_ROWS:
      return renderItemsTableRows(section.data);
    case SECTION_TYPES.TOTALS:
      return renderTotals(section.data);
    case SECTION_TYPES.WARRANTY_TERMS:
      return renderWarrantyTerms(section.data);
    case SECTION_TYPES.WARRANTY_ITEMS:
      return renderWarrantyItems(section.data);
    case SECTION_TYPES.SIGNATURE_ZONE:
      return renderSignatureZone(section.data);
    case SECTION_TYPES.FOOTER:
      return renderFooter(section.data, context);
    default:
      return `<!-- Unknown section: ${esc(section.type)} -->`;
  }
}

// =================================================================
// Section Renderers — Professional Layout
// =================================================================

function renderHeader(data) {
  const { store, meta } = data;
  const phone = store.phoneLandline || store.phoneWhatsApp || "";

  const logoHTML = store.logoPath
    ? `<img class="header-logo" src="${esc(store.logoPath)}" alt="${esc(store.name)}" />`
    : "";

  const emailLine = store.email
    ? `<div class="company-detail-line"><span class="icon">✉</span> ${esc(store.email)}</div>`
    : "";

  return `
    <header class="doc-header">
      <div class="header-left">
        ${logoHTML}
        <div class="company-info">
          <div class="company-name">${esc(store.name)}</div>
          <div class="company-detail-line"><span class="icon">📍</span> ${esc(store.address)}</div>
          <div class="company-detail-line"><span class="icon">📞</span> ${esc(phone)}</div>
          ${emailLine}
        </div>
      </div>
      <div class="header-right">
        <div class="doc-type-badge">${esc(meta.documentTitle)}</div>
        <div class="doc-number-badge">${esc(meta.number)}</div>
      </div>
    </header>
  `;
}

function renderHeaderContinuation(data) {
  // Render the exact same full professional header as page 1
  return renderHeader(data);
}

function renderInfoGrid(data) {
  const { customer, meta, cashier } = data;
  const isGuarantee = meta.type === "GUARANTEE";

  const customerCard =
    customer.type === "COMPANY"
      ? renderCompanyCard(customer)
      : renderPersonCard(customer);

  return `
    <section class="info-grid">
      ${customerCard}
      <div class="info-card">
        <div class="info-card-title">Détails ${isGuarantee ? "Garantie" : "Document"}</div>
        <div class="info-row">
          <span class="info-label">Date</span>
          <span class="info-value">${esc(formatDateOnly(meta.date))}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Caissier</span>
          <span class="info-value">${esc(cashier.name || "N/A")}</span>
        </div>
      </div>
    </section>
  `;
}

function renderCompanyCard(customer) {
  let rows = "";
  rows += `<div class="info-row"><span class="info-label">Société</span><span class="info-value-bold">${esc(customer.companyName || "-")}</span></div>`;
  rows += `<div class="info-row"><span class="info-label">IF</span><span class="info-value">${esc(customer.legalIdentifier || "-")}</span></div>`;

  if (customer.companyAddress) {
    const parts = [];
    if (customer.companyAddress.street)
      parts.push(esc(customer.companyAddress.street));
    if (customer.companyAddress.city)
      parts.push(esc(customer.companyAddress.city));
    if (customer.companyAddress.postalCode)
      parts.push(esc(customer.companyAddress.postalCode));
    if (parts.length > 0) {
      rows += `<div class="info-row"><span class="info-label">Adresse</span><span class="info-value">${parts.join(", ")}</span></div>`;
    }
  }

  if (customer.contactPerson) {
    if (customer.contactPerson.name) {
      rows += `<div class="info-row"><span class="info-label">Contact</span><span class="info-value">${esc(customer.contactPerson.name)}</span></div>`;
    }
    if (customer.contactPerson.phone) {
      rows += `<div class="info-row"><span class="info-label">Tél</span><span class="info-value">${esc(customer.contactPerson.phone)}</span></div>`;
    }
  }

  return `
    <div class="info-card">
      <div class="info-card-title">Client — Société</div>
      ${rows}
    </div>
  `;
}

function renderPersonCard(customer) {
  let rows = "";
  rows += `<div class="info-row"><span class="info-label">Nom</span><span class="info-value-bold">${esc(customer.name || "-")}</span></div>`;
  if (customer.phone) {
    rows += `<div class="info-row"><span class="info-label">Tél</span><span class="info-value">${esc(customer.phone)}</span></div>`;
  }
  if (customer.email) {
    rows += `<div class="info-row"><span class="info-label">Email</span><span class="info-value">${esc(customer.email)}</span></div>`;
  }

  return `
    <div class="info-card">
      <div class="info-card-title">Client</div>
      ${rows}
    </div>
  `;
}

function renderTaxIdentifiers(data) {
  const tax = data.taxIdentifiers;
  if (!tax) return "";

  const items = [];
  if (tax.ICE)
    items.push(
      `<div class="tax-item"><span class="tax-item-label">ICE</span> <span class="tax-item-value">${esc(tax.ICE)}</span></div>`
    );
  if (tax.IF)
    items.push(
      `<div class="tax-item"><span class="tax-item-label">IF</span> <span class="tax-item-value">${esc(tax.IF)}</span></div>`
    );
  if (tax.RC)
    items.push(
      `<div class="tax-item"><span class="tax-item-label">RC</span> <span class="tax-item-value">${esc(tax.RC)}</span></div>`
    );
  if (tax.Patente)
    items.push(
      `<div class="tax-item"><span class="tax-item-label">Patente</span> <span class="tax-item-value">${esc(tax.Patente)}</span></div>`
    );

  if (items.length === 0) return "";

  return `
    <div class="tax-identifiers-section">
      <div class="tax-identifiers-title">Identifiants Fiscaux</div>
      <div class="tax-identifiers-grid">
        ${items.join("")}
      </div>
    </div>
  `;
}

function renderLegalNote() {
  return `
    <div class="legal-note-section">
      <div class="legal-note-text">
        Ce document ne constitue pas une facture fiscale — وثيقة غير ضريبية
      </div>
    </div>
  `;
}

function renderItemsTableHeader(data) {
  const hasTVA = data?.hasTVA || false;
  const isGuarantee = data?.isGuarantee || false;
  const startIdx = data?.startIndex ?? 0;
  const endIdx = data?.endIndex ?? 0;
  const total = data?.totalItems ?? 0;

  // Show page index badge only on multi-page documents
  const isMultiPage = total > 0 && endIdx - startIdx + 1 < total;
  const indexBadge = isMultiPage
    ? `<span class="items-page-index">Articles ${startIdx + 1}-${endIdx + 1} / ${total}</span>`
    : "";

  const layoutClass = isGuarantee
    ? "items-header guarantee-layout"
    : "items-header";

  if (isGuarantee) {
    return `
    <div class="${layoutClass}">
      <div class="items-header-cell">Désignation ${indexBadge}</div>
      <div class="items-header-cell text-center">Qté</div>
      <div class="items-header-cell text-center">N° Série</div>
      <div class="items-header-cell text-center">Garantie</div>
    </div>
    `;
  }

  return `
    <div class="${layoutClass}">
      <div class="items-header-cell">Désignation ${indexBadge}</div>
      <div class="items-header-cell text-center">Qté</div>
      <div class="items-header-cell text-right">${hasTVA ? "P.U. HT" : "Prix Unit."}</div>
      <div class="items-header-cell text-right">${hasTVA ? "Total HT" : "Total"}</div>
      <div class="items-header-cell text-center">Garantie</div>
    </div>
  `;
}

function renderItemsTableRows(data) {
  const items = data?.items || [];
  const isGuarantee = data?.isGuarantee || false;

  const rows = items.map((item) => {
    const refHTML = item.reference
      ? `<span class="product-reference">${esc(item.reference)}</span>`
      : "";
    const desigHTML = `<span class="product-designation">${esc(item.designation)}</span>`;

    let warrantyBadge;
    if (item.warranty?.hasWarranty) {
      const dur = item.warranty.durationMonths;
      let text = dur ? `${dur}m` : "Oui";
      if (item.warranty.expirationDate) {
        text += ` · ${esc(formatDateOnly(item.warranty.expirationDate))}`;
      }
      warrantyBadge = `<span class="warranty-badge">${text}</span>`;
    } else {
      warrantyBadge = `<span class="warranty-badge no-warranty">—</span>`;
    }

    const rowClass = isGuarantee ? "item-row guarantee-layout" : "item-row";

    if (isGuarantee) {
      const serial = item.warranty?.serialNumber
        ? `<span class="serial-badge">${esc(item.warranty.serialNumber)}</span>`
        : `<span class="serial-badge no-serial">—</span>`;

      return `
      <div class="${rowClass}">
        <div class="item-cell">${refHTML}${desigHTML}</div>
        <div class="item-cell text-center">${item.quantity}</div>
        <div class="item-cell text-center">${serial}</div>
        <div class="item-cell text-center">${warrantyBadge}</div>
      </div>
      `;
    }

    return `
      <div class="${rowClass}">
        <div class="item-cell">${refHTML}${desigHTML}</div>
        <div class="item-cell text-center">${item.quantity}</div>
        <div class="item-cell text-right">${formatCurrency(item.unitPriceHT || 0)}</div>
        <div class="item-cell text-right">${formatCurrency(item.totalPriceHT || 0)}</div>
        <div class="item-cell text-center">${warrantyBadge}</div>
      </div>
    `;
  });

  return `<div class="items-grid">${rows.join("")}</div>`;
}

function renderTotals(data) {
  const totals = data?.totals;
  if (!totals) return "";

  const hasTVA = totals.hasTVA;
  const cssClass = hasTVA ? "totals-section with-tva" : "totals-section";

  let rows = "";
  if (hasTVA) {
    const tvaPercent = totals.tvaRate ? (totals.tvaRate * 100).toFixed(0) : "0";
    rows = `
      <div class="totals-row">
        <span class="totals-label">Sous-total HT</span>
        <span class="totals-value">${formatCurrency(totals.subtotalHT)}</span>
      </div>
      <div class="totals-row">
        <span class="totals-label">TVA (${tvaPercent}%)</span>
        <span class="totals-value">${formatCurrency(totals.tvaAmount)}</span>
      </div>
      <div class="totals-row-grand">
        <span class="totals-label">TOTAL TTC</span>
        <span class="totals-value">${formatCurrency(totals.totalTTC)}</span>
      </div>
    `;
  } else {
    rows = `
      <div class="totals-row-grand">
        <span class="totals-label">TOTAL</span>
        <span class="totals-value">${formatCurrency(totals.totalAmount)}</span>
      </div>
    `;
  }

  return `
    <section class="${cssClass}">
      <div class="totals-table">
        ${rows}
      </div>
    </section>
  `;
}

function renderWarrantyTerms() {
  return `
    <section class="warranty-section">
      <div class="warranty-section-title">Conditions de Garantie / شروط الضمان</div>
      <div class="warranty-conditions">
        <div class="warranty-conditions-title">Termes et Conditions / الشروط والأحكام</div>
        <div class="warranty-conditions-bilingual">
          <div class="warranty-text-fr">
            <strong>Conditions de garantie :</strong><br/>
            1. La garantie est valable uniquement sur présentation de ce document.<br/>
            2. La garantie couvre les défauts de fabrication uniquement.<br/>
            3. La garantie ne couvre pas les dommages causés par une mauvaise utilisation, négligence, ou accident.<br/>
            4. Les réparations ou modifications non autorisées annulent la garantie.<br/>
            5. Les consommables et accessoires ne sont pas couverts par la garantie.
          </div>
          <div class="warranty-text-ar">
            <strong>:شروط الضمان</strong><br/>
            1. الضمان صالح فقط عند تقديم هذه الوثيقة.<br/>
            2. يغطي الضمان عيوب التصنيع فقط.<br/>
            3. لا يغطي الضمان الأضرار الناتجة عن سوء الاستخدام أو الإهمال أو الحوادث.<br/>
            4. أي إصلاح أو تعديل غير مصرح به يلغي الضمان.<br/>
            5. المواد الاستهلاكية والإكسسوارات غير مشمولة بالضمان.
          </div>
        </div>
      </div>
    </section>
  `;
}

function renderWarrantyItems(data) {
  const items = data?.items || [];
  if (items.length === 0) return "";

  const cards = items.map((item) => {
    const w = item.warranty || {};
    const details = [];

    if (w.durationMonths) details.push(`<span>${w.durationMonths} mois</span>`);
    if (w.startDate)
      details.push(`<span>Début: ${esc(formatDateOnly(w.startDate))}</span>`);
    if (w.expirationDate)
      details.push(
        `<span>Fin: ${esc(formatDateOnly(w.expirationDate))}</span>`
      );
    if (w.serialNumber)
      details.push(
        `<span class="serial-number">S/N: ${esc(w.serialNumber)}</span>`
      );

    return `
      <div class="warranty-item">
        <div class="warranty-item-name">${esc(item.designation)}</div>
        <div class="warranty-details">${details.join("")}</div>
      </div>
    `;
  });

  return `
    <section class="warranty-section">
      <div class="warranty-section-title">Détails de Garantie</div>
      <div class="warranty-items-grid">
        ${cards.join("")}
      </div>
    </section>
  `;
}

function renderSignatureZone(data) {
  const date = data?.date ? formatDateOnly(data.date) : "";

  return `
    <section class="signature-zone">
      <div class="signature-box">
        <div class="signature-label">Cachet &amp; Signature Vendeur</div>
        <div class="signature-line">
          <span class="signature-placeholder">Tampon du magasin</span>
        </div>
        <div class="signature-date">Date : ${esc(date)}</div>
      </div>
      <div class="signature-box">
        <div class="signature-label">Signature Client</div>
        <div class="signature-line">
          <span class="signature-placeholder">Lu et approuvé</span>
        </div>
        <div class="signature-date">Bon pour accord</div>
      </div>
    </section>
  `;
}

function renderFooter(data, context) {
  const store = data?.store || {};
  const mainText = store.footer?.mainText || "Merci pour votre confiance.";
  const warrantyNotice = store.footer?.warrantyNotice || "";

  const generatedDate = new Date().toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const pageInfo =
    context.totalPages > 1
      ? ` · Page ${context.pageNumber}/${context.totalPages}`
      : "";

  const noticeText = warrantyNotice ? `${esc(warrantyNotice)} · ` : "";

  return `
    <footer class="doc-footer">
      <div class="footer-main">${esc(mainText)}</div>
      <div class="footer-sub">${noticeText}Généré le ${generatedDate}${pageInfo}</div>
    </footer>
  `;
}
