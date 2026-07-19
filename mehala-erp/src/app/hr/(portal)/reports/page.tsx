"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { useHr, leaveStatusTone } from "@/stores/hr";
import { UserCheck, UserX, CalendarClock, Send, FileSpreadsheet, MessageSquare, Mail } from "lucide-react";

export default function ReportsPage() {
  const employees = useHr((s) => s.employees);
  const leave = useHr((s) => s.leave);
  const push = useToast((s) => s.push);
  const [sent, setSent] = useState(false);

  const present = employees.filter((e) => e.leave.lopThisMonth === 0 && e.status !== "Exited");
  const onLeave = leave.filter((l) => l.status === "Approved" && l.to >= "2026-07-19" && l.from <= "2026-07-19");
  const absentLop = employees.filter((e) => e.leave.lopThisMonth > 0);
  const pending = leave.filter((l) => l.status === "Pending" || l.status === "Approved by Manager");

  const buildReportRows = () => [
    ...present.map((e) => ({ name: e.name, dept: e.department, status: "Present", detail: `EL ${e.leave.el} · CL ${e.leave.cl} · SL ${e.leave.sl} remaining` })),
    ...absentLop.map((e) => ({ name: e.name, dept: e.department, status: "LOP / Absent", detail: `${e.leave.lopThisMonth} LOP day(s) this month` })),
    ...pending.map((l) => ({ name: l.empName, dept: "—", status: `Leave requested (${l.type})`, detail: `${l.from} → ${l.to} · ${l.status}` })),
  ];

  const sendReport = (channel: "WhatsApp" | "Email") => {
    setSent(true);
    push(
      `Daily report sent via ${channel}`,
      `Manager report for 19 Jul 2026 dispatched: ${present.length} present, ${absentLop.length} LOP/absent, ${pending.length} leave requests pending. Also posted to the main Admin dashboard.`
    );
  };

  const exportReport = () =>
    downloadExcel({
      filename: "hr-daily-report-19jul2026",
      sheetName: "Daily Report",
      title: "HR Daily Report — 19 Jul 2026 · Mehala Carona Textiles Pvt Ltd",
      columns: [{ header: "Employee", key: "name", width: 22 }, { header: "Department", key: "dept", width: 18 }, { header: "Status", key: "status", width: 22 }, { header: "Detail", key: "detail", width: 40 }],
      rows: buildReportRows(),
    });

  return (
    <>
      <PageHeader
        title="Daily Report"
        description="End-of-day report to managers — attendance, PL remaining, leave requests and approvals; also reflected in the main Admin"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportReport}><FileSpreadsheet className="h-4 w-4" /> Export</Button>
            <Button variant="outline" size="sm" onClick={() => sendReport("Email")}><Mail className="h-4 w-4" /> Email managers</Button>
            <Button size="sm" onClick={() => sendReport("WhatsApp")}><MessageSquare className="h-4 w-4" /> WhatsApp managers</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Present" value={`${present.length}`} icon={UserCheck} sub={`of ${employees.length}`} tone="success" />
        <KpiCard label="LOP / Absent" value={`${absentLop.length}`} icon={UserX} sub="loss of pay" tone="danger" />
        <KpiCard label="On Approved Leave" value={`${onLeave.length}`} icon={CalendarClock} sub="today" tone="info" />
        <KpiCard label="Pending Requests" value={`${pending.length}`} icon={Send} sub="awaiting approval" tone="warning" />
      </div>

      {sent && (
        <div className="flex items-center gap-2 rounded-md border border-success/40 bg-success/5 p-3 text-xs">
          <Send className="h-4 w-4 text-success" />
          <span>Report delivered to all department managers and mirrored on the main ERP Admin dashboard. Any approvals they make there sync back here.</span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="py-3">
            <p className="mb-3 flex items-center gap-2 text-sm font-bold"><UserCheck className="h-4 w-4 text-success" /> Present today ({present.length})</p>
            <Table>
              <THead><TR><TH>Employee</TH><TH>Department</TH><TH>PL/EL Remaining</TH></TR></THead>
              <TBody>
                {present.map((e) => (
                  <TR key={e.id}>
                    <TD className="font-medium">{e.name}</TD>
                    <TD className="text-muted-foreground">{e.department}</TD>
                    <TD>EL {e.leave.el} · CL {e.leave.cl} · SL {e.leave.sl}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="py-3">
            <p className="mb-3 flex items-center gap-2 text-sm font-bold"><CalendarClock className="h-4 w-4 text-warning" /> Leave requests & LOP</p>
            <Table>
              <THead><TR><TH>Employee</TH><TH>Type</TH><TH>Dates</TH><TH>Status</TH></TR></THead>
              <TBody>
                {pending.map((l) => (
                  <TR key={l.id}>
                    <TD className="font-medium">{l.empName}</TD>
                    <TD><Badge tone={l.type === "LOP" ? "danger" : "muted"}>{l.type}</Badge></TD>
                    <TD className="text-muted-foreground">{l.from} → {l.to}</TD>
                    <TD><Badge tone={leaveStatusTone(l.status)}>{l.status}</Badge></TD>
                  </TR>
                ))}
                {absentLop.map((e) => (
                  <TR key={e.id}>
                    <TD className="font-medium">{e.name}</TD>
                    <TD><Badge tone="danger">LOP</Badge></TD>
                    <TD className="text-muted-foreground">This month</TD>
                    <TD><Badge tone="danger">{e.leave.lopThisMonth} day(s)</Badge></TD>
                  </TR>
                ))}
                {pending.length === 0 && absentLop.length === 0 && <TR><TD colSpan={4} className="py-4 text-center text-xs text-muted-foreground">No leave/LOP items today.</TD></TR>}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
