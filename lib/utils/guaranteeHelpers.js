/**
 * Guarantee PDF Helpers
 *
 * Helper functions for rendering guarantee/warranty HTML templates.
 * Uses EXACTLY the same visual identity as invoice (header, footer, colors, fonts).
 *
 * ARCHITECTURAL DECISION:
 * - Same header design (35mm fixed)
 * - Same footer design (15mm fixed)
 * - Same colors, fonts, borders
 * - NO financial data (prices, TVA, totals)
 * - ONLY warranty-related information
 */

import { formatDateOnly } from "./dateFormatters.js";
import { getStoreLegalInfo } from "./storeLegalInfo.js";

/**
 * Escape HTML special characters to prevent XSS
 * @param {string} text - Text to escape
 * @returns {string} Escaped text
 */
function escapeHtml(text) {
  if (!text) return "";
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Guarantee HTML template - PROFESSIONAL PRINT DOCUMENT
 * Uses EXACTLY the same visual identity as invoice
 *
 * DOCUMENT STRUCTURE:
 * ┌─────────────────────────────────────┐
 * │ HEADER (fixed: 35mm)               │
 * │ - Company info + Guarantee badge   │
 * ├─────────────────────────────────────┤
 * │ INFO GRID (min: 25mm)              │
 * │ - Customer + Guarantee details     │
 * ├─────────────────────────────────────┤
 * │ WARRANTY ITEMS (flexible)          │
 * │ - Products with warranty info      │
 * ├─────────────────────────────────────┤
 * │ WARRANTY CONDITIONS (flexible)     │
 * │ - Bilingual FR/AR conditions       │
 * ├─────────────────────────────────────┤
 * │ SIGNATURE ZONE (fixed: 28mm)       │
 * ├─────────────────────────────────────┤
 * │ FOOTER (fixed: 15mm)               │
 * └─────────────────────────────────────┘
 */
const GUARANTEE_HTML_TEMPLATE = `<!DOCTYPE html>
<html lang="fr" dir="ltr">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Bon de Garantie {{guaranteeNumber}}</title>
  <style>
    /* =================================================================
       CSS RESET - Print Document Foundation
       ================================================================= */
    *, *::before, *::after {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }

    /* =================================================================
       A4 PAGE CONFIGURATION
       A4 = 210mm × 297mm
       Printable area with 10mm margins = 190mm × 277mm
       ================================================================= */
    @page {
      size: A4 portrait;
      margin: 10mm 10mm 10mm 10mm;
    }

    html {
      font-size: 10pt;
    }

    body {
      font-family: 'Segoe UI', 'Helvetica Neue', Arial, sans-serif;
      font-size: 10pt;
      line-height: 1.3;
      color: #1a1a1a;
      background: #ffffff;
      width: 190mm;
      min-height: 277mm;
      margin: 0 auto;
      padding: 0;
    }

    /* =================================================================
       DOCUMENT CONTAINER - Flexbox for smart space distribution
       ================================================================= */
    .guarantee-document {
      display: flex;
      flex-direction: column;
      min-height: auto;
      background: #ffffff;
    }

    /* =================================================================
       HEADER SECTION - EXACTLY 35mm (same as invoice)
       ================================================================= */
    .guarantee-header {
      height: 28mm;
      min-height: 28mm;
      max-height: 28mm;
      background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%);
      padding: 2mm 4mm;
      display: grid;
      grid-template-columns: 1fr auto;
      gap: 2mm;
      align-items: center;
      border-bottom: 0.8mm solid #fbbf24;
      color: #ffffff;
    }

    .company-info {
      display: flex;
      flex-direction: column;
      gap: 1mm;
    }

    .company-name {
      font-size: 12pt;
      font-weight: 700;
      color: #ffffff;
      letter-spacing: 0.2pt;
    }

    .company-details {
      font-size: 8pt;
      color: #e0e7ff;
      line-height: 1.2;
    }

    .company-details p {
      margin: 0.2mm 0;
    }

    .guarantee-badge {
      text-align: right;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 2mm;
    }

    .document-type-label {
      font-size: 9pt;
      font-weight: 600;
      color: #bfdbfe;
      text-transform: uppercase;
      letter-spacing: 0.5pt;
    }

    .guarantee-title {
      font-size: 10pt;
      font-weight: 700;
      color: #fbbf24;
      text-transform: uppercase;
      letter-spacing: 0.3pt;
    }

    .guarantee-number {
      font-size: 9pt;
      font-weight: 700;
      color: #ffffff;
      background: rgba(251, 191, 36, 0.2);
      padding: 1mm 2mm;
      border-radius: 1mm;
      border: 0.3mm solid #fbbf24;
    }

    /* =================================================================
       INFO GRID - Customer & Guarantee Details
       ================================================================= */
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2mm;
      padding: 2mm 4mm;
      min-height: 14mm;
      background: #f8fafc;
      border-bottom: 0.2mm solid #e2e8f0;
    }

    .info-section {
      background: #ffffff;
      padding: 1.5mm 2mm;
      border-radius: 1mm;
      border-left: 0.6mm solid #2563eb;
      box-shadow: 0 0.2mm 1mm rgba(0, 0, 0, 0.03);
    }

    .section-title {
      font-size: 8pt;
      font-weight: 700;
      color: #1e40af;
      margin-bottom: 1mm;
      padding-bottom: 0.5mm;
      border-bottom: 0.15mm solid #dbeafe;
      text-transform: uppercase;
      letter-spacing: 0.2pt;
    }

    .info-section p {
      font-size: 8pt;
      color: #334155;
      margin-bottom: 0.5mm;
      line-height: 1.2;
    }

    .info-section strong {
      color: #1e293b;
      font-weight: 600;
    }

    /* =================================================================
       WARRANTY ITEMS SECTION
       ================================================================= */
    .warranty-items-section {
      flex: 1 1 auto;
      padding: 2mm 4mm;
      background: linear-gradient(to bottom, #eff6ff 0%, #dbeafe 100%);
    }

    .warranty-items-section .section-title {
      color: #1e40af;
      margin-bottom: 2mm;
      font-size: 9pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3pt;
      text-align: center;
      padding-bottom: 1mm;
      border-bottom: 0.2mm solid #dbeafe;
    }

    .warranty-items-grid {
      display: flex;
      flex-direction: column;
      gap: 2mm;
    }

    .warranty-item-card {
      background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%);
      padding: 2mm 3mm;
      border-radius: 1.5mm;
      border-left: 0.8mm solid #2563eb;
      box-shadow: 0 0.3mm 1.5mm rgba(0, 0, 0, 0.08);
    }

    .warranty-item-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 1.5mm;
      padding-bottom: 1.5mm;
      border-bottom: 0.15mm solid #e2e8f0;
    }

    .warranty-product-info {
      flex: 1;
    }

    .warranty-product-reference {
      font-family: 'Consolas', 'Courier New', monospace;
      font-weight: 700;
      color: #000000;
      background: #e5e7eb;
      padding: 0.5mm 1.5mm;
      border-radius: 0.8mm;
      border: 0.3mm solid #374151;
      font-size: 9pt;
      display: inline-block;
      margin-bottom: 0.5mm;
    }

    .warranty-product-name {
      font-weight: 600;
      color: #1e293b;
      font-size: 9pt;
      display: block;
      margin-top: 0.5mm;
    }

    .warranty-quantity-badge {
      background: #dbeafe;
      color: #1e40af;
      font-weight: 700;
      padding: 0.8mm 2mm;
      border-radius: 1mm;
      font-size: 8pt;
    }

    .warranty-details-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 1.5mm;
    }

    .warranty-detail-item {
      background: #f8fafc;
      padding: 1.5mm 2mm;
      border-radius: 0.8mm;
      font-size: 8pt;
    }

    .warranty-detail-item strong {
      color: #1e40af;
      display: block;
      font-size: 7pt;
      margin-bottom: 0.3mm;
    }

    .warranty-detail-item span {
      color: #1e293b;
      font-weight: 600;
    }

    .serial-number-display {
      font-family: 'Consolas', 'Courier New', monospace;
      background: #e0f2fe;
      color: #0369a1;
      padding: 1mm 2mm;
      border-radius: 1mm;
      font-weight: 600;
    }

    /* =================================================================
       WARRANTY CONDITIONS - Bilingual (FR/AR)
       ================================================================= */
    .warranty-conditions-section {
      padding: 2mm 4mm;
      background: #ffffff;
    }

    .warranty-conditions-section .section-title {
      color: #1e40af;
      margin-bottom: 1.5mm;
      font-size: 8pt;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3pt;
      text-align: center;
      padding-bottom: 1mm;
      border-bottom: 0.2mm solid #dbeafe;
    }

    .warranty-conditions-box {
      background: #f8fafc;
      padding: 2mm;
      border-radius: 1.5mm;
      border: 0.2mm solid #cbd5e1;
    }

    .warranty-conditions-bilingual {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 5mm;
    }

    .warranty-text-fr,
    .warranty-text-ar {
      font-size: 7pt;
      line-height: 1.25;
      color: #475569;
    }

    .warranty-text-ar {
      direction: rtl;
      font-family: 'Segoe UI', 'Arial', sans-serif;
      text-align: right;
      border-right: 0.4mm solid #2563eb;
      padding-right: 2mm;
    }

    .warranty-text-fr {
      border-left: 0.4mm solid #2563eb;
      padding-left: 2mm;
    }

    .warranty-text-fr strong,
    .warranty-text-ar strong {
      color: #1e293b;
      font-weight: 600;
    }

    .warranty-text-fr ul,
    .warranty-text-ar ul {
      margin: 1mm 0;
      padding-left: 4mm;
    }

    .warranty-text-ar ul {
      padding-left: 0;
      padding-right: 4mm;
    }

    .warranty-text-fr li,
    .warranty-text-ar li {
      margin-bottom: 0.5mm;
    }

    /* =================================================================
       SIGNATURE ZONE - Fixed: 28mm (same as invoice)
       ================================================================= */
    .signature-zone {
      height: 20mm;
      min-height: 20mm;
      padding: 2mm 4mm;
      background: #ffffff;
      border-top: 0.3mm dashed #94a3b8;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6mm;
    }

    .signature-box {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .signature-label {
      font-size: 7pt;
      font-weight: 600;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.2pt;
      margin-bottom: 1mm;
    }

    .signature-line {
      width: 100%;
      height: 9mm;
      border: 0.2mm dashed #cbd5e1;
      border-radius: 1mm;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #fafafa;
    }

    .signature-placeholder {
      font-size: 6pt;
      color: #94a3b8;
      font-style: italic;
    }

    .signature-date {
      font-size: 6pt;
      color: #64748b;
      margin-top: 0.5mm;
    }

    /* =================================================================
       FOOTER - Fixed: 15mm (same as invoice)
       ================================================================= */
    .guarantee-footer {
      height: 12mm;
      min-height: 12mm;
      padding: 1.5mm 4mm;
      background: #f1f5f9;
      border-top: 0.2mm solid #cbd5e1;
      text-align: center;
      display: flex;
      flex-direction: column;
      justify-content: center;
    }

    .footer-main {
      font-size: 7pt;
      font-weight: 600;
      color: #1e40af;
    }

    .footer-sub {
      font-size: 6pt;
      color: #64748b;
      margin-top: 0.3mm;
    }

    .footer-important {
      font-size: 6pt;
      color: #dc2626;
      font-weight: 600;
      margin-top: 0.5mm;
    }

    /* =================================================================
       PRINT STYLES
       ================================================================= */
    @media print {
      *, *::before, *::after {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
        color-adjust: exact !important;
      }

      html {
        font-size: 11pt !important;
      }

      body {
        width: 100% !important;
        min-height: auto !important;
        margin: 0 !important;
        padding: 0 !important;
        background: #ffffff !important;
      }

      .guarantee-document {
        min-height: auto !important;
        box-shadow: none !important;
      }

      .guarantee-header {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .info-grid {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .warranty-item-card {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .signature-zone {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .guarantee-footer {
        page-break-inside: avoid;
        break-inside: avoid;
      }

      .warranty-product-reference {
        background: #f0f0f0 !important;
        border: 0.4mm solid #000000 !important;
      }
    }

    /* =================================================================
       SCREEN PREVIEW
       ================================================================= */
    @media screen {
      body {
        background: #e5e7eb;
        padding: 10mm;
      }

      .guarantee-document {
        box-shadow: 0 4mm 20mm rgba(0, 0, 0, 0.15);
        border: 0.2mm solid #d1d5db;
      }
    }
  </style>
</head>
<body>
  <div class="guarantee-document">
    <!-- ============================================================
         HEADER SECTION
         ============================================================ -->
    <header class="guarantee-header">
      <div class="company-info">
        <div class="company-name">{{storeName}}</div>
        <div class="company-details">
          <p>📍 {{storeAddress}}</p>
          <p>📞 {{storePhone}}</p>
          {{storeEmailLine}}
        </div>
      </div>
      <div class="guarantee-badge">
        <div class="document-type-label">Document</div>
        <div class="guarantee-title">BON DE GARANTIE</div>
        <div class="guarantee-number">{{guaranteeNumber}}</div>
      </div>
    </header>

    <!-- ============================================================
         INFO GRID - Customer & Guarantee Details
         ============================================================ -->
    <section class="info-grid">
      {{customerInfoSection}}

      <div class="info-section">
        <div class="section-title">Détails Garantie</div>
        <p><strong>Date:</strong> {{guaranteeDate}}</p>
        <p><strong>Facture liée:</strong> {{invoiceNumber}}</p>
        <p><strong>Caissier:</strong> {{cashierName}}</p>
      </div>
    </section>

    <!-- ============================================================
         WARRANTY ITEMS
         ============================================================ -->
    <section class="warranty-items-section">
      <div class="section-title">🛡️ Produits sous Garantie / المنتجات المضمونة</div>
      <div class="warranty-items-grid">
        {{warrantyItemsHtml}}
      </div>
    </section>

    <!-- ============================================================
         WARRANTY CONDITIONS
         ============================================================ -->
    <section class="warranty-conditions-section">
      <div class="section-title">Conditions de Garantie / شروط الضمان</div>
      <div class="warranty-conditions-box">
        <div class="warranty-conditions-bilingual">
          <div class="warranty-text-fr">
            {{warrantyConditionsFr}}
          </div>
          <div class="warranty-text-ar">
            {{warrantyConditionsAr}}
          </div>
        </div>
      </div>
    </section>

    <!-- ============================================================
         SIGNATURE ZONE
         ============================================================ -->
    <section class="signature-zone">
      <div class="signature-box">
        <div class="signature-label">Cachet & Signature Vendeur</div>
        <div class="signature-line">
          <span class="signature-placeholder">Tampon du magasin</span>
        </div>
        <div class="signature-date">Date: {{guaranteeDate}}</div>
      </div>
      <div class="signature-box">
        <div class="signature-label">Signature Client</div>
        <div class="signature-line">
          <span class="signature-placeholder">Lu et approuvé</span>
        </div>
        <div class="signature-date">Bon pour accord</div>
      </div>
    </section>

    <!-- ============================================================
         FOOTER
         ============================================================ -->
    <footer class="guarantee-footer">
      <div class="footer-main">{{footerText}}</div>
      <div class="footer-sub">Généré le {{generatedDate}}</div>
      <div class="footer-important">⚠️ {{warrantyNotice}}</div>
    </footer>
  </div>
</body>
</html>`;

/**
 * Default warranty conditions (can be overridden by store settings)
 */
const DEFAULT_WARRANTY_CONDITIONS = {
  fr: `
    <strong>La garantie couvre:</strong>
    <ul>
      <li>Les défauts de fabrication</li>
      <li>Les pannes liées à un usage normal</li>
      <li>Les composants défectueux d'origine</li>
    </ul>
    <br>
    <strong>La garantie ne couvre pas:</strong>
    <ul>
      <li>Les dommages causés par une mauvaise utilisation</li>
      <li>Les chocs, chutes et dégâts des eaux</li>
      <li>Les surtensions électriques</li>
      <li>L'usure normale du produit</li>
      <li>Les réparations effectuées par des tiers non agréés</li>
    </ul>
    <br>
    <strong>Important:</strong> Ce bon de garantie doit être présenté avec la facture originale pour toute réclamation.
  `,
  ar: `
    <strong>يشمل الضمان:</strong>
    <ul>
      <li>عيوب التصنيع</li>
      <li>الأعطال الناتجة عن الاستخدام العادي</li>
      <li>المكونات المعيبة من المصنع</li>
    </ul>
    <br>
    <strong>لا يشمل الضمان:</strong>
    <ul>
      <li>الأضرار الناتجة عن سوء الاستخدام</li>
      <li>الصدمات والسقوط وأضرار المياه</li>
      <li>ارتفاع التيار الكهربائي</li>
      <li>التآكل الطبيعي للمنتج</li>
      <li>الإصلاحات من طرف غير معتمد</li>
    </ul>
    <br>
    <strong>مهم:</strong> يجب تقديم هذا الضمان مع الفاتورة الأصلية لأي مطالبة.
  `,
};

/**
 * Render guarantee HTML template with guarantee data
 * @param {Object} guarantee - Guarantee object (populated)
 * @param {Object} storeSettings - Store settings object (optional)
 * @returns {string} Rendered HTML string
 */
export function renderGuaranteeHTML(guarantee, storeSettings = null) {
  const storeLegalInfo = getStoreLegalInfo(storeSettings);

  const storeName = storeLegalInfo.storeName;
  const storeAddress = storeLegalInfo.address;
  const storePhone =
    storeLegalInfo.phoneLandline || storeLegalInfo.phoneWhatsApp;
  const storeEmail = storeLegalInfo.email;

  const footerText = storeLegalInfo.invoice.footerText;
  const warrantyNotice = storeLegalInfo.invoice.warrantyNotice;

  const guaranteeDate = formatDateOnly(guarantee.createdAt);

  const generatedDate = new Date().toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const warrantyItemsHtml = guarantee.items
    .map((item) => {
      const reference = item.productSnapshot?.reference || null;
      const designation = item.productSnapshot?.designation || null;
      const productName = item.productSnapshot?.name || "N/A";

      const referenceHtml = reference
        ? `<span class="warranty-product-reference">${escapeHtml(reference)}</span>`
        : "";

      const productDisplayName = designation || productName;

      const startDate = item.warranty.startDate
        ? formatDateOnly(item.warranty.startDate)
        : "-";
      const expirationDate = item.warranty.expirationDate
        ? formatDateOnly(item.warranty.expirationDate)
        : "-";
      const durationMonths = item.warranty.durationMonths || "-";

      const serialNumberHtml = item.warranty.serialNumber
        ? `<div class="warranty-detail-item">
             <strong>N° Série / الرقم التسلسلي</strong>
             <span class="serial-number-display">${escapeHtml(item.warranty.serialNumber)}</span>
           </div>`
        : "";

      return `
        <div class="warranty-item-card">
          <div class="warranty-item-header">
            <div class="warranty-product-info">
              ${referenceHtml}
              <span class="warranty-product-name">${escapeHtml(productDisplayName)}</span>
            </div>
            <div class="warranty-quantity-badge">Qté: ${item.quantity}</div>
          </div>
          <div class="warranty-details-grid">
            <div class="warranty-detail-item">
              <strong>Durée / المدة</strong>
              <span>${durationMonths} mois / شهر</span>
            </div>
            <div class="warranty-detail-item">
              <strong>Début / البداية</strong>
              <span>${startDate}</span>
            </div>
            <div class="warranty-detail-item">
              <strong>Expiration / الانتهاء</strong>
              <span>${expirationDate}</span>
            </div>
            ${serialNumberHtml}
          </div>
        </div>
      `;
    })
    .join("");

  let customerInfoSection = "";
  const customerType = guarantee.customer?.type || "PERSON";

  if (customerType === "COMPANY") {
    const companyInfo = [];
    companyInfo.push(
      `<p><strong>Raison sociale:</strong> ${escapeHtml(guarantee.customer?.companyName || "-")}</p>`
    );
    companyInfo.push(
      `<p><strong>Identifiant fiscal:</strong> ${escapeHtml(guarantee.customer?.legalIdentifier || "-")}</p>`
    );

    if (guarantee.customer?.companyAddress) {
      const address = guarantee.customer.companyAddress;
      const addressParts = [];
      if (address.street) addressParts.push(escapeHtml(address.street));
      if (address.city) addressParts.push(escapeHtml(address.city));
      if (address.postalCode) addressParts.push(escapeHtml(address.postalCode));
      if (address.country) addressParts.push(escapeHtml(address.country));

      if (addressParts.length > 0) {
        companyInfo.push(
          `<p><strong>Adresse:</strong> ${addressParts.join(", ")}</p>`
        );
      }
    }

    if (guarantee.customer?.contactPerson) {
      const contact = guarantee.customer.contactPerson;
      const contactParts = [];
      if (contact.name)
        contactParts.push(
          `<strong>Contact:</strong> ${escapeHtml(contact.name)}`
        );
      if (contact.phone) contactParts.push(`Tel: ${escapeHtml(contact.phone)}`);
      if (contact.email)
        contactParts.push(`Email: ${escapeHtml(contact.email)}`);

      if (contactParts.length > 0) {
        companyInfo.push(`<p>${contactParts.join(" | ")}</p>`);
      }
    }

    customerInfoSection = `
      <div class="info-section">
        <div class="section-title">Informations Société</div>
        ${companyInfo.join("")}
      </div>
    `;
  } else {
    const personInfo = [];
    personInfo.push(
      `<p><strong>Nom:</strong> ${escapeHtml(guarantee.customer?.name || "-")}</p>`
    );
    const contactParts = [];
    if (guarantee.customer?.phone) {
      contactParts.push(`Tel: ${escapeHtml(guarantee.customer.phone)}`);
    }
    if (guarantee.customer?.email) {
      contactParts.push(`Email: ${escapeHtml(guarantee.customer.email)}`);
    }
    if (contactParts.length > 0) {
      personInfo.push(`<p>${contactParts.join(" | ")}</p>`);
    }

    customerInfoSection = `
      <div class="info-section">
        <div class="section-title">Informations Client</div>
        ${personInfo.join("")}
      </div>
    `;
  }

  const storeEmailLine = storeEmail
    ? `<p>✉️ ${escapeHtml(storeEmail)}</p>`
    : "";

  const warrantyConditionsFr =
    storeSettings?.warranty?.conditionsFr || DEFAULT_WARRANTY_CONDITIONS.fr;
  const warrantyConditionsAr =
    storeSettings?.warranty?.conditionsAr || DEFAULT_WARRANTY_CONDITIONS.ar;

  const invoiceNumber = guarantee.invoice?.invoiceNumber || "-";

  const html = GUARANTEE_HTML_TEMPLATE.replace(
    /\{\{guaranteeNumber\}\}/g,
    escapeHtml(guarantee.guaranteeNumber)
  )
    .replace(/\{\{storeName\}\}/g, escapeHtml(storeName))
    .replace(/\{\{storeAddress\}\}/g, escapeHtml(storeAddress))
    .replace(/\{\{storePhone\}\}/g, escapeHtml(storePhone))
    .replace(/\{\{storeEmailLine\}\}/g, storeEmailLine)
    .replace(/\{\{customerInfoSection\}\}/g, customerInfoSection)
    .replace(/\{\{guaranteeDate\}\}/g, guaranteeDate)
    .replace(/\{\{invoiceNumber\}\}/g, escapeHtml(invoiceNumber))
    .replace(
      /\{\{cashierName\}\}/g,
      escapeHtml(guarantee.cashier?.name || "N/A")
    )
    .replace(/\{\{warrantyItemsHtml\}\}/g, warrantyItemsHtml)
    .replace(/\{\{warrantyConditionsFr\}\}/g, warrantyConditionsFr)
    .replace(/\{\{warrantyConditionsAr\}\}/g, warrantyConditionsAr)
    .replace(/\{\{footerText\}\}/g, escapeHtml(footerText))
    .replace(/\{\{warrantyNotice\}\}/g, escapeHtml(warrantyNotice))
    .replace(/\{\{generatedDate\}\}/g, generatedDate);

  return html;
}
