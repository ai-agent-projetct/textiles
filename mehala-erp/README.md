# Mehala ERP — AI Powered Textile Manufacturing ERP

Cloud ERP for **Mehala Carona Textiles Pvt Ltd**: Cotton Purchase → Yarn Dispatch, with CRM, inventory, quality, machine maintenance, HRMS/payroll, finance, reports and AI insights. Multi-company / multi-branch / multi-warehouse by design.

## What is in this build

A runnable **Next.js 15 + TypeScript** web application — the frontend foundation of the full system described in [docs/architecture.md](docs/architecture.md):

| Area | Included |
| --- | --- |
| **Business Flow** | Interactive SAP B1-style process metro map — 8 colored streams (CRM, Sales, Purchasing, Inventory, Production, Service, Finance, Reporting), every station clickable into its module |
| **Document Flow** | SAP-style linked document chains with **Copy To** and a **Relationship Map**: Sales Quotation → Order → Delivery Note → AR Invoice → Incoming Payment, and Purchase Request → Quotation → PO → Goods Receipt → AP Invoice → Outgoing Payment, with two-way base/target references |
| **Service** | Customer equipment cards, service calls with SLA countdowns, service contracts, and service billing that raises AR invoices into the document flow |
| **BOM & MRP** | Bill of materials per yarn count (cotton mix, noil, realisation) and an MRP run that explodes open production orders into net material requirements and creates purchase requests for shortages |
| **HRMS Portal** (separate login at `/hr/login`) | Standalone people portal (Zoho People / Frappe HRMS-style): employee directory with full 360° profiles (personal, contact, qualification, documents — Aadhaar/PAN/degree/experience cert with submitted+verified status), tenure & previous-experience with Fresher/Experienced status, garment/textile role spectrum, **3-year salary history with bank-change tracking**, PF/ESI/PT/TDS breakdown, two-step Manager→HR **leave workflow**, payslips sent on **WhatsApp/email**, **NEFT salary bank-transfer** batches (posts to Finance), and a **daily manager report**. Payroll totals mirror to the main ERP's CEO/Accounts views |
| **Cash & Bank** (Vyapar-style) | Cash-in-hand + bank account balances, deposits/withdrawals/transfers, and a cheque register (clear/bounce) — every transaction posts a matching receipt/payment/contra voucher into the Finance day book |
| **Payslips & Leave** (in HRMS) | Per-employee payslip with full earnings (Basic/HRA/Conveyance/Special) and statutory deductions (PF, ESI, PT, TDS, loan EMI), amount-in-words, LOP pro-rating, one-click **Send on WhatsApp** and Excel download; leave records with EL/CL/SL balances and approve flow |
| **Dashboard** | 8 KPI widgets, production/dispatch trend, yarn count mix, section utilisation, power consumption, live alerts, workforce, pending approvals, ops snapshot |
| **Manufacturing** | Production (stage-wise Blow Room → Cone Packing with input/output/waste/operator/shift, orders, capacity planning), **Daily Tasks / Job Cards** (see below), Yarn lots (count/blend/shade/cones/traceability), Dyeing (recipes, ΔE shade matching, consumption, reprocessing), Quality (inspections, Uster/RKM/moisture, complaints & CAPA) |
| **Daily Tasks / Job Cards** | Each day's work with the machinery used, operator, supervisor and target-vs-actual **productivity**. Role-gated: Factory/Production Managers & Supervisors **assign & edit**; Operators **update progress** (actual output & status) on their own tasks; everyone in production **views**. Every create/edit/progress update is written to an immutable per-task **change history** (who changed what, with role & timestamp). Filter by status, search, Excel export |
| **Supply chain** | Inventory (multi-warehouse, reorder alerts, live filter), Purchase (PO lifecycle + approval workflow), Vendors (ratings, GSTIN, payables) |
| **Sales** | Sales orders, dispatch plan with e-way bills, auto payment reminders, CRM lead pipeline (kanban), customer credit control |
| **Operations** | Machine maintenance (health score, OEE/MTBF/MTTR, work orders), HRMS (attendance by shift, payroll with PF/ESI/TDS, compliance) |
| **Finance** | Cash/bank, day book vouchers, revenue vs expense, P&L snapshot, GST/TDS calendar |
| **Intelligence** | Report Center (70 reports, 10 categories) — every report previews in place, exports as a **real styled .xlsx / CSV** (exceljs), and can be **emailed directly from the app** with a persisted send history |
| **Import/Export Center** | Two-way Excel flow: download blank templates or current ERP data, fill offline, upload back with header checks + per-row validation (bad rows rejected with reasons), staged datasets re-exportable |
| **GST Returns** | Filing tracker (GSTR-1/3B/ITC-04/GSTR-9 with ARNs), portal-ready Excel downloads: GSTR-1 B2B & HSN summary, GSTR-3B computation, GSTR-2B ITC reconciliation, e-invoice (IRN) and e-way bill registers |
| **Auditor Filing** | 12-file audit pack (trial balance, P&L, balance sheet, cash flow, fixed asset register, stock valuation, related party, 3CD Clause 26 statutory dues, TDS register, debtor/creditor confirmations, audit trail), readiness checklist, ROC/IT/GST filing calendar |
| **AI** | AI insights feed + demo chat assistant |
| **System** | Master data (16 masters), Admin (full 20-role × 17-module RBAC matrix, audit log, sessions, security posture) |
| **Platform** | RBAC-filtered sidebar (log in as any of 20 roles), dark/light theme, responsive layout, demo auth with persisted session |

## Run it

```bash
cd mehala-erp
npm install
npm run dev        # http://localhost:3000
```

Sign in with any name and pick a role — the sidebar and pages you see are filtered live by the RBAC matrix in `src/lib/rbac.ts` (visible under Administration → Role Permissions).

## Stack (this build)

Next.js 15 (App Router) · React 19 · TypeScript · TailwindCSS (ShadCN-style tokens) · ApexCharts · exceljs (Excel generate/parse) · Zustand (persisted auth/outbox/imports) · React Query (wired) · next-themes · lucide-react.

## Textile-specific features (benchmarked against live ERPs)

Modelled on what specialised spinning-mill ERPs (Datatex NOW, SystechERP, Winssoft Spinning ERP, Dexciss Textile) ship that generic ERPs don't:

- **Count-wise production & contribution/kg** — the mill's per-count profitability view
- **UKG (power units per kg)** by section and count with standard-vs-actual variance
- **Mixing / bale laydown register** with lot-wise Mic, staple, strength and moisture
- **Doff register** for ring-frame doff-level capture
- **Yarn realisation** (cotton in → yarn out) per mixing with target variance
- **Comber noil analysis**, stage-wise waste vs standard, spindle utilisation
- **Full traceability**: cone QR → lot → batch → production order → mixing → cotton bale → GRN

## Where the rest of the system is specified

- [docs/architecture.md](docs/architecture.md) — full production architecture: NestJS backend (REST + GraphQL + Socket.io), PostgreSQL/Redis/Elasticsearch, AWS/EKS deployment, Flutter mobile apps, Electron desktop, integrations (Tally, GST, WhatsApp, banking, IoT/PLC), AI services, security, and a phased delivery roadmap.
- [docs/database-schema.sql](docs/database-schema.sql) — core PostgreSQL schema (60+ representative tables of the ~250 planned) covering masters, production, yarn, dyeing, quality, inventory, purchase, sales, maintenance, HRMS, finance and audit.

## Swapping demo data for the real backend

Every screen reads from `src/lib/data.ts` only. When the NestJS API is stood up, replace those exports with React Query hooks (`useQuery(['production-stages'], fetcher)`) — no page-level changes needed.
