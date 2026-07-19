"use client";

/**
 * Daily Tasks / Job Cards — shop-floor daily work assignment (Odoo work
 * orders / SAP B1 production operations / Frappe Job Card pattern).
 *
 * Each task captures the day's work, the machinery used, the operator and
 * supervisor, and target-vs-actual productivity. Assignment and edits are
 * role-gated (see canAssignTasks / canEditTask / canUpdateProgress) and every
 * change is written to an immutable per-task changelog so the full history is
 * viewable.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Role } from "@/lib/rbac";

export type TaskStatus = "Assigned" | "In Progress" | "Completed" | "On Hold";
export type TaskPriority = "High" | "Normal" | "Low";

export interface TaskChange {
  at: string;
  by: string;
  byRole: string;
  action: string;
}

export interface DailyTask {
  id: string;
  date: string;
  shift: "A" | "B" | "C" | "General";
  work: string;
  stage: string;
  machine: string;
  assignee: string;
  supervisor: string;
  assignedBy: string;
  targetQty: number;
  actualQty: number;
  uom: string;
  status: TaskStatus;
  priority: TaskPriority;
  remarks: string;
  changelog: TaskChange[];
}

/** Roles that may create/assign and fully edit tasks. */
const ASSIGNERS: Role[] = [
  "Chairman", "Managing Director", "CEO", "Administrator",
  "Factory Manager", "Production Manager", "Supervisor",
];

export function canAssignTasks(role: Role | null): boolean {
  return !!role && ASSIGNERS.includes(role);
}
export function canEditTask(role: Role | null): boolean {
  return canAssignTasks(role);
}
/** Operators can update progress (actual qty & status) on their tasks. */
export function canUpdateProgress(role: Role | null): boolean {
  return canAssignTasks(role) || role === "Operator";
}

const now = () => new Date().toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

const SEED: DailyTask[] = [
  { id: "TSK-3401", date: "2026-07-19", shift: "A", work: "Run 30s combed lot L-2293 — maintain 94% efficiency", stage: "Ring Frame", machine: "RF-03 (LR-9AX)", assignee: "R. Muthukumar", supervisor: "T. Ilango", assignedBy: "T. Ilango (Supervisor)", targetQty: 620, actualQty: 512, uom: "kg", status: "In Progress", priority: "High", remarks: "Watch spindle 44–52 breakage", changelog: [{ at: "19 Jul 06:05", by: "T. Ilango", byRole: "Supervisor", action: "Task created & assigned to R. Muthukumar" }, { at: "19 Jul 10:20", by: "R. Muthukumar", byRole: "Operator", action: "Progress updated: 512 kg, status In Progress" }] },
  { id: "TSK-3402", date: "2026-07-19", shift: "A", work: "Carding — DK-903 #7 wire cleaning + sliver CV check", stage: "Carding", machine: "DK-903 #7", assignee: "M. Selvam", supervisor: "V. Prakash", assignedBy: "V. Prakash (Supervisor)", targetQty: 1650, actualQty: 1650, uom: "kg", status: "Completed", priority: "Normal", remarks: "CV% 3.7 — within limit", changelog: [{ at: "19 Jul 06:02", by: "V. Prakash", byRole: "Supervisor", action: "Task created & assigned to M. Selvam" }, { at: "19 Jul 13:40", by: "M. Selvam", byRole: "Operator", action: "Marked Completed: 1,650 kg" }] },
  { id: "TSK-3403", date: "2026-07-19", shift: "A", work: "Comber E-86 #8 — noil% correction to 16.0 target", stage: "Comber", machine: "E-86 #8", assignee: "K. Ramesh", supervisor: "T. Ilango", assignedBy: "T. Ilango (Supervisor)", targetQty: 1550, actualQty: 980, uom: "kg", status: "In Progress", priority: "High", remarks: "Noil running 16.5% — adjust nipper gauge", changelog: [{ at: "19 Jul 06:08", by: "T. Ilango", byRole: "Supervisor", action: "Task created & assigned to K. Ramesh" }] },
  { id: "TSK-3404", date: "2026-07-19", shift: "A", work: "Auto Coner AC-03 — splice quality audit every 2 hrs", stage: "Auto Coner", machine: "AC-03 (X6)", assignee: "D. Naveen", supervisor: "R. Sathish", assignedBy: "R. Sathish (Supervisor)", targetQty: 16, actualQty: 6, uom: "audits", status: "In Progress", priority: "Normal", remarks: "", changelog: [{ at: "19 Jul 06:10", by: "R. Sathish", byRole: "Supervisor", action: "Task created & assigned to D. Naveen" }] },
  { id: "TSK-3405", date: "2026-07-19", shift: "A", work: "RF-14 breakdown — assist maintenance, restart & log downtime", stage: "Maintenance", machine: "RF-14", assignee: "E. Manoj", supervisor: "T. Ilango", assignedBy: "Factory Manager", targetQty: 1, actualQty: 0, uom: "job", status: "On Hold", priority: "High", remarks: "Awaiting spindle drive spare", changelog: [{ at: "19 Jul 07:15", by: "V. Kumar", byRole: "Managing Director", action: "Escalated & assigned to E. Manoj" }, { at: "19 Jul 09:00", by: "E. Manoj", byRole: "Maintenance Engineer", action: "Put On Hold — spare pending" }] },
  { id: "TSK-3406", date: "2026-07-19", shift: "B", work: "Blow room — mixing MX-119 laydown as per plan", stage: "Blow Room", machine: "BR Line-1", assignee: "S. Kannan", supervisor: "K. Vel", assignedBy: "K. Vel (Supervisor)", targetQty: 21000, actualQty: 0, uom: "kg", status: "Assigned", priority: "Normal", remarks: "Start after shift changeover", changelog: [{ at: "19 Jul 11:30", by: "K. Vel", byRole: "Supervisor", action: "Task created & assigned to S. Kannan for Shift B" }] },
];

let seq = 3406;
interface TasksState {
  tasks: DailyTask[];
  addTask: (t: Omit<DailyTask, "id" | "changelog">, by: string, byRole: string) => void;
  editTask: (id: string, patch: Partial<DailyTask>, by: string, byRole: string, summary: string) => void;
  reset: () => void;
}

const seed = () => ({ tasks: [...SEED] });

export const useTasks = create<TasksState>()(
  persist(
    (set) => ({
      ...seed(),
      addTask: (t, by, byRole) =>
        set((s) => ({
          tasks: [
            { ...t, id: `TSK-${++seq}`, changelog: [{ at: now(), by, byRole, action: `Task created & assigned to ${t.assignee}` }] },
            ...s.tasks,
          ],
        })),
      editTask: (id, patch, by, byRole, summary) =>
        set((s) => ({
          tasks: s.tasks.map((t) =>
            t.id === id
              ? { ...t, ...patch, changelog: [...t.changelog, { at: now(), by, byRole, action: summary }] }
              : t
          ),
        })),
      reset: () => set(seed()),
    }),
    { name: "mehala-erp-tasks-v1" }
  )
);
