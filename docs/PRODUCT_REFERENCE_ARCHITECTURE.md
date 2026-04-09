# Product Reference Architecture

## Overview

This system uses **manufacturer reference** as the single commercial identifier for all products. SKU has been completely removed to simplify operations and align with real-world retail usage.

## Why SKU Was Removed

- **Business Reality**: Sellers search and sell products using manufacturer references, not internal SKUs
- **Simplicity**: One identifier reduces confusion between SKU/reference
- **POS Performance**: Faster search and checkout experience
- **Documentation Clarity**: Printed documents show "Référence" (manufacturer reference)

## Architecture

### Reference (Manufacturer Reference)
- **Purpose**: Primary identifier for all operations
- **Used in**: POS search, invoices, guarantees, stock movements
- **Format**: Manufacturer-specific (e.g., "SAM-TV32-4K", "LG-REF-001")
- **Constraints**: Required, unique, indexed, trimmed

### Designation
- **Purpose**: Human-readable product description
- **Used in**: Customer-facing documents, UI clarity
- **Format**: Commercial name (e.g., "Galaxy S24 Ultra 256GB", "Smart TV 55 pouces 4K")
- **Constraints**: Required, minimum 3 characters

## Data Integrity

### Uniqueness Rules
- Reference must be globally unique across all products
- Validation prevents duplicates at database level
- Clear error messages for duplicate references

### Search Priority
1. **Primary**: Reference (exact + partial match)
2. **Secondary**: Designation
3. **Tertiary**: Brand, model, color

## Future Extensibility

If SKU support is needed later:
1. Add optional `sku` field to Product model
2. Update search to include SKU as secondary field
3. Maintain reference as primary identifier
4. No breaking changes to existing data

## Implementation Notes

- All UI labels use "Référence (fabricant)" for clarity
- Search APIs prioritize reference matching
- Invoice templates show "Référence" field
- No legacy SKU references remain in codebase

This architecture ensures the system remains simple, performant, and aligned with actual business workflows.
