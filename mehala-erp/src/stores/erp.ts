"use client";

/**
 * Live ERP data store. Seeds from the demo data layer and holds every
 * collection the UI mutates — new orders, batches, work orders, vouchers,
 * RBAC overrides — persisted per browser so created records survive reloads.
 * In production these actions become React Query mutations against the API.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  dyeBatches as seedDye, employees as seedEmp, inventory as seedInv,
  leads as seedLeads, ledgerEntries as seedLedger, machines as seedMachines,
  pendingApprovalsList as seedApprovals, productionOrders as seedPrd,
  purchaseOrders as seedPo, qualityChecks as seedQc, salesOrders as seedSo,
  vendors as seedVendors, workOrders as seedWo, yarnLots as seedLots,
  type Approval, type DyeBatch, type Employee, type InventoryItem, type Lead,
  type LedgerEntry, type Machine, type ProductionOrder, type PurchaseOrder,
  type QualityCheck, type SalesOrder, type Vendor, type WorkOrder, type YarnLot,
} from "@/lib/data";
import { MODULE_ACCESS, type ModuleId, type Role } from "@/lib/rbac";

export interface Invoice {
  id: string;
  customer: string;
  so: string;
  amount: number;
  date: string;
  irn: string;
  status: "Unpaid" | "Paid";
}

export interface Expense {
  id: string;
  date: string;
  category: string;
  costCenter: string;
  description: string;
  amount: number;
  paidVia: string;
  status: "Pending Approval" | "Approved" | "Paid";
}

export interface DocFile {
  id: string;
  name: string;
  type: "Contract" | "Certificate" | "Drawing" | "Invoice" | "License" | "Manual" | "Policy";
  linkedKind: "Client" | "Vendor" | "Machine" | "Order" | "Company";
  linkedTo: string;
  version: string;
  uploadedBy: string;
  date: string;
  fileName: string;
}

const SEED_EXPENSES: Expense[] = [
  { id: "EXP-0341", date: "2026-07-16", category: "Power & Fuel", costCenter: "Unit 1 — Spinning", description: "Diesel for DG set — 400 L (power cut backup)", amount: 38200, paidVia: "HDFC CA-2291", status: "Paid" },
  { id: "EXP-0340", date: "2026-07-15", category: "Repairs & Maintenance", costCenter: "Unit 2 — Spinning", description: "RF-14 spindle drive spares (local purchase)", amount: 48000, paidVia: "Petty Cash", status: "Approved" },
  { id: "EXP-0339", date: "2026-07-15", category: "Freight & Logistics", costCenter: "Sales", description: "Local freight — Balaji Knits delivery (part load)", amount: 8400, paidVia: "Petty Cash", status: "Paid" },
  { id: "EXP-0338", date: "2026-07-14", category: "Staff Welfare", costCenter: "HR", description: "Canteen provisions — week 29", amount: 64500, paidVia: "ICICI CA-8804", status: "Paid" },
  { id: "EXP-0337", date: "2026-07-14", category: "Professional Fees", costCenter: "Accounts", description: "GST consultant retainer — July", amount: 25000, paidVia: "HDFC CA-2291", status: "Pending Approval" },
  { id: "EXP-0336", date: "2026-07-12", category: "Travel", costCenter: "Sales", description: "Ludhiana customer visit — K. Srinivas (Kansal recovery)", amount: 31800, paidVia: "Corporate Card", status: "Approved" },
];

const SEED_DOCUMENTS: DocFile[] = [
  { id: "DOC-118", name: "Rate contract — Shankar-6 FY27", type: "Contract", linkedKind: "Vendor", linkedTo: "Guntur Cotton Traders", version: "v2", uploadedBy: "Purchase Dept", date: "2026-04-02", fileName: "gct-rate-contract-fy27.pdf" },
  { id: "DOC-117", name: "Supply agreement — Sri Ganga 30s", type: "Contract", linkedKind: "Client", linkedTo: "Sri Ganga Fabrics", version: "v1", uploadedBy: "Sales Desk", date: "2026-06-20", fileName: "sriganga-supply-agreement.pdf" },
  { id: "DOC-116", name: "Quality certificate — Lot L-2286", type: "Certificate", linkedKind: "Client", linkedTo: "Meenakshi Mills", version: "v1", uploadedBy: "QA Lab", date: "2026-07-11", fileName: "qc-cert-0912.pdf" },
  { id: "DOC-115", name: "LR-9AX ring frame — spindle assembly drawing", type: "Drawing", linkedKind: "Machine", linkedTo: "RF-14", version: "Rev C", uploadedBy: "Engineering", date: "2026-07-16", fileName: "lr9ax-spindle-assembly-revC.dwg" },
  { id: "DOC-114", name: "Factory layout — Unit 2 machine placement", type: "Drawing", linkedKind: "Company", linkedTo: "Unit 2", version: "Rev F", uploadedBy: "Engineering", date: "2026-05-30", fileName: "unit2-layout-revF.dwg" },
  { id: "DOC-113", name: "Compressor C-2 — service manual", type: "Manual", linkedKind: "Machine", linkedTo: "CMP-2", version: "OEM", uploadedBy: "Engineering", date: "2025-11-12", fileName: "atlas-copco-c2-manual.pdf" },
  { id: "DOC-112", name: "Export packing spec — Ravenna SpA", type: "Drawing", linkedKind: "Order", linkedTo: "SO-1191", version: "v3", uploadedBy: "Packing", date: "2026-07-08", fileName: "ravenna-packing-spec-v3.pdf" },
  { id: "DOC-111", name: "Factory license — TN Factories Act", type: "License", linkedKind: "Company", linkedTo: "Tiruppur HQ", version: "2026", uploadedBy: "HR", date: "2026-01-05", fileName: "factory-license-2026.pdf" },
  { id: "DOC-110", name: "Fire & burglary policy — plant & stock", type: "Policy", linkedKind: "Company", linkedTo: "All Units", version: "FY27", uploadedBy: "Accounts", date: "2026-04-01", fileName: "insurance-fy27.pdf" },
  { id: "DOC-109", name: "Kansal Textiles — credit approval note", type: "Contract", linkedKind: "Client", linkedTo: "Kansal Textiles", version: "v1", uploadedBy: "Accounts", date: "2026-02-14", fileName: "kansal-credit-note.pdf" },
];

export const LEAD_STAGES = ["New", "Qualified", "Quotation", "Negotiation", "Won", "Lost"] as const;

/** Next sequential id like PRD-0924 from the highest existing suffix. */
export function nextId(prefix: string, existing: { id: string }[], pad = 4): string {
  const max = existing.reduce((m, x) => {
    const n = parseInt(x.id.replace(/^\D+/, ""), 10);
    return isNaN(n) ? m : Math.max(m, n);
  }, 0);
  return `${prefix}${String(max + 1).padStart(pad, "0")}`;
}

interface ErpState {
  productionOrders: ProductionOrder[];
  yarnLots: YarnLot[];
  dyeBatches: DyeBatch[];
  qualityChecks: QualityCheck[];
  purchaseOrders: PurchaseOrder[];
  salesOrders: SalesOrder[];
  invoices: Invoice[];
  leads: Lead[];
  vendors: Vendor[];
  workOrders: WorkOrder[];
  machines: Machine[];
  employees: Employee[];
  ledgerEntries: LedgerEntry[];
  inventory: InventoryItem[];
  approvals: Approval[];
  expenses: Expense[];
  documents: DocFile[];
  rbacOverrides: Partial<Record<ModuleId, Role[]>>;

  addExpense: (e: Expense) => void;
  setExpenseStatus: (id: string, status: Expense["status"]) => void;
  addDocument: (d: DocFile) => void;
  addProductionOrder: (o: ProductionOrder) => void;
  updateLot: (lot: string, patch: Partial<YarnLot>) => void;
  addDyeBatch: (b: DyeBatch) => void;
  addQualityCheck: (q: QualityCheck) => void;
  addPurchaseOrder: (p: PurchaseOrder) => void;
  setPoStatus: (id: string, status: PurchaseOrder["status"]) => void;
  addSalesOrder: (s: SalesOrder) => void;
  addInvoice: (i: Invoice) => void;
  addLead: (l: Lead) => void;
  moveLead: (id: string, dir: 1 | -1) => void;
  addVendor: (v: Vendor) => void;
  addWorkOrder: (w: WorkOrder) => void;
  setMachineStatus: (code: string, status: Machine["status"]) => void;
  addEmployee: (e: Employee) => void;
  addVoucher: (v: LedgerEntry) => void;
  updateItem: (code: string, patch: Partial<InventoryItem>) => void;
  approve: (id: string) => void;
  toggleRbac: (module: ModuleId, role: Role) => void;
  resetDemo: () => void;
}

const seeds = () => ({
  productionOrders: [...seedPrd],
  yarnLots: [...seedLots],
  dyeBatches: [...seedDye],
  qualityChecks: [...seedQc],
  purchaseOrders: [...seedPo],
  salesOrders: [...seedSo],
  invoices: [] as Invoice[],
  leads: [...seedLeads],
  vendors: [...seedVendors],
  workOrders: [...seedWo],
  machines: [...seedMachines],
  employees: [...seedEmp],
  ledgerEntries: [...seedLedger],
  inventory: [...seedInv],
  approvals: [...seedApprovals],
  expenses: [...SEED_EXPENSES],
  documents: [...SEED_DOCUMENTS],
  rbacOverrides: {} as Partial<Record<ModuleId, Role[]>>,
});

export const useErp = create<ErpState>()(
  persist(
    (set) => ({
      ...seeds(),

      addExpense: (e) => set((s) => ({ expenses: [e, ...s.expenses] })),
      setExpenseStatus: (id, status) =>
        set((s) => ({
          expenses: s.expenses.map((e) => (e.id === id ? { ...e, status } : e)),
        })),
      addDocument: (d) => set((s) => ({ documents: [d, ...s.documents] })),
      addProductionOrder: (o) =>
        set((s) => ({ productionOrders: [o, ...s.productionOrders] })),
      updateLot: (lot, patch) =>
        set((s) => ({
          yarnLots: s.yarnLots.map((l) => (l.lot === lot ? { ...l, ...patch } : l)),
        })),
      addDyeBatch: (b) => set((s) => ({ dyeBatches: [b, ...s.dyeBatches] })),
      addQualityCheck: (q) =>
        set((s) => ({ qualityChecks: [q, ...s.qualityChecks] })),
      addPurchaseOrder: (p) =>
        set((s) => ({ purchaseOrders: [p, ...s.purchaseOrders] })),
      setPoStatus: (id, status) =>
        set((s) => ({
          purchaseOrders: s.purchaseOrders.map((p) =>
            p.id === id ? { ...p, status } : p
          ),
        })),
      addSalesOrder: (so) => set((s) => ({ salesOrders: [so, ...s.salesOrders] })),
      addInvoice: (i) => set((s) => ({ invoices: [i, ...s.invoices] })),
      addLead: (l) => set((s) => ({ leads: [l, ...s.leads] })),
      moveLead: (id, dir) =>
        set((s) => ({
          leads: s.leads.map((l) => {
            if (l.id !== id) return l;
            const idx = LEAD_STAGES.indexOf(l.stage);
            const next = Math.min(LEAD_STAGES.length - 2, Math.max(0, idx + dir));
            return { ...l, stage: LEAD_STAGES[next] };
          }),
        })),
      addVendor: (v) => set((s) => ({ vendors: [v, ...s.vendors] })),
      addWorkOrder: (w) => set((s) => ({ workOrders: [w, ...s.workOrders] })),
      setMachineStatus: (code, status) =>
        set((s) => ({
          machines: s.machines.map((m) => (m.code === code ? { ...m, status } : m)),
        })),
      addEmployee: (e) => set((s) => ({ employees: [...s.employees, e] })),
      addVoucher: (v) => set((s) => ({ ledgerEntries: [v, ...s.ledgerEntries] })),
      updateItem: (code, patch) =>
        set((s) => ({
          inventory: s.inventory.map((i) => (i.code === code ? { ...i, ...patch } : i)),
        })),
      approve: (id) =>
        set((s) => ({ approvals: s.approvals.filter((a) => a.id !== id) })),
      toggleRbac: (module, role) =>
        set((s) => {
          const current = s.rbacOverrides[module] ?? MODULE_ACCESS[module];
          const next = current.includes(role)
            ? current.filter((r) => r !== role)
            : [...current, role];
          return { rbacOverrides: { ...s.rbacOverrides, [module]: next } };
        }),
      resetDemo: () => set(seeds()),
    }),
    { name: "mehala-erp-data-v1" }
  )
);

/** Effective module access = admin overrides (if any) else the RBAC default. */
export function effectiveAccess(
  overrides: Partial<Record<ModuleId, Role[]>>,
  module: ModuleId
): Role[] {
  return overrides[module] ?? MODULE_ACCESS[module];
}
