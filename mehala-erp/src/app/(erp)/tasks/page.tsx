"use client";

import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { useAuth } from "@/stores/auth";
import { useErp } from "@/stores/erp";
import {
  canAssignTasks, canEditTask, canUpdateProgress, useTasks,
  type DailyTask, type TaskStatus,
} from "@/stores/tasks";
import { formatNumber } from "@/lib/utils";
import {
  ClipboardList, Activity, CheckCircle2, PauseCircle, Plus, History,
  Pencil, Lock, FileSpreadsheet,
} from "lucide-react";

const OPERATORS = ["R. Muthukumar", "M. Selvam", "K. Ramesh", "D. Naveen", "S. Kannan", "G. Arun", "P. Dinesh", "J. Vimal", "E. Manoj"];
const SUPERVISORS = ["V. Prakash", "T. Ilango", "R. Sathish", "K. Vel", "S. Hari"];
const STAGES = ["Blow Room", "Carding", "Draw Frame", "Comber", "Simplex", "Ring Frame", "Open End", "Auto Coner", "Cone Packing", "Maintenance", "Quality"];

export default function TasksPage() {
  const user = useAuth((s) => s.user);
  const machines = useErp((s) => s.machines);
  const tasks = useTasks((s) => s.tasks);
  const addTask = useTasks((s) => s.addTask);
  const editTask = useTasks((s) => s.editTask);
  const push = useToast((s) => s.push);

  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [assignOpen, setAssignOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<DailyTask | null>(null);
  const [progressTarget, setProgressTarget] = useState<DailyTask | null>(null);
  const [historyTarget, setHistoryTarget] = useState<DailyTask | null>(null);

  const role = user?.role ?? null;
  const mayAssign = canAssignTasks(role);
  const mayEdit = canEditTask(role);
  const mayProgress = canUpdateProgress(role);
  const who = `${user?.name ?? "User"} (${user?.role ?? "-"})`;

  const filtered = useMemo(
    () =>
      tasks.filter((t) => {
        if (statusFilter !== "All" && t.status !== statusFilter) return false;
        return `${t.id} ${t.work} ${t.machine} ${t.assignee} ${t.stage} ${t.supervisor}`.toLowerCase().includes(q.toLowerCase());
      }),
    [tasks, q, statusFilter]
  );

  const inProgress = tasks.filter((t) => t.status === "In Progress").length;
  const completed = tasks.filter((t) => t.status === "Completed").length;
  const onHold = tasks.filter((t) => t.status === "On Hold").length;
  const prod = (() => {
    const rel = tasks.filter((t) => t.targetQty > 0 && t.uom === "kg");
    const tgt = rel.reduce((s, t) => s + t.targetQty, 0);
    const act = rel.reduce((s, t) => s + t.actualQty, 0);
    return tgt ? Math.round((act / tgt) * 100) : 0;
  })();

  const machineOptions = machines.map((m) => `${m.code} (${m.name})`);

  const exportTasks = () =>
    downloadExcel({
      filename: "daily-tasks-19jul2026",
      sheetName: "Daily Tasks",
      title: "Daily Task Report — 19 Jul 2026 · Mehala Carona Textiles Pvt Ltd",
      columns: [
        { header: "Task", key: "id" }, { header: "Shift", key: "shift" }, { header: "Work", key: "work", width: 44 },
        { header: "Stage", key: "stage" }, { header: "Machine", key: "machine", width: 20 }, { header: "Assignee", key: "assignee" },
        { header: "Supervisor", key: "supervisor" }, { header: "Assigned By", key: "assignedBy", width: 22 },
        { header: "Target", key: "targetQty" }, { header: "Actual", key: "actualQty" }, { header: "UoM", key: "uom" },
        { header: "Status", key: "status" }, { header: "Priority", key: "priority" },
      ],
      rows: tasks.map((t) => ({ ...t })),
    });

  return (
    <>
      <PageHeader
        title="Daily Tasks & Job Cards"
        description="Every day's work — machinery used, operator and target-vs-actual productivity. Assignment & edits are role-controlled with a full change history."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportTasks}><FileSpreadsheet className="h-4 w-4" /> Export</Button>
            {mayAssign ? (
              <Button size="sm" onClick={() => setAssignOpen(true)}><Plus className="h-4 w-4" /> Assign task</Button>
            ) : (
              <Button size="sm" variant="outline" disabled title="Only supervisors & managers can assign"><Lock className="h-4 w-4" /> Assign task</Button>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Tasks Today" value={`${tasks.length}`} icon={ClipboardList} sub={`${inProgress} in progress · ${onHold} on hold`} />
        <KpiCard label="Completed" value={`${completed}`} icon={CheckCircle2} sub={`${Math.round((completed / tasks.length) * 100)}% done`} tone="success" />
        <KpiCard label="On Hold" value={`${onHold}`} icon={PauseCircle} sub="need attention" tone={onHold > 0 ? "warning" : "success"} />
        <KpiCard label="Productivity" value={`${prod}%`} icon={Activity} sub="actual vs target (kg tasks)" tone={prod >= 90 ? "success" : "warning"} />
      </div>

      <Card className={mayAssign ? "border-primary/30 bg-accent/40" : "border-muted bg-muted/30"}>
        <CardContent className="flex flex-wrap items-center gap-2 py-3 text-xs">
          <span className="font-semibold">You are signed in as {who}.</span>
          <span className="text-muted-foreground">
            {mayAssign
              ? "You can assign new tasks, edit any task and update progress."
              : mayProgress
                ? "You can update progress (actual output & status) on your tasks, but only supervisors/managers can assign or reassign."
                : "You have view-only access to daily tasks."}
          </span>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="py-3">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {["All", "Assigned", "In Progress", "Completed", "On Hold"].map((s) => (
                <Button key={s} variant={statusFilter === s ? "default" : "outline"} size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => setStatusFilter(s)}>{s}</Button>
              ))}
            </div>
            <Input placeholder="Search work, machine, operator…" value={q} onChange={(e) => setQ(e.target.value)} className="w-64" />
          </div>
          <Table>
            <THead>
              <TR>
                <TH>Task</TH><TH>Shift</TH><TH>Work</TH><TH>Machine</TH><TH>Assignee</TH>
                <TH>Productivity</TH><TH>Assigned By</TH><TH>Status</TH><TH>Actions</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((t) => {
                const pct = t.targetQty ? Math.round((t.actualQty / t.targetQty) * 100) : 0;
                return (
                  <TR key={t.id}>
                    <TD className="font-semibold text-primary">{t.id}</TD>
                    <TD><Badge tone="muted">{t.shift}</Badge></TD>
                    <TD className="max-w-[260px]">
                      <p className="truncate font-medium">{t.work}</p>
                      <p className="text-[11px] text-muted-foreground">{t.stage} · {t.priority} priority</p>
                    </TD>
                    <TD className="font-mono text-[11px]">{t.machine}</TD>
                    <TD>
                      <p className="font-medium">{t.assignee}</p>
                      <p className="text-[11px] text-muted-foreground">Sup: {t.supervisor}</p>
                    </TD>
                    <TD>
                      <div className="flex items-center gap-2">
                        <Progress value={pct} className="w-16" tone={pct >= 90 ? "success" : pct >= 50 ? "primary" : "warning"} />
                        <span className="whitespace-nowrap text-[11px] font-medium">{formatNumber(t.actualQty)}/{formatNumber(t.targetQty)} {t.uom}</span>
                      </div>
                    </TD>
                    <TD className="text-[11px] text-muted-foreground">{t.assignedBy}</TD>
                    <TD><Badge tone={statusTone(t.status)}>{t.status}</Badge></TD>
                    <TD>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Change history" onClick={() => setHistoryTarget(t)}>
                          <History className="h-3.5 w-3.5" />
                        </Button>
                        {mayProgress && t.status !== "Completed" && (
                          <Button size="sm" variant="outline" className="h-7 px-2 text-[10px]" onClick={() => setProgressTarget(t)}>Update</Button>
                        )}
                        {mayEdit && (
                          <Button size="sm" variant="outline" className="h-7 w-7 p-0" title="Edit / reassign" onClick={() => setEditTarget(t)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
          {filtered.length === 0 && <p className="py-8 text-center text-sm text-muted-foreground">No tasks match.</p>}
        </CardContent>
      </Card>

      <div className="rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
        <span className="font-semibold">Who can do what:</span> Factory/Production Managers &
        Supervisors (and executives) can <span className="font-semibold">assign & edit</span> tasks;
        Operators can <span className="font-semibold">update progress</span> (actual output & status)
        on their own tasks; everyone in production can <span className="font-semibold">view</span>.
        Every create/edit/progress update is written to the task&apos;s change history.
      </div>

      {/* Assign task */}
      {assignOpen && (
        <FormModal
          title="Assign daily task"
          description="Creates a job card for a shift with target productivity; logged to history."
          submitLabel="Assign task"
          onClose={() => setAssignOpen(false)}
          fields={[
            { name: "work", label: "Work / description", required: true, placeholder: "e.g. Run 40s combed lot, maintain 92% eff." },
            { name: "stage", label: "Stage / section", type: "select", options: STAGES, required: true },
            { name: "machine", label: "Machine used", type: "select", options: machineOptions, required: true },
            { name: "assignee", label: "Operator", type: "select", options: OPERATORS, required: true },
            { name: "supervisor", label: "Supervisor", type: "select", options: SUPERVISORS, required: true },
            { name: "shift", label: "Shift", type: "select", options: ["A", "B", "C", "General"], required: true },
            { name: "target", label: "Target qty", type: "number", required: true },
            { name: "uom", label: "Unit", type: "select", options: ["kg", "cones", "audits", "job", "%"] },
            { name: "priority", label: "Priority", type: "select", options: ["Normal", "High", "Low"] },
          ]}
          onSubmit={(v) => {
            addTask({
              date: "2026-07-19", shift: v.shift as DailyTask["shift"], work: v.work, stage: v.stage,
              machine: v.machine, assignee: v.assignee, supervisor: v.supervisor, assignedBy: who,
              targetQty: Number(v.target), actualQty: 0, uom: v.uom, status: "Assigned",
              priority: v.priority as DailyTask["priority"], remarks: "",
            }, user?.name ?? "User", user?.role ?? "-");
            push("Task assigned", `${v.work.slice(0, 40)} → ${v.assignee} on ${v.machine}. Logged to history.`);
          }}
        />
      )}

      {/* Edit / reassign */}
      {editTarget && (
        <FormModal
          title={`Edit ${editTarget.id}`}
          description="Reassign, change machine or target. Logged to the change history with your name."
          submitLabel="Save changes"
          onClose={() => setEditTarget(null)}
          fields={[
            { name: "work", label: "Work / description", required: true, defaultValue: editTarget.work },
            { name: "machine", label: "Machine used", type: "select", options: machineOptions, defaultValue: editTarget.machine },
            { name: "assignee", label: "Operator", type: "select", options: OPERATORS, defaultValue: editTarget.assignee },
            { name: "target", label: "Target qty", type: "number", defaultValue: String(editTarget.targetQty) },
            { name: "priority", label: "Priority", type: "select", options: ["Normal", "High", "Low"], defaultValue: editTarget.priority },
          ]}
          onSubmit={(v) => {
            const changes: string[] = [];
            if (v.assignee !== editTarget.assignee) changes.push(`reassigned ${editTarget.assignee}→${v.assignee}`);
            if (v.machine !== editTarget.machine) changes.push(`machine→${v.machine}`);
            if (Number(v.target) !== editTarget.targetQty) changes.push(`target→${v.target}`);
            if (v.work !== editTarget.work) changes.push("work edited");
            if (v.priority !== editTarget.priority) changes.push(`priority→${v.priority}`);
            editTask(editTarget.id, {
              work: v.work, machine: v.machine, assignee: v.assignee, targetQty: Number(v.target),
              priority: v.priority as DailyTask["priority"],
            }, user?.name ?? "User", user?.role ?? "-", changes.length ? `Edited: ${changes.join(", ")}` : "Edited (no field change)");
            push(`${editTarget.id} updated`, changes.length ? changes.join(" · ") : "No changes.");
          }}
        />
      )}

      {/* Update progress */}
      {progressTarget && (
        <FormModal
          title={`Update progress — ${progressTarget.id}`}
          description="Record actual output and status. Operators can update their own tasks."
          submitLabel="Update"
          onClose={() => setProgressTarget(null)}
          fields={[
            { name: "actual", label: `Actual done (${progressTarget.uom})`, type: "number", required: true, defaultValue: String(progressTarget.actualQty) },
            { name: "status", label: "Status", type: "select", options: ["Assigned", "In Progress", "Completed", "On Hold"], defaultValue: progressTarget.status },
            { name: "remarks", label: "Remarks", type: "textarea", defaultValue: progressTarget.remarks },
          ]}
          onSubmit={(v) => {
            editTask(progressTarget.id, {
              actualQty: Number(v.actual), status: v.status as TaskStatus, remarks: v.remarks,
            }, user?.name ?? "User", user?.role ?? "-", `Progress: ${v.actual} ${progressTarget.uom}, status ${v.status}`);
            push(`${progressTarget.id} updated`, `${v.actual} ${progressTarget.uom} · ${v.status}. Logged to history.`);
          }}
        />
      )}

      {/* Change history */}
      {historyTarget && (
        <Modal title={`Change history — ${historyTarget.id}`} description={`${historyTarget.work.slice(0, 60)}`} onClose={() => setHistoryTarget(null)}>
          <div className="space-y-3">
            {[...historyTarget.changelog].reverse().map((c, i) => (
              <div key={i} className="flex gap-3">
                <div className="flex flex-col items-center">
                  <span className="h-2.5 w-2.5 rounded-full bg-primary" />
                  {i < historyTarget.changelog.length - 1 && <span className="my-0.5 w-px flex-1 bg-border" />}
                </div>
                <div className="pb-1">
                  <p className="text-xs font-medium">{c.action}</p>
                  <p className="text-[11px] text-muted-foreground">{c.by} · {c.byRole} · {c.at}</p>
                </div>
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-md bg-muted/50 p-2.5 text-[11px] text-muted-foreground">
            Immutable audit trail — every assignment, edit and progress update is recorded with the user and role.
          </p>
        </Modal>
      )}
    </>
  );
}
