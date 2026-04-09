# Document Renderer v3

Enterprise-grade document rendering system for Moroccan business documents.
Produces print-perfect A4 HTML for invoices (FACTURE, BON DE VENTE) and guarantees (BON DE GARANTIE).

## Architecture

```
Mongoose Document → Adapter → DocumentModel (Zod) → PageLayoutEngine → DocumentRenderer → HTML
```

| Layer | Directory | Role |
|---|---|---|
| **Adapters** | `adapters/` | Transform Mongoose docs into a validated `DocumentModel` |
| **Core** | `core/` | Constants, design tokens, Zod schemas, pagination engine |
| **Components** | `components/` | HTML section renderers + print CSS |
| **Entry** | `index.js` | Public API (`renderInvoice`, `renderGuarantee`) |

## Usage

```js
import { renderInvoice, renderGuarantee } from '@/lib/document-renderer/index.js';

const html = renderInvoice(invoice, storeSettings);
const html = renderGuarantee(guarantee, storeSettings);
```

## Feature Flag

Controlled by `DOCUMENT_RENDERER_VERSION` env variable:

| Value | Behavior |
|---|---|
| `v3` or **unset** | Use v3 renderer (default) |
| `v2` | Force legacy renderer (rollback) |
| `v3-shadow` | Use v2 output + run v3 in parallel for comparison |

## Key Features

- **Deterministic Pagination** — Server-side page layout using fixed section heights (mm). No browser dependency.
- **Clamped Space Distribution** — Last page balances whitespace with flex spacers capped at 80mm top.
- **Item Borrowing** — When closing sections overflow to a new page, ~20% of items are borrowed from the previous page to avoid empty last pages.
- **Full Header on All Pages** — Same professional header repeated on every page.
- **Page Index Badge** — Multi-page tables show `Articles 1-8 / 11` in the header.
- **Guarantee-Specific Table** — N° Série column replaces price columns for BON DE GARANTIE.
- **Moroccan Legal Compliance** — ICE, IF, RC, Patente, TVA breakdown, bilingual warranty terms (FR/AR).

## File Reference

```
lib/document-renderer/
├── index.js                    # Public API
├── adapters/
│   ├── index.js                # Adapter barrel exports
│   ├── InvoiceAdapter.js       # Mongoose Invoice → DocumentModel
│   └── GuaranteeAdapter.js     # Mongoose Guarantee → DocumentModel
├── core/
│   ├── index.js                # Core barrel exports
│   ├── constants.js            # A4 dims, section heights, section types
│   ├── DesignTokens.js         # Colors, typography, spacing, grid columns
│   ├── DocumentModel.js        # Zod schemas for validation
│   └── PageLayoutEngine.js     # Pagination algorithm (bin-packing)
└── components/
    ├── DocumentRenderer.js     # HTML assembly (pages, spacers, bottom-anchor)
    ├── SectionRenderer.js      # Individual section HTML templates
    └── PrintStyles.js          # Complete CSS (print + screen)
```

## Tests

```bash
node --experimental-vm-modules node_modules/jest/bin/jest.js --testPathPattern="__tests__/unit/PageLayoutEngine"
```
