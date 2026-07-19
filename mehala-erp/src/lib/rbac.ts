/**
 * Role Based Access Control (RBAC) configuration.
 *
 * Each module in the ERP declares which roles can access it. The sidebar and
 * route guard both read from this single source of truth. In production this
 * moves to the backend (roles/permissions tables) and is enforced per API —
 * see docs/architecture.md.
 */

export const ROLES = [
  "Chairman",
  "Managing Director",
  "CEO",
  "Factory Manager",
  "Production Manager",
  "Store Manager",
  "Purchase Manager",
  "Sales Manager",
  "Accounts",
  "HR",
  "Supervisor",
  "Operator",
  "Maintenance Engineer",
  "Quality Inspector",
  "Security",
  "Employee",
  "Customer",
  "Vendor",
  "Auditor",
  "Administrator",
] as const;

export type Role = (typeof ROLES)[number];

/** Roles with organisation-wide visibility. */
const EXECUTIVE: Role[] = [
  "Chairman",
  "Managing Director",
  "CEO",
  "Administrator",
  "Auditor",
];

export type ModuleId =
  | "dashboard"
  | "flow"
  | "docflow"
  | "service"
  | "tasks"
  | "clients"
  | "expenses"
  | "documents"
  | "cashbank"
  | "production"
  | "yarn"
  | "dyeing"
  | "quality"
  | "inventory"
  | "purchase"
  | "sales"
  | "crm"
  | "vendors"
  | "maintenance"
  | "hrms"
  | "finance"
  | "reports"
  | "imports"
  | "gst"
  | "audit"
  | "ai"
  | "masters"
  | "admin";

export const MODULE_ACCESS: Record<ModuleId, Role[]> = {
  dashboard: [...ROLES],
  flow: [...ROLES],
  docflow: [
    ...EXECUTIVE,
    "Factory Manager",
    "Sales Manager",
    "Purchase Manager",
    "Store Manager",
    "Accounts",
  ],
  service: [...EXECUTIVE, "Sales Manager", "Factory Manager", "Supervisor"],
  tasks: [
    ...EXECUTIVE,
    "Factory Manager",
    "Production Manager",
    "Supervisor",
    "Operator",
    "Maintenance Engineer",
    "Quality Inspector",
    "Store Manager",
  ],
  clients: [...EXECUTIVE, "Sales Manager", "Accounts"],
  expenses: [...EXECUTIVE, "Accounts", "Factory Manager", "HR", "Store Manager"],
  cashbank: [...EXECUTIVE, "Accounts"],
  documents: [
    ...EXECUTIVE,
    "Factory Manager",
    "Production Manager",
    "Sales Manager",
    "Purchase Manager",
    "Maintenance Engineer",
    "Accounts",
    "HR",
  ],
  production: [
    ...EXECUTIVE,
    "Factory Manager",
    "Production Manager",
    "Supervisor",
    "Operator",
  ],
  yarn: [
    ...EXECUTIVE,
    "Factory Manager",
    "Production Manager",
    "Store Manager",
    "Supervisor",
  ],
  dyeing: [
    ...EXECUTIVE,
    "Factory Manager",
    "Production Manager",
    "Supervisor",
    "Quality Inspector",
  ],
  quality: [
    ...EXECUTIVE,
    "Factory Manager",
    "Production Manager",
    "Quality Inspector",
    "Supervisor",
  ],
  inventory: [
    ...EXECUTIVE,
    "Factory Manager",
    "Store Manager",
    "Purchase Manager",
    "Production Manager",
  ],
  purchase: [...EXECUTIVE, "Factory Manager", "Purchase Manager", "Store Manager", "Accounts"],
  sales: [...EXECUTIVE, "Sales Manager", "Accounts"],
  crm: [...EXECUTIVE, "Sales Manager"],
  vendors: [...EXECUTIVE, "Purchase Manager", "Accounts", "Vendor"],
  maintenance: [
    ...EXECUTIVE,
    "Factory Manager",
    "Maintenance Engineer",
    "Production Manager",
    "Supervisor",
  ],
  hrms: [...EXECUTIVE, "HR", "Factory Manager", "Employee", "Supervisor"],
  finance: [...EXECUTIVE, "Accounts"],
  reports: [
    ...EXECUTIVE,
    "Factory Manager",
    "Production Manager",
    "Sales Manager",
    "Purchase Manager",
    "Store Manager",
    "Accounts",
    "HR",
  ],
  imports: [
    ...EXECUTIVE,
    "Factory Manager",
    "Store Manager",
    "Purchase Manager",
    "Accounts",
    "HR",
  ],
  gst: [...EXECUTIVE, "Accounts"],
  audit: [...EXECUTIVE, "Accounts"],
  ai: [
    ...EXECUTIVE,
    "Factory Manager",
    "Production Manager",
    "Sales Manager",
    "Purchase Manager",
    "Accounts",
  ],
  masters: [...EXECUTIVE, "Factory Manager", "HR", "Accounts"],
  admin: ["Administrator", "Chairman", "Managing Director"],
};

export function canAccess(role: Role | null, module: ModuleId): boolean {
  if (!role) return false;
  return MODULE_ACCESS[module].includes(role);
}
