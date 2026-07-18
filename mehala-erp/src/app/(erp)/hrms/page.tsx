"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { attendanceSummary as att, payrollSummary as pay } from "@/lib/data";
import { nextId, useErp } from "@/stores/erp";
import { formatINR, formatNumber } from "@/lib/utils";
import { Users, UserCheck, Banknote, CalendarClock, Plus, Fingerprint, Loader2 } from "lucide-react";

export default function HrmsPage() {
  const [addOpen, setAddOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const employees = useErp((s) => s.employees);
  const addEmployee = useErp((s) => s.addEmployee);
  const push = useToast((s) => s.push);

  const biometricSync = () => {
    setSyncing(true);
    setTimeout(() => {
      setSyncing(false);
      push(
        "Biometric sync complete",
        "1,184 punches pulled from 6 devices (Unit 1–3 gates) + 214 GPS check-ins from the mobile app. 3 mismatches sent to HR review."
      );
    }, 1500);
  };

  return (
    <>
      <PageHeader
        title="HRMS & Payroll"
        description="Employee master, biometric/GPS attendance, leave, payroll, PF/ESI"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={biometricSync} disabled={syncing}>
              {syncing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Fingerprint className="h-4 w-4" />}
              {syncing ? "Syncing…" : "Biometric sync"}
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> Add employee
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Present Today" value={`${formatNumber(att.present)} / ${formatNumber(att.total)}`} icon={UserCheck} sub={`${((att.present / att.total) * 100).toFixed(1)}% attendance`} tone="success" />
        <KpiCard label="On Leave / Absent" value={`${att.leave} / ${att.absent}`} icon={CalendarClock} sub={`${att.halfDay} half-day`} tone="warning" />
        <KpiCard label="Payroll (Jun)" value={formatINR(pay.netPaid, true)} icon={Banknote} sub={pay.status} tone="info" />
        <KpiCard label="Headcount" value={formatNumber(att.total)} icon={Users} sub="12 joinings · 4 exits this month" />
      </div>

      <Tabs defaultValue="attendance">
        <TabsList>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="payroll">Payroll</TabsTrigger>
        </TabsList>

        <TabsContent value="attendance">
          <Card>
            <CardHeader>
              <CardTitle>Attendance — live from biometric & mobile GPS check-in</CardTitle>
              <CardDescription>
                Shift A: {att.shiftA} · Shift B: {att.shiftB} · Shift C: {att.shiftC} · General: {att.general}. New joiners appear at the bottom.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>ID</TH><TH>Name</TH><TH>Designation</TH><TH>Department</TH>
                    <TH>Shift</TH><TH>Check-in</TH><TH>Status</TH>
                  </TR>
                </THead>
                <TBody>
                  {employees.map((e) => (
                    <TR key={e.id}>
                      <TD className="font-mono text-xs text-muted-foreground">{e.id}</TD>
                      <TD className="font-medium">{e.name}</TD>
                      <TD>{e.designation}</TD>
                      <TD className="text-muted-foreground">{e.department}</TD>
                      <TD><Badge tone="muted">{e.shift}</Badge></TD>
                      <TD>{e.checkIn}</TD>
                      <TD><Badge tone={statusTone(e.attendance)}>{e.attendance}</Badge></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payroll">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>Payroll summary — {pay.month}</CardTitle>
                  <CardDescription>{pay.employeesPaid} employees paid · {pay.status}</CardDescription>
                </div>
                <Button
                  size="sm"
                  onClick={() => push("July payroll run started", "Draft run for 1,312 employees using attendance till 16 Jul. AI verification will flag anomalies (ghost punches, OT spikes, duplicate banks) before HR sign-off.")}
                >
                  Run July draft
                </Button>
              </CardHeader>
              <CardContent>
                <Table>
                  <TBody>
                    {[
                      ["Gross salaries", pay.grossTotal],
                      ["PF (employer + employee)", -pay.pf],
                      ["ESI", -pay.esi],
                      ["TDS", -pay.tds],
                      ["Net disbursed", pay.netPaid],
                    ].map(([label, v]) => (
                      <TR key={label as string}>
                        <TD className={label === "Net disbursed" ? "font-bold" : "text-muted-foreground"}>{label}</TD>
                        <TD className={`text-right ${label === "Net disbursed" ? "font-bold text-success" : ""}`}>
                          {formatINR(Math.abs(v as number))}
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Compliance & self-service</CardTitle>
                <CardDescription>Statutory filings and the employee mobile app.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {[
                  { label: "PF ECR filing — Jun 2026", status: "Filed 12 Jul" },
                  { label: "ESI contribution — Jun 2026", status: "Filed 10 Jul" },
                  { label: "TDS 24Q — Q1 FY27", status: "Due 31 Jul" },
                  { label: "Form 16 — FY 2025-26", status: "Issued to 1,281 employees" },
                ].map((r) => (
                  <div key={r.label} className="flex items-center justify-between rounded-md border p-3">
                    <span className="text-xs font-medium">{r.label}</span>
                    <Badge tone={r.status.startsWith("Due") ? "warning" : "success"}>{r.status}</Badge>
                  </div>
                ))}
                <div className="rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
                  <span className="font-semibold">Employee app (Flutter):</span> face-recognition GPS check-in/out, payslips, leave requests, holiday calendar, approvals and notifications — see docs/architecture.md → Mobile.
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Add employee */}
      {addOpen && (
        <FormModal
          title="Add employee"
          description="Creates the master record; Aadhaar/PAN/PF onboarding continues in the document checklist."
          submitLabel="Add employee"
          onClose={() => setAddOpen(false)}
          fields={[
            { name: "name", label: "Full name", required: true },
            { name: "designation", label: "Designation", type: "select", options: ["Operator", "Senior Operator", "Supervisor", "Lab Analyst", "Maintenance Engineer", "Store Keeper", "Packing Operator", "Security"], required: true },
            { name: "department", label: "Department", type: "select", options: ["Blow Room", "Carding", "Ring Frame", "Auto Coner", "Packing", "Quality", "Engineering", "Stores", "Security"], required: true },
            { name: "shift", label: "Shift", type: "select", options: ["A", "B", "C", "General"], required: true },
            { name: "gross", label: "Monthly gross (₹)", type: "number", required: true },
          ]}
          onSubmit={(v) => {
            const id = nextId("EMP-", useErp.getState().employees);
            addEmployee({
              id,
              name: v.name,
              designation: v.designation,
              department: v.department,
              shift: v.shift as "A" | "B" | "C" | "General",
              attendance: "Present",
              checkIn: "09:15",
              monthlyGross: Number(v.gross),
            });
            push(`${v.name} added — ${id}`, `${v.designation}, ${v.department}, Shift ${v.shift}. Offer letter template generated; document checklist (Aadhaar/PAN/PF/ESI) opened.`);
          }}
        />
      )}
    </>
  );
}
