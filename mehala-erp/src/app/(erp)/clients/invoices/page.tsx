"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { ClientSubnav } from "@/components/client-subnav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FormModal } from "@/components/form-modal";
import { EmailDialog } from "@/components/email-dialog";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { computeGst, useClients } from "@/stores/clients";
import type { ReportDef } from "@/lib/reports-registry";
import { formatDate, formatINR } from "@/lib/utils";
import { FileText, IndianRupee, AlertTriangle, CircleDollarSign, Plus, FileSpreadsheet, Mail } from "lucide-react";

function overdueDays(dueDate: string) {
  const d = Math.floor((new Date("2026-07-17").getTime() - new Date(dueDate).getTime()) / 86400000);
  return d > 0 ? d : 0;
}

export default function ClientInvoicesPage() {
  const [q, setQ] = useState("");
  const [newOpen, setNewOpen] = useState(false);
  const [emailReport, setEmailReport] = useState<ReportDef | null>(null);
  const clients = useClients();
  const push = useToast((s) => s.push);

  const invoices = clients.invoices.filter((i) =>
    `${i.invoiceNo} ${i.customer} ${i.orderNo}`.toLowerCase().includes(q.toLowerCase())
  );
  const totalDue = clients.invoices.reduce((s, i) => s + i.balanceDue, 0);
  const overdue = clients.invoices.filter((i) => i.status === "Overdue");
  const paid = clients.invoices.filter((i) => i.status === "Paid").length;

  const report = (): ReportDef => ({
    id: "client-invoices",
    name: "Client Invoices",
    category: "Sales",
    columns: [
      { header: "Date", key: "date" }, { header: "Invoice", key: "invoiceNo" }, { header: "Order No", key: "orderNo" },
      { header: "Customer", key: "customer", width: 22 }, { header: "Status", key: "status" }, { header: "Due Date", key: "dueDate" },
      { header: "Basic ₹", key: "basic" }, { header: "CGST ₹", key: "cgst" }, { header: "SGST ₹", key: "sgst" },
      { header: "IGST ₹", key: "igst" }, { header: "Total ₹", key: "total" }, { header: "Balance Due ₹", key: "balanceDue" },
    ],
    rows: () => clients.invoices.map((i) => ({ ...i })),
  });

  return (
    <>
      <PageHeader
        title="Client Invoice"
        description="GST invoices with per-tax breakdown and balance-due tracking"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => downloadExcel({ filename: "client-invoices", sheetName: "Invoices", title: "Client Invoices", columns: report().columns, rows: report().rows() })}>
              <FileSpreadsheet className="h-4 w-4" /> Export
            </Button>
            <Button variant="outline" size="sm" onClick={() => setEmailReport(report())}>
              <Mail className="h-4 w-4" /> Email
            </Button>
            <Button size="sm" onClick={() => setNewOpen(true)}><Plus className="h-4 w-4" /> New</Button>
          </>
        }
      />
      <ClientSubnav />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Balance Due" value={formatINR(totalDue, true)} icon={IndianRupee} sub={`${clients.invoices.length} invoices`} tone="warning" />
        <KpiCard label="Overdue" value={`${overdue.length}`} icon={AlertTriangle} sub={overdue.length ? formatINR(overdue.reduce((s, i) => s + i.balanceDue, 0), true) + " at risk" : "none"} tone="danger" />
        <KpiCard label="Paid" value={`${paid}`} icon={CircleDollarSign} sub="fully settled" tone="success" />
        <KpiCard label="Pending" value={`${clients.invoices.filter((i) => i.status === "Pending").length}`} icon={FileText} sub="within terms" tone="info" />
      </div>

      <Card>
        <CardContent className="py-3">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-bold">All Invoices</span>
            <Input placeholder="Search…" value={q} onChange={(e) => setQ(e.target.value)} className="w-56" />
          </div>
          <Table>
            <THead>
              <TR>
                <TH>Date</TH><TH>Invoice</TH><TH>Order No</TH><TH>Customer</TH><TH>Status</TH><TH>Due Date</TH>
                <TH className="text-right">Basic</TH><TH className="text-right">CGST</TH><TH className="text-right">SGST</TH>
                <TH className="text-right">IGST</TH><TH className="text-right">Total</TH><TH className="text-right">Balance Due</TH>
              </TR>
            </THead>
            <TBody>
              {invoices.map((i) => {
                const od = i.status === "Overdue" ? overdueDays(i.dueDate) : 0;
                return (
                  <TR key={i.id}>
                    <TD className="text-muted-foreground">{formatDate(i.date)}</TD>
                    <TD className="font-semibold text-primary">{i.invoiceNo}</TD>
                    <TD className="text-muted-foreground">{i.orderNo}</TD>
                    <TD className="font-medium">{i.customer}</TD>
                    <TD>
                      <Badge tone={i.status === "Paid" ? "success" : i.status === "Overdue" ? "danger" : "warning"}>
                        {i.status === "Overdue" ? `Overdue ${od}d` : i.status}
                      </Badge>
                    </TD>
                    <TD>{formatDate(i.dueDate)}</TD>
                    <TD className="text-right">{formatINR(i.basic, true)}</TD>
                    <TD className="text-right text-muted-foreground">{i.cgst ? formatINR(i.cgst, true) : "—"}</TD>
                    <TD className="text-right text-muted-foreground">{i.sgst ? formatINR(i.sgst, true) : "—"}</TD>
                    <TD className="text-right text-muted-foreground">{i.igst ? formatINR(i.igst, true) : "—"}</TD>
                    <TD className="text-right font-semibold">{formatINR(i.total, true)}</TD>
                    <TD className="text-right font-bold">
                      <span className={i.balanceDue === 0 ? "text-success" : "text-danger"}>{formatINR(i.balanceDue, true)}</span>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {newOpen && (
        <FormModal
          title="New Client Invoice"
          description="GST auto-computed from the selected customer's state."
          submitLabel="Raise invoice"
          onClose={() => setNewOpen(false)}
          fields={[
            { name: "customer", label: "Customer", type: "select", options: clients.profiles.map((p) => p.name), required: true },
            { name: "orderNo", label: "Order reference", required: true, placeholder: "SO-1192" },
            { name: "basic", label: "Basic amount (₹)", type: "number", required: true },
            { name: "dueDate", label: "Due date", type: "date", required: true, defaultValue: "2026-09-01" },
          ]}
          onSubmit={(v) => {
            const profile = clients.profiles.find((p) => p.name === v.customer)!;
            const basic = Number(v.basic);
            const g = computeGst(basic, profile.gstMode);
            const invoiceNo = `INV-${8845 + clients.invoices.length}`;
            clients.addInvoice({ date: "2026-07-17", invoiceNo, orderNo: v.orderNo, customer: v.customer, status: "Pending", dueDate: v.dueDate, basic, cgst: g.cgst, sgst: g.sgst, igst: g.igst, total: g.total, balanceDue: g.total });
            push(`${invoiceNo} raised`, `${v.customer} · ${formatINR(basic, true)} + GST = ${formatINR(g.total, true)}.`);
          }}
        />
      )}
      {emailReport && <EmailDialog report={emailReport} onClose={() => setEmailReport(null)} />}
    </>
  );
}
