"use client";

import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { useHr } from "@/stores/hr";
import { buildPayslip } from "@/lib/payroll";
import { formatINR } from "@/lib/utils";
import { Banknote, IndianRupee, Landmark, Send, FileSpreadsheet, MessageSquare, Mail } from "lucide-react";

export default function PayrollPage() {
  const employees = useHr((s) => s.employees);
  const logPayslip = useHr((s) => s.logPayslip);
  const payslipLog = useHr((s) => s.payslipLog);
  const push = useToast((s) => s.push);

  const rows = employees.map((e) => ({ e, slip: buildPayslip(e.monthlyGross, e.leave.lopThisMonth, 0) }));
  const gross = rows.reduce((s, r) => s + r.slip.grossEarnings, 0);
  const ded = rows.reduce((s, r) => s + r.slip.totalDeductions, 0);
  const net = rows.reduce((s, r) => s + r.slip.netPay, 0);
  const pf = rows.reduce((s, r) => s + (r.slip.deductions.find((d) => d.label.includes("PF"))?.amount ?? 0), 0);
  const tds = rows.reduce((s, r) => s + (r.slip.deductions.find((d) => d.label === "TDS")?.amount ?? 0), 0);

  const sendAll = (channel: "WhatsApp" | "Email") => {
    rows.forEach((r) => logPayslip({ empId: r.e.id, empName: r.e.name, channel, month: "June 2026", netPay: r.slip.netPay }));
    push(`Payslips sent via ${channel}`, `${rows.length} payslips dispatched to employees via ${channel}. Delivery receipts logged in the register.`);
  };

  const exportRegister = () =>
    downloadExcel({
      filename: "payroll-register-jun2026",
      sheetName: "Payroll",
      title: "Payroll Register — June 2026 · Mehala Carona Textiles Pvt Ltd",
      columns: [
        { header: "Emp ID", key: "id" }, { header: "Name", key: "name", width: 20 }, { header: "Role", key: "role", width: 18 },
        { header: "Gross ₹", key: "gross" }, { header: "PF ₹", key: "pf" }, { header: "ESI ₹", key: "esi" },
        { header: "PT ₹", key: "pt" }, { header: "TDS ₹", key: "tds" }, { header: "Loan ₹", key: "loan" },
        { header: "Net Pay ₹", key: "net" }, { header: "Bank", key: "bank", width: 22 },
      ],
      rows: rows.map((r) => ({
        id: r.e.id, name: r.e.name, role: r.e.role, gross: r.slip.grossEarnings,
        pf: r.slip.deductions.find((d) => d.label.includes("PF"))?.amount ?? 0,
        esi: r.slip.deductions.find((d) => d.label === "ESI")?.amount ?? 0,
        pt: r.slip.deductions.find((d) => d.label === "Professional Tax")?.amount ?? 0,
        tds: r.slip.deductions.find((d) => d.label === "TDS")?.amount ?? 0,
        loan: r.slip.deductions.find((d) => d.label.includes("Loan"))?.amount ?? 0,
        net: r.slip.netPay, bank: `${r.e.bankHistory.at(-1)?.bank ?? "—"} ${r.e.bankHistory.at(-1)?.account ?? ""}`,
      })),
    });

  return (
    <>
      <PageHeader
        title="Payroll & Payslips"
        description="June 2026 payroll — earnings, PF/ESI/PT/TDS deductions, net pay. Send payslips on WhatsApp/email; totals visible to CEO & Accounts."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportRegister}><FileSpreadsheet className="h-4 w-4" /> Export register</Button>
            <Button variant="outline" size="sm" onClick={() => sendAll("Email")}><Mail className="h-4 w-4" /> Email all</Button>
            <Button size="sm" onClick={() => sendAll("WhatsApp")}><MessageSquare className="h-4 w-4" /> WhatsApp all</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Gross Payroll" value={formatINR(gross, true)} icon={IndianRupee} sub={`${employees.length} employees`} />
        <KpiCard label="Total Deductions" value={formatINR(ded, true)} icon={Banknote} sub={`PF ${formatINR(pf, true)} · TDS ${formatINR(tds, true)}`} tone="warning" />
        <KpiCard label="Net Payable" value={formatINR(net, true)} icon={Landmark} sub="via bank transfer" tone="success" />
        <KpiCard label="Payslips Sent" value={`${payslipLog.length}`} icon={Send} sub="WhatsApp + email" tone="info" />
      </div>

      <Card>
        <CardContent className="py-3">
          <p className="mb-3 text-sm font-bold">Payroll register — June 2026</p>
          <Table>
            <THead>
              <TR>
                <TH>Emp ID</TH><TH>Name</TH><TH>Role</TH>
                <TH className="text-right">Gross</TH><TH className="text-right">Deductions</TH><TH className="text-right">Net Pay</TH>
                <TH>Bank</TH><TH>Payslip</TH>
              </TR>
            </THead>
            <TBody>
              {rows.map((r) => (
                <TR key={r.e.id}>
                  <TD className="font-mono text-xs text-muted-foreground">{r.e.id}</TD>
                  <TD className="font-medium">{r.e.name}</TD>
                  <TD className="text-muted-foreground">{r.e.role}</TD>
                  <TD className="text-right">{formatINR(r.slip.grossEarnings)}</TD>
                  <TD className="text-right text-danger">{formatINR(r.slip.totalDeductions)}</TD>
                  <TD className="text-right font-bold text-success">{formatINR(r.slip.netPay)}</TD>
                  <TD className="text-[11px] text-muted-foreground">{r.e.bankHistory.at(-1)?.bank ?? "—"}</TD>
                  <TD>
                    <div className="flex gap-1.5">
                      <Button size="sm" variant="outline" className="h-6 w-6 p-0" title="WhatsApp" onClick={() => { logPayslip({ empId: r.e.id, empName: r.e.name, channel: "WhatsApp", month: "June 2026", netPay: r.slip.netPay }); push(`Payslip sent — ${r.e.name}`, `WhatsApp to ${r.e.phone}.`); }}>
                        <MessageSquare className="h-3.5 w-3.5" />
                      </Button>
                      <Button size="sm" variant="outline" className="h-6 w-6 p-0" title="Email" onClick={() => { logPayslip({ empId: r.e.id, empName: r.e.name, channel: "Email", month: "June 2026", netPay: r.slip.netPay }); push(`Payslip emailed — ${r.e.name}`, `Email to ${r.e.email}.`); }}>
                        <Mail className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TD>
                </TR>
              ))}
              <TR>
                <TD colSpan={3} className="font-bold">TOTAL</TD>
                <TD className="text-right font-bold">{formatINR(gross)}</TD>
                <TD className="text-right font-bold text-danger">{formatINR(ded)}</TD>
                <TD className="text-right font-bold text-success">{formatINR(net)}</TD>
                <TD colSpan={2} />
              </TR>
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {payslipLog.length > 0 && (
        <Card>
          <CardContent className="py-3">
            <p className="mb-3 text-sm font-bold">Payslip dispatch log ({payslipLog.length})</p>
            <Table>
              <THead><TR><TH>Sent</TH><TH>Employee</TH><TH>Channel</TH><TH>Month</TH><TH className="text-right">Net</TH></TR></THead>
              <TBody>
                {payslipLog.slice(0, 12).map((p) => (
                  <TR key={p.id}>
                    <TD className="text-muted-foreground">{p.at}</TD>
                    <TD className="font-medium">{p.empName}</TD>
                    <TD><Badge tone={p.channel === "WhatsApp" ? "success" : "info"}>{p.channel}</Badge></TD>
                    <TD>{p.month}</TD>
                    <TD className="text-right">{formatINR(p.netPay)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </>
  );
}
