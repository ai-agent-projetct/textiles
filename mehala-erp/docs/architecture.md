# Mehala ERP — Production Architecture

Target: 5,000+ concurrent users, multi-company / multi-branch / multi-factory, 50+ modules, 250+ tables.

## 1. System topology

```
                        ┌─────────────────────────────────────────────┐
                        │                  Clients                    │
                        │  Next.js web · Flutter (Android/iOS) apps   │
                        │  Electron desktop · Customer/Vendor portals │
                        └──────────────────────┬──────────────────────┘
                                               │ HTTPS / WSS
                        ┌──────────────────────▼──────────────────────┐
                        │   AWS ALB + API Gateway (rate limit, WAF)   │
                        └──────────────────────┬──────────────────────┘
              ┌────────────────┬───────────────┼────────────────┬──────────────┐
              ▼                ▼               ▼                ▼              ▼
        auth-service    core-erp-service  mfg-service    finance-service  ai-service
        (JWT/OAuth/2FA) (masters, CRM,    (production,   (ledger, GST,    (forecast,
        face/biometric   inventory,        quality,       payroll calc,    failure pred.,
        device trust)    purchase, sales)  maintenance)   banking APIs)    chat assistant)
              │                │               │                │              │
              └───────┬────────┴───────┬───────┴────────┬───────┴──────┬───────┘
                      ▼                ▼                ▼              ▼
               PostgreSQL (RDS,   Redis (ElastiCache: Elasticsearch  S3 (documents,
               partitioned,       sessions, cache,    (search, logs, machine images,
               read replicas)     queues, pub/sub)    analytics)     backups)
                      ▲
              ┌───────┴────────┐
              │ integration-svc │  Tally · SAP · Power BI · WhatsApp Business ·
              │ + iot-gateway   │  Razorpay · bank APIs (ICICI/HDFC/Axis/SBI) ·
              └────────────────┘  GST/e-invoice IRP · biometric · RFID · machine PLC (OPC-UA/MQTT)
```

- **NestJS microservices** on **EKS (Kubernetes)**, Docker images via ECR, horizontal pod autoscaling. Kafka (MSK) or Redis Streams for inter-service events (`production.stage.completed`, `grn.received`, `machine.breakdown`).
- **APIs:** REST (`/api/v1`) for mobile/integrations, GraphQL (code-first) for the web app, Socket.io for live dashboards/alerts (Redis adapter for fan-out across pods).
- **Multi-tenancy:** every row carries `company_id` + `branch_id`; Postgres **row-level security** enforces isolation; masters shared at company scope.

## 2. Authentication & RBAC

- JWT access (15 min) + rotating refresh tokens (Redis-backed, revocable per session).
- OAuth 2.0 / OIDC SSO; TOTP 2FA enforced for manager+ roles; face login (on-device liveness via mobile) and fingerprint/WebAuthn as second factors bound to registered devices.
- RBAC = `roles` × `permissions` (`module:action:scope`, e.g. `purchase:approve:branch`) → `role_permissions`. The frontend matrix in `src/lib/rbac.ts` mirrors this and moves server-side; every resolver/controller is guarded (`@Permissions('po:approve')`), every mutation audited.
- Approval workflows: config-driven state machines (amount thresholds, role chains) stored in `approval_workflows` / `approval_steps` — the Purchase page's flow is data, not code.

## 3. Data layer

- **PostgreSQL 16**: OLTP source of truth (~250 tables; core 60+ in `database-schema.sql`). Heavy tables (`production_entries`, `attendance_logs`, `machine_telemetry`, `stock_ledger`) partitioned monthly. Read replicas for reports.
- **Redis**: sessions, hot caches (dashboards aggregate every 30 s), BullMQ job queues (payroll runs, report exports, reminder sequences).
- **Elasticsearch**: global search (orders/lots/machines/employees), audit-log analytics, 200+ report aggregations too heavy for OLTP.
- **S3**: documents (Aadhaar/PAN, contracts, quality certificates), machine images, exports; lifecycle → Glacier.
- **Backups/DR:** WAL archiving + nightly snapshots, cross-region replica. RPO 15 min, RTO 1 h.

## 4. Manufacturing data flow

Each stage (Blow Room → Carding → Draw Frame → Comber → Simplex → Ring Frame / Open End → Auto Coner → Packing; fabric route: Warping → Sizing → Weaving → Dyeing → Finishing → Inspection → Dispatch) posts a `production_entry`: input/output/waste kg, machine, operator, supervisor, shift, timestamps, loss reason, quality sample ref. Entries chain by `previous_entry_id`, giving cone → lot → batch → cotton-bale traceability (the QR on every cone resolves this chain). IoT gateway ingests PLC counters (MQTT → iot-gateway → telemetry partitioned tables) to auto-fill machine output and compute OEE = availability × performance × quality in near-real-time.

## 5. AI services

| Feature | Approach |
| --- | --- |
| Production / sales / demand forecast | Gradient-boosted + seasonal models per count/customer, retrained weekly (SageMaker), served via ai-service |
| Machine failure prediction | Telemetry feature windows (vibration, temp, current) vs failure history; alerts into maintenance work-order queue |
| Inventory & purchase suggestions | Consumption forecasting + lead times + commodity price feeds (cotton spot) |
| Invoice OCR | Textract/Claude vision → structured GRN/invoice match |
| Fraud / payroll anomaly detection | Rules + isolation forests on vouchers, attendance, and payout deltas |
| Chat & voice assistant | Claude API with tool access to the GraphQL layer (read-only scopes per role); the demo page's canned answers are its placeholder |

## 6. Mobile & desktop

- **Flutter** apps sharing a core package (auth, offline queue, push): Employee (GPS + face check-in, payslips, leave), Manager (approvals, dashboards), Sales, Maintenance (work orders, QR scan), Customer & Vendor portals.
- Offline-first for factory floor (attendance/production entry queue + sync).
- **Electron** wraps the web app for weighbridge/gate terminals with local device access (barcode scales, biometric).

## 7. Notifications & integrations

Notification service consumes domain events → templates → WhatsApp Business API, SMS, email (SES), FCM push. Integration service handles Tally (XML vouchers), SAP (IDoc/OData), Power BI (dataset push), Razorpay/UPI reconciliation, bank statement APIs (ICICI/HDFC/Axis/SBI), GST APIs (GSTR-1/3B, e-invoice IRN, e-way bill), biometric device SDKs, RFID readers.

## 8. Security

TLS everywhere, AES-256 at rest (RDS/S3/KMS), field-level encryption for Aadhaar/PAN/bank details, IP allow-listing for auditor/vendor roles, immutable audit log (append-only + hash chain), session controls (idle/absolute timeout, device trust, force logout), OWASP ASVS L2 target, quarterly pen tests.

## 9. Reporting, Excel & email delivery

- **Report registry** (`src/lib/reports-registry.ts`): one definition per report (columns + row source). In the web build the rows come from the demo data layer; in production the same interface is served by report services querying Elasticsearch/read replicas, so the UI is unchanged.
- **Excel engine** (`src/lib/excel.ts`, exceljs): styled export for every report, plus workbook parsing for the Import/Export Center (header verification → per-row validation → staged import). Production adds server-side rendering of the same workbooks for large datasets and scheduled deliveries.
- **Email delivery**: the in-app "Send" queues to the notification service (SES/SMTP + WhatsApp) with the rendered workbook attached; scheduled report subscriptions (daily production summary at shift end, GSTR-3B reminder on the 18th, etc.) use the same path. The web demo simulates the send and keeps a persisted outbox; "open in mail client" downloads the file and prefills a mailto draft.
- **GST documents**: GSTR-1 (B2B + HSN), 3B computation, 2B ITC reconciliation, e-invoice IRN and e-way registers generate portal-ready workbooks; the integration service files/pulls via GSP APIs and stores ARNs.
- **Audit pack**: one-click bundle (trial balance → audit trail) versioned per period so the statutory auditor always reviews a frozen snapshot; auditor role is read-only + IP-restricted.

## 10. Delivery roadmap

| Phase | Scope |
| --- | --- |
| **0 (done — this repo)** | UI foundation: dashboard, 16 module screens, RBAC model, design system, demo data layer |
| **1** | NestJS auth + masters + RBAC server-side; PostgreSQL schema; wire web app via React Query |
| **2** | Inventory + purchase + GRN + vendor; sales + dispatch + e-way bill; finance day books |
| **3** | Production entries + yarn traceability + quality + dyeing; barcode/QR printing & scanning |
| **4** | HRMS + biometric attendance + payroll + statutory; maintenance + IoT/PLC telemetry + OEE |
| **5** | Finance close (P&L/BS/cash flow), GST/e-invoice, banking integrations; 200+ reports on Elasticsearch |
| **6** | Flutter apps, customer/vendor portals, Electron terminals |
| **7** | AI services (forecasts, failure prediction, assistant), WhatsApp automation, Power BI/Tally sync |
