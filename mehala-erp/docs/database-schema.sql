-- ============================================================================
-- Mehala ERP — Core PostgreSQL schema
-- Representative core (~60 tables) of the ~250-table production schema.
-- Conventions: snake_case, BIGINT GENERATED ALWAYS AS IDENTITY PKs, UUID for
-- externally-referenced docs, soft multi-tenancy via company_id/branch_id
-- (enforced with row-level security), created_at/updated_at + audit triggers.
-- ============================================================================

-- ---------------------------------------------------------------- Tenancy & masters

CREATE TABLE companies (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  gstin         VARCHAR(15),
  pan           VARCHAR(10),
  address       JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE branches (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  name          TEXT NOT NULL,
  gstin         VARCHAR(15),
  address       JSONB,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE units (          -- factories within a branch
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  branch_id     BIGINT NOT NULL REFERENCES branches(id),
  name          TEXT NOT NULL,
  unit_type     TEXT           -- spinning / open-end / doubling / dyeing
);

CREATE TABLE departments (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  unit_id       BIGINT REFERENCES units(id),
  name          TEXT NOT NULL
);

CREATE TABLE designations (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,
  grade         TEXT
);

CREATE TABLE shifts (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  code          VARCHAR(10) NOT NULL,          -- A / B / C / GEN
  starts_at     TIME NOT NULL,
  ends_at       TIME NOT NULL
);

CREATE TABLE holidays (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  holiday_date  DATE NOT NULL,
  name          TEXT NOT NULL
);

CREATE TABLE financial_years (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  starts_on     DATE NOT NULL,
  ends_on       DATE NOT NULL,
  is_closed     BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE taxes (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,                 -- GST 5%, GST 12%, TDS 194Q…
  kind          TEXT NOT NULL,                 -- gst / tds / cess
  rate_pct      NUMERIC(6,3) NOT NULL
);

CREATE TABLE hsn_codes (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code          VARCHAR(8) NOT NULL UNIQUE,
  description   TEXT,
  gst_rate_pct  NUMERIC(6,3)
);

CREATE TABLE warehouses (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  unit_id       BIGINT NOT NULL REFERENCES units(id),
  name          TEXT NOT NULL,
  kind          TEXT                            -- rm / wip / fg / spares / chemicals
);

CREATE TABLE godowns (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  warehouse_id  BIGINT NOT NULL REFERENCES warehouses(id),
  name          TEXT NOT NULL
);

CREATE TABLE rack_locations (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  godown_id     BIGINT NOT NULL REFERENCES godowns(id),
  code          TEXT NOT NULL,                 -- QR-coded
  UNIQUE (godown_id, code)
);

-- ---------------------------------------------------------------- Auth & RBAC

CREATE TABLE users (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  branch_id     BIGINT REFERENCES branches(id),
  email         CITEXT UNIQUE NOT NULL,
  phone         VARCHAR(15),
  password_hash TEXT,
  totp_secret   TEXT,                          -- encrypted; null = 2FA off
  face_template BYTEA,                         -- encrypted embedding
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE roles (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  name          TEXT NOT NULL                  -- Chairman … Administrator
);

CREATE TABLE permissions (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code          TEXT UNIQUE NOT NULL           -- e.g. purchase:approve:branch
);

CREATE TABLE role_permissions (
  role_id       BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id BIGINT NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_roles (
  user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role_id       BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  branch_id     BIGINT REFERENCES branches(id),  -- role can be branch-scoped
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE user_sessions (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       BIGINT NOT NULL REFERENCES users(id),
  device_info   JSONB,
  ip            INET,
  refresh_hash  TEXT NOT NULL,
  expires_at    TIMESTAMPTZ NOT NULL,
  revoked_at    TIMESTAMPTZ
);

CREATE TABLE audit_logs (                       -- append-only, hash-chained
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL,
  user_id       BIGINT,
  action        TEXT NOT NULL,                 -- CREATE/UPDATE/DELETE/APPROVE/EXPORT/LOGIN
  entity        TEXT NOT NULL,
  entity_id     TEXT,
  diff          JSONB,
  ip            INET,
  prev_hash     BYTEA,
  row_hash      BYTEA,
  at            TIMESTAMPTZ NOT NULL DEFAULT now()
) PARTITION BY RANGE (at);

-- ---------------------------------------------------------------- Approval workflows

CREATE TABLE approval_workflows (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  entity        TEXT NOT NULL,                 -- purchase_order / leave / payment / discount
  min_amount    NUMERIC(14,2) DEFAULT 0,
  max_amount    NUMERIC(14,2)
);

CREATE TABLE approval_steps (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workflow_id   BIGINT NOT NULL REFERENCES approval_workflows(id) ON DELETE CASCADE,
  step_no       SMALLINT NOT NULL,
  role_id       BIGINT NOT NULL REFERENCES roles(id)
);

CREATE TABLE approvals (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  workflow_id   BIGINT NOT NULL REFERENCES approval_workflows(id),
  entity_id     TEXT NOT NULL,
  step_no       SMALLINT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending',  -- pending/approved/rejected
  acted_by      BIGINT REFERENCES users(id),
  acted_at      TIMESTAMPTZ,
  remarks       TEXT
);

-- ---------------------------------------------------------------- Machines & maintenance

CREATE TABLE machine_types (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL                  -- Ring Frame, Carding, Autoconer…
);

CREATE TABLE machines (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  unit_id       BIGINT NOT NULL REFERENCES units(id),
  machine_type_id BIGINT NOT NULL REFERENCES machine_types(id),
  code          TEXT NOT NULL,
  name          TEXT NOT NULL,
  vendor_id     BIGINT,                        -- FK → vendors, added later
  purchase_date DATE,
  installed_on  DATE,
  purchase_value NUMERIC(14,2),
  warranty_till DATE,
  amc_till      DATE,
  location      TEXT,
  image_keys    TEXT[],                        -- S3 keys
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (unit_id, code)
);

CREATE TABLE maintenance_work_orders (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  machine_id    BIGINT NOT NULL REFERENCES machines(id),
  wo_type       TEXT NOT NULL,                 -- preventive/breakdown/calibration/oil_change
  issue         TEXT,
  assignee_id   BIGINT REFERENCES users(id),
  opened_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at     TIMESTAMPTZ,
  downtime_mins INT DEFAULT 0,
  cost          NUMERIC(12,2) DEFAULT 0,
  status        TEXT NOT NULL DEFAULT 'open'
);

CREATE TABLE machine_service_schedule (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  machine_id    BIGINT NOT NULL REFERENCES machines(id),
  service_type  TEXT NOT NULL,
  due_on        DATE NOT NULL,
  done_wo_id    BIGINT REFERENCES maintenance_work_orders(id)
);

CREATE TABLE machine_telemetry (               -- IoT/PLC stream, monthly partitions
  machine_id    BIGINT NOT NULL REFERENCES machines(id),
  at            TIMESTAMPTZ NOT NULL,
  metrics       JSONB NOT NULL,                -- {vibration, temp, current, count}
  PRIMARY KEY (machine_id, at)
) PARTITION BY RANGE (at);

-- ---------------------------------------------------------------- Items & inventory

CREATE TABLE item_categories (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL                  -- Cotton, PSF, Dyes, Spares, FG Yarn…
);

CREATE TABLE items (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  category_id   BIGINT NOT NULL REFERENCES item_categories(id),
  code          TEXT NOT NULL,
  name          TEXT NOT NULL,
  uom           TEXT NOT NULL,                 -- kg / bales / nos / ltr
  hsn_id        BIGINT REFERENCES hsn_codes(id),
  reorder_level NUMERIC(14,3) DEFAULT 0,
  valuation     TEXT NOT NULL DEFAULT 'fifo',  -- fifo / lifo / weighted_avg
  barcode       TEXT,
  UNIQUE (company_id, code)
);

CREATE TABLE item_batches (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  item_id       BIGINT NOT NULL REFERENCES items(id),
  batch_no      TEXT NOT NULL,
  mfg_date      DATE,
  expiry_date   DATE,
  UNIQUE (item_id, batch_no)
);

CREATE TABLE stock_ledger (                    -- every movement; monthly partitions
  id            BIGINT GENERATED ALWAYS AS IDENTITY,
  item_id       BIGINT NOT NULL REFERENCES items(id),
  batch_id      BIGINT REFERENCES item_batches(id),
  warehouse_id  BIGINT NOT NULL REFERENCES warehouses(id),
  rack_id       BIGINT REFERENCES rack_locations(id),
  moved_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  qty           NUMERIC(14,3) NOT NULL,        -- +in / -out
  rate          NUMERIC(14,4),
  ref_type      TEXT NOT NULL,                 -- grn/issue/transfer/dispatch/adjustment/cycle_count
  ref_id        TEXT,
  PRIMARY KEY (id, moved_at)
) PARTITION BY RANGE (moved_at);

CREATE TABLE stock_transfers (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  from_warehouse_id BIGINT NOT NULL REFERENCES warehouses(id),
  to_warehouse_id   BIGINT NOT NULL REFERENCES warehouses(id),
  status        TEXT NOT NULL DEFAULT 'draft', -- draft/approved/in_transit/received
  created_by    BIGINT REFERENCES users(id),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE cycle_counts (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  warehouse_id  BIGINT NOT NULL REFERENCES warehouses(id),
  counted_on    DATE NOT NULL,
  item_id       BIGINT NOT NULL REFERENCES items(id),
  system_qty    NUMERIC(14,3) NOT NULL,
  counted_qty   NUMERIC(14,3) NOT NULL,
  variance_note TEXT
);

-- ---------------------------------------------------------------- Vendors & purchase

CREATE TABLE vendors (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  name          TEXT NOT NULL,
  category      TEXT,
  gstin         VARCHAR(15),
  pan           VARCHAR(10),
  address       JSONB,
  credit_days   SMALLINT DEFAULT 0,
  rating        NUMERIC(3,2),
  status        TEXT NOT NULL DEFAULT 'active',
  documents     JSONB                           -- S3 keys: contracts, certificates
);

CREATE TABLE purchase_requests (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  branch_id     BIGINT NOT NULL REFERENCES branches(id),
  requested_by  BIGINT NOT NULL REFERENCES users(id),
  status        TEXT NOT NULL DEFAULT 'pending',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE purchase_orders (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  po_no         TEXT UNIQUE NOT NULL,
  branch_id     BIGINT NOT NULL REFERENCES branches(id),
  vendor_id     BIGINT NOT NULL REFERENCES vendors(id),
  pr_id         BIGINT REFERENCES purchase_requests(id),
  po_date       DATE NOT NULL,
  expected_on   DATE,
  status        TEXT NOT NULL DEFAULT 'pending_approval',
  total_amount  NUMERIC(14,2) NOT NULL DEFAULT 0
);

CREATE TABLE purchase_order_lines (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  po_id         BIGINT NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  item_id       BIGINT NOT NULL REFERENCES items(id),
  qty           NUMERIC(14,3) NOT NULL,
  rate          NUMERIC(14,4) NOT NULL,
  tax_id        BIGINT REFERENCES taxes(id)
);

CREATE TABLE grns (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  grn_no        TEXT UNIQUE NOT NULL,
  po_id         BIGINT NOT NULL REFERENCES purchase_orders(id),
  received_on   TIMESTAMPTZ NOT NULL DEFAULT now(),
  qc_status     TEXT NOT NULL DEFAULT 'pending',  -- pending/passed/hold/rejected
  received_by   BIGINT REFERENCES users(id)
);

CREATE TABLE purchase_invoices (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  vendor_id     BIGINT NOT NULL REFERENCES vendors(id),
  grn_id        BIGINT REFERENCES grns(id),
  invoice_no    TEXT NOT NULL,
  invoice_date  DATE NOT NULL,
  amount        NUMERIC(14,2) NOT NULL,
  tds_amount    NUMERIC(14,2) DEFAULT 0,
  due_on        DATE,
  status        TEXT NOT NULL DEFAULT 'unpaid'
);

-- ---------------------------------------------------------------- Customers, CRM & sales

CREATE TABLE customers (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  name          TEXT NOT NULL,
  gstin         VARCHAR(15),
  address       JSONB,
  credit_limit  NUMERIC(14,2) DEFAULT 0,
  credit_days   SMALLINT DEFAULT 0,
  rating        NUMERIC(3,2)
);

CREATE TABLE leads (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  source        TEXT,
  company_name  TEXT NOT NULL,
  contact       JSONB,
  requirement   TEXT,
  est_value     NUMERIC(14,2),
  stage         TEXT NOT NULL DEFAULT 'new',   -- new/qualified/quotation/negotiation/won/lost
  owner_id      BIGINT REFERENCES users(id)
);

CREATE TABLE quotations (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lead_id       BIGINT REFERENCES leads(id),
  customer_id   BIGINT REFERENCES customers(id),
  quote_no      TEXT UNIQUE NOT NULL,
  valid_till    DATE,
  status        TEXT NOT NULL DEFAULT 'draft',
  total_amount  NUMERIC(14,2)
);

CREATE TABLE sales_orders (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  so_no         TEXT UNIQUE NOT NULL,
  customer_id   BIGINT NOT NULL REFERENCES customers(id),
  quotation_id  BIGINT REFERENCES quotations(id),
  so_date       DATE NOT NULL,
  due_on        DATE,
  status        TEXT NOT NULL DEFAULT 'confirmed',
  total_amount  NUMERIC(14,2) NOT NULL DEFAULT 0
);

CREATE TABLE sales_order_lines (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  so_id         BIGINT NOT NULL REFERENCES sales_orders(id) ON DELETE CASCADE,
  item_id       BIGINT NOT NULL REFERENCES items(id),
  qty           NUMERIC(14,3) NOT NULL,
  rate          NUMERIC(14,4) NOT NULL,
  tax_id        BIGINT REFERENCES taxes(id)
);

CREATE TABLE sales_invoices (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  invoice_no    TEXT UNIQUE NOT NULL,
  so_id         BIGINT REFERENCES sales_orders(id),
  customer_id   BIGINT NOT NULL REFERENCES customers(id),
  invoice_date  DATE NOT NULL,
  amount        NUMERIC(14,2) NOT NULL,
  irn           TEXT,                           -- e-invoice IRN
  due_on        DATE,
  status        TEXT NOT NULL DEFAULT 'unpaid'
);

CREATE TABLE dispatches (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  so_id         BIGINT NOT NULL REFERENCES sales_orders(id),
  vehicle_no    TEXT,
  eway_bill_no  TEXT,
  challan_no    TEXT,
  packing_list  JSONB,                          -- [{lot, cones, kg}]
  gate_out_at   TIMESTAMPTZ,
  status        TEXT NOT NULL DEFAULT 'scheduled'
);

CREATE TABLE communications (                   -- CRM history: whatsapp/email/call
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  entity        TEXT NOT NULL,                  -- lead/customer/vendor
  entity_id     BIGINT NOT NULL,
  channel       TEXT NOT NULL,
  direction     TEXT NOT NULL,                  -- in/out
  body          TEXT,
  at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  by_user       BIGINT REFERENCES users(id)
);

-- ---------------------------------------------------------------- Production & yarn

CREATE TABLE production_orders (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  prd_no        TEXT UNIQUE NOT NULL,
  so_id         BIGINT REFERENCES sales_orders(id),
  item_id       BIGINT NOT NULL REFERENCES items(id),   -- FG yarn spec
  qty_kg        NUMERIC(14,3) NOT NULL,
  due_on        DATE,
  priority      TEXT NOT NULL DEFAULT 'normal',
  status        TEXT NOT NULL DEFAULT 'scheduled'
);

CREATE TABLE production_stages (               -- master list of process stages
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name          TEXT NOT NULL,                 -- blow_room…packing, warping…finishing
  seq           SMALLINT NOT NULL
);

CREATE TABLE production_entries (              -- one row per machine+shift+stage; partitioned
  id            BIGINT GENERATED ALWAYS AS IDENTITY,
  prd_id        BIGINT REFERENCES production_orders(id),
  stage_id      BIGINT NOT NULL REFERENCES production_stages(id),
  machine_id    BIGINT NOT NULL REFERENCES machines(id),
  shift_id      BIGINT NOT NULL REFERENCES shifts(id),
  operator_id   BIGINT REFERENCES users(id),
  supervisor_id BIGINT REFERENCES users(id),
  started_at    TIMESTAMPTZ NOT NULL,
  ended_at      TIMESTAMPTZ,
  input_kg      NUMERIC(14,3) NOT NULL DEFAULT 0,
  output_kg     NUMERIC(14,3) NOT NULL DEFAULT 0,
  waste_kg      NUMERIC(14,3) NOT NULL DEFAULT 0,
  loss_reason   TEXT,
  quality_ref   BIGINT,                        -- FK → quality_checks
  previous_entry_id BIGINT,                    -- traceability chain
  PRIMARY KEY (id, started_at)
) PARTITION BY RANGE (started_at);

CREATE TABLE yarn_lots (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lot_no        TEXT UNIQUE NOT NULL,
  item_id       BIGINT NOT NULL REFERENCES items(id),
  count_spec    TEXT NOT NULL,                 -- 30s Combed
  blend         TEXT,
  shade         TEXT,
  batch_id      BIGINT REFERENCES item_batches(id),
  weight_kg     NUMERIC(14,3) NOT NULL,
  cones         INT NOT NULL,
  rack_id       BIGINT REFERENCES rack_locations(id),
  status        TEXT NOT NULL DEFAULT 'in_stock' -- in_stock/reserved/qc_hold/dispatched
);

CREATE TABLE yarn_cones (                      -- QR per cone
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  lot_id        BIGINT NOT NULL REFERENCES yarn_lots(id),
  cone_no       TEXT NOT NULL,
  weight_kg     NUMERIC(8,3),
  qr_code       TEXT UNIQUE,
  UNIQUE (lot_id, cone_no)
);

-- ---------------------------------------------------------------- Dyeing

CREATE TABLE dye_recipes (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code          TEXT NOT NULL,
  version       SMALLINT NOT NULL DEFAULT 1,
  shade         TEXT NOT NULL,
  chemicals     JSONB NOT NULL,                -- [{item_id, gpl}]
  UNIQUE (code, version)
);

CREATE TABLE dye_batches (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  batch_no      TEXT UNIQUE NOT NULL,
  recipe_id     BIGINT NOT NULL REFERENCES dye_recipes(id),
  fabric_kg     NUMERIC(14,3) NOT NULL,
  water_litres  NUMERIC(14,2),
  steam_kg      NUMERIC(14,2),
  chemical_cost NUMERIC(14,2),
  delta_e       NUMERIC(5,2),                  -- lab shade result
  status        TEXT NOT NULL DEFAULT 'in_process',
  reprocess_of  BIGINT REFERENCES dye_batches(id)
);

-- ---------------------------------------------------------------- Quality

CREATE TABLE quality_checks (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  check_type    TEXT NOT NULL,                 -- incoming/in_process/final/lab
  entity        TEXT NOT NULL,                 -- grn/lot/production_entry/dye_batch
  entity_id     TEXT NOT NULL,
  parameter     TEXT NOT NULL,                 -- uster_cv/rkm/moisture/neps/delta_e
  result_value  NUMERIC(12,4),
  standard      TEXT,
  passed        BOOLEAN,
  inspector_id  BIGINT REFERENCES users(id),
  checked_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  certificate_key TEXT                          -- S3
);

CREATE TABLE complaints (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  customer_id   BIGINT NOT NULL REFERENCES customers(id),
  lot_id        BIGINT REFERENCES yarn_lots(id),
  issue         TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'open',  -- open/capa_in_progress/closed
  capa          JSONB                           -- {root_cause, corrective, preventive, verified_by}
);

-- ---------------------------------------------------------------- HRMS & payroll

CREATE TABLE employees (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       BIGINT REFERENCES users(id),
  emp_no        TEXT UNIQUE NOT NULL,
  branch_id     BIGINT NOT NULL REFERENCES branches(id),
  department_id BIGINT REFERENCES departments(id),
  designation_id BIGINT REFERENCES designations(id),
  joined_on     DATE NOT NULL,
  exited_on     DATE,
  documents     JSONB,                          -- encrypted refs: aadhaar/pan/pf/esi
  salary_structure JSONB,                       -- {basic, hra, allowances[], deductions[]}
  bank_account  JSONB                           -- encrypted
);

CREATE TABLE attendance_logs (                 -- biometric/GPS/face events; partitioned
  employee_id   BIGINT NOT NULL REFERENCES employees(id),
  at            TIMESTAMPTZ NOT NULL,
  kind          TEXT NOT NULL,                 -- in/out
  source        TEXT NOT NULL,                 -- biometric/mobile_gps/face/manual
  geo           POINT,
  device_id     TEXT,
  PRIMARY KEY (employee_id, at)
) PARTITION BY RANGE (at);

CREATE TABLE leave_requests (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  employee_id   BIGINT NOT NULL REFERENCES employees(id),
  leave_type    TEXT NOT NULL,                 -- EL/CL/SL/LOP
  from_date     DATE NOT NULL,
  to_date       DATE NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending'
);

CREATE TABLE payroll_runs (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  period        DATE NOT NULL,                 -- first of month
  status        TEXT NOT NULL DEFAULT 'draft', -- draft/verified/disbursed
  totals        JSONB                           -- {gross, pf, esi, tds, net}
);

CREATE TABLE payslips (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  payroll_run_id BIGINT NOT NULL REFERENCES payroll_runs(id),
  employee_id   BIGINT NOT NULL REFERENCES employees(id),
  earnings      JSONB NOT NULL,
  deductions    JSONB NOT NULL,
  net_pay       NUMERIC(12,2) NOT NULL,
  paid_via      TEXT,                           -- bank_transfer/cash
  UNIQUE (payroll_run_id, employee_id)
);

CREATE TABLE loans_advances (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  employee_id   BIGINT NOT NULL REFERENCES employees(id),
  kind          TEXT NOT NULL,                 -- loan/advance/reimbursement
  amount        NUMERIC(12,2) NOT NULL,
  balance       NUMERIC(12,2) NOT NULL,
  emi           NUMERIC(12,2)
);

-- ---------------------------------------------------------------- Finance

CREATE TABLE chart_of_accounts (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  code          TEXT NOT NULL,
  name          TEXT NOT NULL,
  account_type  TEXT NOT NULL,                 -- asset/liability/income/expense/equity
  parent_id     BIGINT REFERENCES chart_of_accounts(id),
  UNIQUE (company_id, code)
);

CREATE TABLE cost_centers (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  name          TEXT NOT NULL                  -- Unit 1 Spinning, Dye House…
);

CREATE TABLE vouchers (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  voucher_no    TEXT UNIQUE NOT NULL,
  fy_id         BIGINT NOT NULL REFERENCES financial_years(id),
  voucher_type  TEXT NOT NULL,                 -- receipt/payment/journal/contra/sales/purchase
  voucher_date  DATE NOT NULL,
  narration     TEXT,
  created_by    BIGINT REFERENCES users(id),
  posted        BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE voucher_lines (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  voucher_id    BIGINT NOT NULL REFERENCES vouchers(id) ON DELETE CASCADE,
  account_id    BIGINT NOT NULL REFERENCES chart_of_accounts(id),
  cost_center_id BIGINT REFERENCES cost_centers(id),
  debit         NUMERIC(14,2) NOT NULL DEFAULT 0,
  credit        NUMERIC(14,2) NOT NULL DEFAULT 0,
  CHECK (debit >= 0 AND credit >= 0)
);

CREATE TABLE bank_accounts (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  bank_name     TEXT NOT NULL,
  account_no    TEXT NOT NULL,
  ifsc          VARCHAR(11),
  account_type  TEXT,                           -- current/od/cc
  coa_id        BIGINT NOT NULL REFERENCES chart_of_accounts(id)
);

CREATE TABLE bank_statements (                 -- imported via bank APIs for reconciliation
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  bank_account_id BIGINT NOT NULL REFERENCES bank_accounts(id),
  txn_date      DATE NOT NULL,
  amount        NUMERIC(14,2) NOT NULL,
  reference     TEXT,
  matched_voucher_id BIGINT REFERENCES vouchers(id)
);

CREATE TABLE budgets (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  fy_id         BIGINT NOT NULL REFERENCES financial_years(id),
  account_id    BIGINT NOT NULL REFERENCES chart_of_accounts(id),
  cost_center_id BIGINT REFERENCES cost_centers(id),
  amount        NUMERIC(14,2) NOT NULL
);

-- ---------------------------------------------------------------- Notifications & AI

CREATE TABLE notifications (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id       BIGINT NOT NULL REFERENCES users(id),
  channel       TEXT NOT NULL,                 -- push/whatsapp/sms/email/in_app
  title         TEXT NOT NULL,
  body          TEXT,
  sent_at       TIMESTAMPTZ,
  read_at       TIMESTAMPTZ
);

CREATE TABLE ai_insights (
  id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company_id    BIGINT NOT NULL REFERENCES companies(id),
  kind          TEXT NOT NULL,                 -- forecast/anomaly/recommendation/risk
  module        TEXT NOT NULL,
  title         TEXT NOT NULL,
  detail        TEXT,
  confidence    NUMERIC(5,2),
  payload       JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  dismissed_at  TIMESTAMPTZ
);

-- ---------------------------------------------------------------- Key indexes (sample)

CREATE INDEX idx_stock_ledger_item ON stock_ledger (item_id, moved_at DESC);
CREATE INDEX idx_prod_entries_machine ON production_entries (machine_id, started_at DESC);
CREATE INDEX idx_vouchers_date ON vouchers (voucher_date);
CREATE INDEX idx_sales_invoices_customer ON sales_invoices (customer_id, status);
CREATE INDEX idx_notifications_user_unread ON notifications (user_id) WHERE read_at IS NULL;
