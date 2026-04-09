# Store Management System

A system design project for retail inventory and sales management — built to explore service-oriented architecture, FIFO-based inventory logic, and clean separation between operational and financial data.

---

## 📸 Screenshots

![Dashboard](./screens/dashboard.webp)
![POS](./screens/pos.webp)
![Invoice](./screens/invoice.webp)

---

## Overview

This project models a real-world internal tool for retail stores. It replaces manual inventory tracking and disconnected sales records with an integrated workflow across three domains: **inventory**, **sales processing**, and **invoicing**.

The focus is on architectural decisions and engineering practices — not on delivering a commercial product.

---

## System Overview

The system handles three core operational areas:

- **Inventory Management** — Track products, categories, suppliers, and stock levels with real-time updates
- **Sales Processing** — Register transactions, manage invoices, and maintain financial records
- **Business Operations** — User management, reporting, and system configuration

The architecture is designed to be reusable across different retail stores. It is inspired by real-world retail workflows and focuses on solving universal challenges: stock visibility, checkout efficiency, and financial accuracy.

---

## Architecture

```
app/          → Presentation Layer (Next.js App Router)
components/   → UI Components (React)
lib/          → Business Logic & Services
middleware/   → Cross-cutting Concerns
```

**Principles applied:**

- **Service-Oriented Architecture** — All business logic lives in service classes, isolated from the UI layer
- **Server-First Design** — Next.js server components by default; client components only where interaction requires it
- **Separation of Concerns** — Clear boundaries between presentation, business logic, and data access
- **Data Integrity** — Database transactions ensure atomic operations across related records

**Core data model:**

```
Product → InventoryLog (StockBatch)
InventoryLog → SaleItem (FIFO consumption)
Sale → SalesTransactionItem (financial record)
```

---

## Key Engineering Decisions

### FIFO Inventory Model

Stock is consumed in the order it was purchased. This ensures profit calculations reflect actual unit costs rather than averages — giving accurate per-sale margins.

### Service Layer Pattern

All domain operations are encapsulated in dedicated service classes. This keeps business rules consistent, makes logic testable in isolation, and allows the same services to be used across different interfaces.

### Transaction Safety

All multi-step operations — stock updates, sale creation, invoice generation — execute atomically. Partial updates are prevented at the database level.

### Operational vs. Financial Data Separation

Sales workflow data and financial records are kept in separate models. This makes each domain independently maintainable and supports different reporting needs without coupling.

---

## Features

- Blocks checkout when stock is insufficient
- Calculates profit per sale using FIFO cost tracking
- Supports multi-product checkout with automatic totals
- Flexible pricing with min/max negotiation support
- Real-time dashboard for sales and stock visibility
- Warranty tracking per product
- Smart invoicing — individual or company, with optional VAT
- Historical financial records preserved over time

---

## Limitations

- **Not a SaaS** — Designed as an internal tool for a single deployment
- **Single-tenant** — One store per instance by default
- **No external integrations** — No payment processors or accounting systems
- **Basic reporting** — Essential financial summaries only
- **Educational scope** — Built to explore system design, not for commercial deployment

---

## Setup

### Prerequisites

- Node.js 18+
- MongoDB Atlas account (or local MongoDB)

### Quick Start

```bash
git clone <repository-url>
cd store-management-system

cp .env.example .env
# Add your MongoDB connection string to .env

npm install
npm run dev
```

### Commands

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start development server |
| `npm test`      | Run test suite           |
| `npm run build` | Production build         |
| `npm run lint`  | Code quality check       |

---

## Status

**Complete** — architecture documented, core services implemented, maintained as a portfolio project.

---

## License

MIT — free to learn from and build upon.
