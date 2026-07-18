"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmailDialog } from "@/components/email-dialog";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { complaints, customers, ledgerEntries } from "@/lib/data";
import { useErp } from "@/stores/erp";
import { useDocflow } from "@/stores/docflow";
import type { ReportDef } from "@/lib/reports-registry";
import { formatDate, formatINR, formatNumber } from "@/lib/utils";
import {
  FileSpreadsheet, FileText, Mail, MessageSquare, Star, Workflow,
} from "lucide-react";

export default function ClientsPage() {
  const [selectedId, setSelectedId] = useState(customers[0].id);
  const [emailReport, setEmailReport] = useState<ReportDef | null>(null);
  const salesOrders = useErp((s) => s.salesOrders);
  const invoices = useErp((s) => s.invoices);
  const documents = useErp((s) => s.documents);
  const flowDocs = useDocflow((s) => s.docs);
  const push = useToast((s) => s.push);

  const client = customers.find((c) => c.id === selectedId)!;
  const clientOrders = salesOrders.filter((o) => o.customer === client.name);
  const clientFlow = flowDocs.filter((d) => d.partner === client.name);
  const clientInvoices = invoices.filter((i) => i.customer === client.name);
  const clientDocs = documents.filter(
    (d) => d.linkedKind === "Client" && d.linkedTo === client.name
  );
  const clientLedger = ledgerEntries.filter((l) =>
    l.narration.toLowerCase().includes(client.name.split(" ")[0].toLowerCase())
  );
  const clientComplaints = complaints.filter((c) => c.customer === client.name);
  const util = Math.round((client.outstanding / client.creditLimit) * 100);

  /** Ad-hoc statement report — feeds both Excel download and email. */
  const statementReport = (): ReportDef => ({
    id: `statement-${client.id}`,
    name: `Customer Statement — ${client.name}`,
    category: "Sales",
    columns: [
      { header: "Reference", key: "ref", width: 16 },
      { header: "Type", key: "type", width: 18 },
      { header: "Detail", key: "detail", width: 44 },
      { header: "Amount ₹", key: "amount", width: 14 },
      { header: "Status", key: "status", width: 14 },
    ],
    rows: () => [
      ...clientOrders.map((o) => ({ ref: o.id, type: "Sales Order", detail: `${o.product} · ${formatNumber(o.qtyKg)} kg`, amount: o.amount, status: o.status })),
      ...clientFlow.map((d) => ({ ref: d.id, type: d.type, detail: d.detail, amount: d.amount, status: d.status })),
      ...clientInvoices.map((i) => ({ ref: i.id, type: "Invoice", detail: `IRN ${i.irn}`, amount: i.amount, status: i.status })),
      { ref: "—", type: "Outstanding", detail: `Credit limit ${formatINR(client.creditLimit, true)} · ${client.creditDays} days`, amount: client.outstanding, status: client.overdueDays > 0 ? `${client.overdueDays}d overdue` : "Within terms" },
    ],
  });

  return (
    <>
      <PageHeader
        title="Clients 360°"
        description="Everything about one client in one place — profile, orders, document chain, transactions, files and complaints"
      />

      <div className="grid gap-4 xl:grid-cols-4">
        {/* Client list */}
        <Card className="p-2 xl:col-span-1">
          {customers.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedId(c.id)}
              className={`mb-1 w-full rounded-md p-3 text-left transition-colors ${
                c.id === selectedId ? "bg-primary/10" : "hover:bg-muted"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <p className={`text-xs font-bold ${c.id === selectedId ? "text-primary" : ""}`}>{c.name}</p>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold">
                  <Star className="h-3 w-3 fill-warning text-warning" /> {c.rating}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {c.city} · Outstanding {formatINR(c.outstanding, true)}
              </p>
              {c.overdueDays > 0 && (
                <Badge tone="danger" className="mt-1">{c.overdueDays}d overdue</Badge>
              )}
            </button>
          ))}
        </Card>

        {/* Client 360 */}
        <div className="space-y-4 xl:col-span-3">
          {/* Profile + actions */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4">
              <div>
                <h2 className="text-lg font-bold">{client.name}</h2>
                <p className="text-xs text-muted-foreground">
                  {client.id} · {client.city} · Credit {formatINR(client.creditLimit, true)} / {client.creditDays} days
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <Progress value={util} className="w-40" tone={util > 70 ? "danger" : util > 45 ? "warning" : "success"} />
                  <span className="text-xs font-semibold">{util}% limit used · {formatINR(client.outstanding, true)} outstanding</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={async () => {
                  const r = statementReport();
                  await downloadExcel({ filename: r.id, sheetName: "Statement", columns: r.columns, rows: r.rows(), title: r.name });
                  push("Statement downloaded", `${client.name} — orders, documents and outstanding in one workbook.`);
                }}>
                  <FileSpreadsheet className="h-4 w-4" /> Statement (Excel)
                </Button>
                <Button variant="outline" size="sm" onClick={() => setEmailReport(statementReport())}>
                  <Mail className="h-4 w-4" /> Email statement
                </Button>
                <Button size="sm" onClick={() => push(`WhatsApp sent to ${client.name}`, "Outstanding summary + payment link delivered via WhatsApp Business API.")}>
                  <MessageSquare className="h-4 w-4" /> WhatsApp
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            {/* Orders */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Orders ({clientOrders.length})</CardTitle>
                <Link href="/sales" className="text-xs font-semibold text-primary hover:underline">Sales module →</Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {clientOrders.map((o) => (
                  <div key={o.id} className="flex items-center justify-between rounded-md border p-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{o.id} — {o.product}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatNumber(o.qtyKg)} kg · {formatINR(o.amount, true)} · due {formatDate(o.dueDate)}
                      </p>
                    </div>
                    <Badge tone={statusTone(o.status)}>{o.status}</Badge>
                  </div>
                ))}
                {clientOrders.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">No open orders.</p>}
              </CardContent>
            </Card>

            {/* Document chain */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Document chain ({clientFlow.length})</CardTitle>
                <Link href="/docflow" className="text-xs font-semibold text-primary hover:underline">
                  <Workflow className="mr-1 inline h-3.5 w-3.5" />Document Flow →
                </Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {clientFlow.slice(0, 5).map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-md border p-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold">{d.id} <span className="font-normal text-muted-foreground">· {d.type}</span></p>
                      <p className="truncate text-[11px] text-muted-foreground">{d.detail}</p>
                    </div>
                    <Badge tone={d.status === "Open" ? "warning" : "success"}>{d.status}</Badge>
                  </div>
                ))}
                {clientFlow.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">No documents in the flow yet.</p>}
              </CardContent>
            </Card>

            {/* Transactions */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Transactions</CardTitle>
                <Link href="/finance" className="text-xs font-semibold text-primary hover:underline">Finance →</Link>
              </CardHeader>
              <CardContent>
                <Table>
                  <THead>
                    <TR><TH>Ref</TH><TH>Detail</TH><TH className="text-right">Amount</TH><TH>Status</TH></TR>
                  </THead>
                  <TBody>
                    {clientInvoices.map((i) => (
                      <TR key={i.id}>
                        <TD className="font-semibold text-primary">{i.id}</TD>
                        <TD className="text-muted-foreground">Invoice · IRN {i.irn}</TD>
                        <TD className="text-right font-semibold">{formatINR(i.amount, true)}</TD>
                        <TD><Badge tone={i.status === "Paid" ? "success" : "warning"}>{i.status}</Badge></TD>
                      </TR>
                    ))}
                    {clientLedger.map((l) => (
                      <TR key={l.voucher}>
                        <TD className="font-semibold text-primary">{l.voucher}</TD>
                        <TD className="max-w-[220px] truncate text-muted-foreground">{l.narration}</TD>
                        <TD className="text-right font-semibold">{formatINR(l.debit || l.credit, true)}</TD>
                        <TD><Badge tone="success">Posted</Badge></TD>
                      </TR>
                    ))}
                    {clientInvoices.length === 0 && clientLedger.length === 0 && (
                      <TR><TD colSpan={4} className="py-4 text-center text-xs text-muted-foreground">No recent transactions.</TD></TR>
                    )}
                  </TBody>
                </Table>
              </CardContent>
            </Card>

            {/* Documents + complaints */}
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <CardTitle>Files & complaints</CardTitle>
                <Link href="/documents" className="text-xs font-semibold text-primary hover:underline">Documents →</Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {clientDocs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between rounded-md border p-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-primary" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold">{d.name}</p>
                        <p className="text-[11px] text-muted-foreground">{d.type} · {d.version} · {formatDate(d.date)}</p>
                      </div>
                    </div>
                    <Badge tone="muted">{d.fileName.split(".").pop()?.toUpperCase()}</Badge>
                  </div>
                ))}
                {clientComplaints.map((c) => (
                  <div key={c.id} className="rounded-md border border-warning/40 bg-warning/5 p-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold">{c.id} — {c.issue}</p>
                      <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">Lot {c.lot} · {formatDate(c.date)}</p>
                  </div>
                ))}
                {clientDocs.length === 0 && clientComplaints.length === 0 && (
                  <p className="py-4 text-center text-xs text-muted-foreground">No files or complaints on record.</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {emailReport && <EmailDialog report={emailReport} onClose={() => setEmailReport(null)} />}
    </>
  );
}
