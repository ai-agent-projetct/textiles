"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { ClientSubnav } from "@/components/client-subnav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { useClients } from "@/stores/clients";
import { formatDate, formatINR } from "@/lib/utils";
import { ReceiptText, IndianRupee, CheckCircle2, Plus, FileSpreadsheet } from "lucide-react";

export default function CreditNotesPage() {
  const [newOpen, setNewOpen] = useState(false);
  const clients = useClients();
  const push = useToast((s) => s.push);

  const notes = clients.creditNotes;
  const total = notes.reduce((s, c) => s + c.amount, 0);
  const open = notes.filter((c) => c.status === "Open").length;

  return (
    <>
      <PageHeader
        title="Credit Notes"
        description="Adjustments against client invoices — each note reduces the linked invoice's balance due"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => downloadExcel({ filename: "credit-notes", sheetName: "Credit Notes", title: "Credit Notes", columns: [{ header: "Date", key: "date" }, { header: "CN No", key: "cnNo" }, { header: "Customer", key: "customer", width: 22 }, { header: "Against Invoice", key: "invoiceRef" }, { header: "Reason", key: "reason", width: 40 }, { header: "Amount ₹", key: "amount" }, { header: "Status", key: "status" }], rows: notes.map((c) => ({ ...c })) })}>
              <FileSpreadsheet className="h-4 w-4" /> Export
            </Button>
            <Button size="sm" onClick={() => setNewOpen(true)}><Plus className="h-4 w-4" /> New</Button>
          </>
        }
      />
      <ClientSubnav />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Credit Issued" value={formatINR(total, true)} icon={ReceiptText} sub={`${notes.length} notes`} />
        <KpiCard label="Open" value={`${open}`} icon={IndianRupee} sub="not yet adjusted" tone="warning" />
        <KpiCard label="Adjusted" value={`${notes.length - open}`} icon={CheckCircle2} sub="applied to invoices" tone="success" />
        <KpiCard label="This Month" value={`${notes.length}`} icon={ReceiptText} sub="Jul 2026" tone="info" />
      </div>

      <Card>
        <CardContent className="py-3">
          <p className="mb-3 text-sm font-bold">All Credit Notes</p>
          <Table>
            <THead>
              <TR>
                <TH>Date</TH><TH>CN No</TH><TH>Customer</TH><TH>Against Invoice</TH>
                <TH>Reason</TH><TH className="text-right">Amount</TH><TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {notes.map((c) => (
                <TR key={c.id}>
                  <TD className="text-muted-foreground">{formatDate(c.date)}</TD>
                  <TD className="font-semibold text-primary">{c.cnNo}</TD>
                  <TD className="font-medium">{c.customer}</TD>
                  <TD className="text-muted-foreground">{c.invoiceRef}</TD>
                  <TD className="max-w-[320px] truncate">{c.reason}</TD>
                  <TD className="text-right font-semibold">{formatINR(c.amount, true)}</TD>
                  <TD><Badge tone={c.status === "Adjusted" ? "success" : "warning"}>{c.status}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {newOpen && (
        <FormModal
          title="New Credit Note"
          description="Reduces the balance due on the linked invoice immediately."
          submitLabel="Issue credit note"
          onClose={() => setNewOpen(false)}
          fields={[
            { name: "invoiceRef", label: "Against invoice", type: "select", options: clients.invoices.map((i) => `${i.invoiceNo} — ${i.customer}`), required: true },
            { name: "amount", label: "Amount (₹)", type: "number", required: true },
            { name: "reason", label: "Reason", required: true, placeholder: "Rate difference / quality adjustment / return" },
          ]}
          onSubmit={(v) => {
            const invoiceNo = v.invoiceRef.split(" ")[0];
            const inv = clients.invoices.find((i) => i.invoiceNo === invoiceNo)!;
            clients.addCreditNote({ date: "2026-07-17", cnNo: `CN-${45 + clients.creditNotes.length}`, customer: inv.customer, invoiceRef: invoiceNo, reason: v.reason, amount: Number(v.amount), status: "Open" });
            push(`Credit note issued`, `${inv.customer} · ${formatINR(Number(v.amount), true)} against ${invoiceNo}. Invoice balance reduced.`);
          }}
        />
      )}
    </>
  );
}
