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
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { attendanceSummary as att, payrollSummary as pay, type Employee } from "@/lib/data";
import { nextId, useErp } from "@/stores/erp";
import { downloadExcel } from "@/lib/excel";
import { amountInWords, buildPayslip } from "@/lib/payroll";
import { formatINR, formatNumber } from "@/lib/utils";
import { Users, UserCheck, Banknote, CalendarClock, Plus, Fingerprint, Loader2, FileText, MessageSquare, FileSpreadsheet, CalendarDays } from "lucide-react";

/** Deterministic per-employee LOP/loan so payslips are stable across renders. */
function payContext(e: Employee) {
  const n = parseInt(e.id.replace(/\D/g, ""), 10);
  const lopDays = e.attendance === "Absent" ? 1 : n % 7 === 0 ? 1 : 0;
  const loanEmi = n % 5 === 0 ? 2500 : 0;
  return { lopDays, loanEmi };
}

const LEAVE_TYPES = ["Earned Leave (EL)", "Casual Leave (CL)", "Sick Leave (SL)"];

export default function HrmsPage() {
  const [addOpen, setAddOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [payslipEmp, setPayslipEmp] = useState<Employee | null>(null);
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
            <a href="/hr" target="_blank" rel="noreferrer">
              <Button variant="outline" size="sm"><Users className="h-4 w-4" /> Open HR Portal</Button>
            </a>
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
          <TabsTrigger value="payslips">Payslips</TabsTrigger>
          <TabsTrigger value="leave">Leave</TabsTrigger>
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

        <TabsContent value="payslips">
          <Card>
            <CardHeader>
              <CardTitle>Payslips — June 2026</CardTitle>
              <CardDescription>
                Full earnings & statutory deductions (PF, ESI, PT, TDS) per employee. Generate the payslip, then send it directly to the employee on WhatsApp or download it.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>ID</TH><TH>Name</TH><TH>Department</TH>
                    <TH className="text-right">Gross</TH><TH className="text-right">Deductions</TH>
                    <TH className="text-right">Net Pay</TH><TH>Payslip</TH>
                  </TR>
                </THead>
                <TBody>
                  {employees.map((e) => {
                    const { lopDays, loanEmi } = payContext(e);
                    const slip = buildPayslip(e.monthlyGross, lopDays, loanEmi);
                    return (
                      <TR key={e.id}>
                        <TD className="font-mono text-xs text-muted-foreground">{e.id}</TD>
                        <TD className="font-medium">{e.name}</TD>
                        <TD className="text-muted-foreground">{e.department}</TD>
                        <TD className="text-right">{formatINR(slip.grossEarnings)}</TD>
                        <TD className="text-right text-danger">{formatINR(slip.totalDeductions)}</TD>
                        <TD className="text-right font-bold text-success">{formatINR(slip.netPay)}</TD>
                        <TD>
                          <Button size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => setPayslipEmp(e)}>
                            <FileText className="h-3.5 w-3.5" /> Open
                          </Button>
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="leave">
          <div className="grid gap-4 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Leave records & balance</CardTitle>
                <CardDescription>EL/CL/SL balances with LOP tracking — LOP days reduce that month&apos;s payslip pro-rata.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <THead>
                    <TR><TH>ID</TH><TH>Name</TH><TH className="text-right">EL</TH><TH className="text-right">CL</TH><TH className="text-right">SL</TH><TH className="text-right">LOP (Jun)</TH><TH>Status</TH></TR>
                  </THead>
                  <TBody>
                    {employees.map((e, i) => {
                      const { lopDays } = payContext(e);
                      return (
                        <TR key={e.id}>
                          <TD className="font-mono text-xs text-muted-foreground">{e.id}</TD>
                          <TD className="font-medium">{e.name}</TD>
                          <TD className="text-right">{12 - (i % 5)}</TD>
                          <TD className="text-right">{6 - (i % 3)}</TD>
                          <TD className="text-right">{5 - (i % 2)}</TD>
                          <TD className="text-right">{lopDays > 0 ? <span className="font-semibold text-danger">{lopDays}d</span> : "—"}</TD>
                          <TD><Badge tone={statusTone(e.attendance)}>{e.attendance}</Badge></TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </Table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Apply / approve leave</CardTitle>
                <CardDescription>Requests from the employee app land here.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {[
                  { emp: "R. Muthukumar", type: "EL — 3 days", when: "22–24 Jul", status: "Pending" },
                  { emp: "S. Kavitha", type: "SL — 1 day", when: "16 Jul", status: "Approved" },
                  { emp: "P. Lakshmi", type: "CL — 2 days", when: "18–19 Jul", status: "Pending" },
                ].map((l) => (
                  <div key={l.emp} className="rounded-md border p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold">{l.emp}</p>
                      <Badge tone={l.status === "Approved" ? "success" : "warning"}>{l.status}</Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">{l.type} · {l.when}</p>
                    {l.status === "Pending" && (
                      <Button size="sm" className="mt-2 h-6 px-2 text-[10px]" onClick={() => push(`Leave approved — ${l.emp}`, `${l.type} (${l.when}). Employee notified via WhatsApp; leave balance updated.`)}>Approve</Button>
                    )}
                  </div>
                ))}
                <p className="rounded-md bg-accent p-2.5 text-[11px] leading-relaxed text-accent-foreground">
                  <CalendarDays className="mr-1 inline h-3 w-3" /> Leave types: EL 15/yr · CL 12/yr · SL 12/yr. Unapproved absence auto-marks LOP.
                </p>
              </CardContent>
            </Card>
          </div>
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

      {payslipEmp && <PayslipModal employee={payslipEmp} onClose={() => setPayslipEmp(null)} />}
    </>
  );
}

function PayslipModal({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const push = useToast((s) => s.push);
  const { lopDays, loanEmi } = payContext(employee);
  const slip = buildPayslip(employee.monthlyGross, lopDays, loanEmi);

  const sendWhatsApp = () => {
    push(
      `Payslip sent on WhatsApp`,
      `${employee.name} — June 2026 payslip (net ${formatINR(slip.netPay)}) delivered to the registered mobile via WhatsApp Business API. Delivery receipt logged.`
    );
    onClose();
  };

  const downloadPayslip = async () => {
    await downloadExcel({
      filename: `payslip-${employee.id}-jun2026`,
      sheetName: "Payslip",
      title: `Payslip — ${employee.name} (${employee.id}) · June 2026 · Mehala Carona Textiles Pvt Ltd`,
      columns: [
        { header: "Component", key: "c", width: 28 },
        { header: "Earnings ₹", key: "e", width: 16 },
        { header: "Deductions ₹", key: "d", width: 16 },
      ],
      rows: [
        ...slip.earnings.map((x, i) => ({ c: x.label, e: x.amount, d: slip.deductions[i]?.label ? "" : "" })),
        { c: "— Deductions —", e: "", d: "" },
        ...slip.deductions.map((x) => ({ c: x.label, e: "", d: x.amount })),
        { c: "TOTALS", e: slip.grossEarnings, d: slip.totalDeductions },
        { c: "NET PAY", e: slip.netPay, d: "" },
        { c: amountInWords(slip.netPay), e: "", d: "" },
      ],
    });
    push("Payslip downloaded", `${employee.name} — payslip-${employee.id}-jun2026.xlsx`);
  };

  return (
    <Modal title={`Payslip — ${employee.name}`} description={`${employee.id} · ${employee.designation} · June 2026`} onClose={onClose} wide>
      <div className="rounded-lg border p-4">
        <div className="mb-3 flex items-center justify-between border-b pb-3">
          <div>
            <p className="text-sm font-bold">Mehala Carona Textiles Pvt Ltd</p>
            <p className="text-[11px] text-muted-foreground">Payslip for June 2026 · Paid days {slip.paidDays}/30{lopDays > 0 ? ` · LOP ${lopDays}d` : ""}</p>
          </div>
          <div className="text-right text-[11px] text-muted-foreground">
            <p>{employee.id} · {employee.department}</p>
            <p>Shift {employee.shift}</p>
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Earnings</p>
            <Table>
              <TBody>
                {slip.earnings.map((x) => (
                  <TR key={x.label}><TD className="text-muted-foreground">{x.label}</TD><TD className="text-right">{formatINR(x.amount)}</TD></TR>
                ))}
                <TR><TD className="font-bold">Gross Earnings</TD><TD className="text-right font-bold">{formatINR(slip.grossEarnings)}</TD></TR>
              </TBody>
            </Table>
          </div>
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Deductions</p>
            <Table>
              <TBody>
                {slip.deductions.map((x) => (
                  <TR key={x.label}><TD className="text-muted-foreground">{x.label}</TD><TD className="text-right">{formatINR(x.amount)}</TD></TR>
                ))}
                <TR><TD className="font-bold">Total Deductions</TD><TD className="text-right font-bold text-danger">{formatINR(slip.totalDeductions)}</TD></TR>
              </TBody>
            </Table>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-md bg-success/10 p-3">
          <span className="text-sm font-bold text-success">Net Pay</span>
          <span className="text-lg font-bold text-success">{formatINR(slip.netPay)}</span>
        </div>
        <p className="mt-1.5 text-[11px] italic text-muted-foreground">{amountInWords(slip.netPay)}</p>
      </div>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button className="flex-1" onClick={sendWhatsApp}>
          <MessageSquare className="h-4 w-4" /> Send on WhatsApp
        </Button>
        <Button variant="outline" className="flex-1" onClick={downloadPayslip}>
          <FileSpreadsheet className="h-4 w-4" /> Download payslip
        </Button>
      </div>
      <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
        WhatsApp delivery uses the WhatsApp Business API to the employee&apos;s registered mobile — the same channel used for leave approvals and attendance alerts.
      </p>
    </Modal>
  );
}
