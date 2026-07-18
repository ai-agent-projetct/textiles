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
  rbacOverrides: Partial<Record<ModuleId, Role[]>>;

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
  rbacOverrides: {} as Partial<Record<ModuleId, Role[]>>,
});

export const useErp = create<ErpState>()(
  persist(
    (set) => ({
      ...seeds(),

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
