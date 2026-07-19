"use client";

/**
 * HR portal store — separate login, leave workflow, payslip dispatch log and
 * salary bank-transfer batches. Persisted independently from the main ERP so
 * the HR portal has its own session, but the data (leave approvals, payroll
 * totals) is read by the main Admin/Accounts/CEO views too.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { HR_EMPLOYEES, type HrEmployee } from "@/lib/hr-data";

export type HrRole = "HR Manager" | "HR Executive" | "Manager" | "CEO" | "Admin";

export interface HrUser {
  name: string;
  role: HrRole;
}

export type LeaveType = "EL" | "CL" | "SL" | "LOP";
export interface LeaveRequest {
  id: string;
  empId: string;
  empName: string;
  type: LeaveType;
  from: string;
  to: string;
  days: number;
  reason: string;
  status: "Pending" | "Approved by Manager" | "Approved" | "Rejected";
  appliedOn: string;
}

export interface PayslipSend {
  id: string;
  empId: string;
  empName: string;
  channel: "WhatsApp" | "Email";
  month: string;
  netPay: number;
  at: string;
}

export interface TransferBatch {
  id: string;
  month: string;
  count: number;
  total: number;
  bankFile: string;
  status: "Draft" | "Sent to Bank" | "Processed";
  at: string;
}

const SEED_LEAVE: LeaveRequest[] = [
  { id: "LV-2201", empId: "EMP-0412", empName: "R. Muthukumar", type: "EL", from: "2026-07-22", to: "2026-07-24", days: 3, reason: "Family function", status: "Pending", appliedOn: "2026-07-17" },
  { id: "LV-2202", empId: "EMP-0467", empName: "S. Kavitha", type: "SL", from: "2026-07-16", to: "2026-07-16", days: 1, reason: "Fever", status: "Approved by Manager", appliedOn: "2026-07-16" },
  { id: "LV-2203", empId: "EMP-0299", empName: "P. Lakshmi", type: "CL", from: "2026-07-18", to: "2026-07-19", days: 2, reason: "Personal work", status: "Pending", appliedOn: "2026-07-17" },
  { id: "LV-2204", empId: "EMP-0733", empName: "S. Bharath", type: "LOP", from: "2026-07-14", to: "2026-07-14", days: 1, reason: "Unapproved absence", status: "Approved", appliedOn: "2026-07-15" },
];

let seq = 5000;
const uid = (p: string) => `${p}${(seq++).toString(36)}`;

interface HrState {
  user: HrUser | null;
  employees: HrEmployee[];
  leave: LeaveRequest[];
  payslipLog: PayslipSend[];
  transfers: TransferBatch[];

  login: (u: HrUser) => void;
  logout: () => void;
  updateEmployee: (id: string, patch: Partial<HrEmployee>) => void;
  applyLeave: (l: Omit<LeaveRequest, "id" | "appliedOn" | "status">) => void;
  advanceLeave: (id: string, decision: "approve" | "reject", by: HrRole) => void;
  logPayslip: (s: Omit<PayslipSend, "id" | "at">) => void;
  addTransfer: (t: Omit<TransferBatch, "id" | "at">) => void;
  setTransferStatus: (id: string, status: TransferBatch["status"]) => void;
  reset: () => void;
}

const seed = () => ({
  employees: [...HR_EMPLOYEES],
  leave: [...SEED_LEAVE],
  payslipLog: [] as PayslipSend[],
  transfers: [] as TransferBatch[],
});

export const useHr = create<HrState>()(
  persist(
    (set) => ({
      user: null,
      ...seed(),

      login: (u) => set({ user: u }),
      logout: () => set({ user: null }),

      updateEmployee: (id, patch) =>
        set((s) => ({ employees: s.employees.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),

      applyLeave: (l) =>
        set((s) => ({
          leave: [{ ...l, id: uid("LV-"), status: "Pending", appliedOn: "2026-07-19" }, ...s.leave],
        })),

      advanceLeave: (id, decision, by) =>
        set((s) => ({
          leave: s.leave.map((l) => {
            if (l.id !== id) return l;
            if (decision === "reject") return { ...l, status: "Rejected" as const };
            // Manager approves first, then HR/Admin gives final approval.
            if (l.status === "Pending" && by === "Manager") return { ...l, status: "Approved by Manager" as const };
            return { ...l, status: "Approved" as const };
          }),
        })),

      logPayslip: (p) => set((s) => ({ payslipLog: [{ ...p, id: uid("PS-"), at: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) }, ...s.payslipLog] })),

      addTransfer: (t) => set((s) => ({ transfers: [{ ...t, id: uid("BT-"), at: new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) }, ...s.transfers] })),
      setTransferStatus: (id, status) => set((s) => ({ transfers: s.transfers.map((t) => (t.id === id ? { ...t, status } : t)) })),

      reset: () => set(seed()),
    }),
    { name: "mehala-erp-hr-v1" }
  )
);

export function leaveStatusTone(status: LeaveRequest["status"]): "success" | "warning" | "danger" | "info" {
  if (status === "Approved") return "success";
  if (status === "Rejected") return "danger";
  if (status === "Approved by Manager") return "info";
  return "warning";
}
