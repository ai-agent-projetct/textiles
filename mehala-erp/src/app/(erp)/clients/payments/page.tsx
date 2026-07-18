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
import { HandCoins, Landmark, IndianRupee, Plus, FileSpreadsheet, Banknote } from "lucide-react";

export default function PaymentsPage() {
  const [newOpen, setNewOpen] = useState(false);
  const clients = useClients();
  const push = useToast((s) => s.push);

  const payments = clients.payments;
  const total = payments.reduce((s, p) => s + p.amount, 0);
  const openInvoices = clients.invoices.filter((i) => i.balanceDue > 0);

  return (
    <>
      <PageHeader
        title="Payment Received"
        description="Client receipts — each payment reduces the invoice balance and posts a receipt voucher to Finance"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => downloadExcel({ filename: "payments-received", sheetName: "Payments", title: "Payments Received", columns: [{ header: "Date", key: "date" }, { header: "Receipt No", key: "receiptNo" }, { header: "Customer", key: "customer", width: 22 }, { header: "Invoice", key: "invoiceRef" }, { header: "Mode", key: "mode" }, { header: "Reference", key: "reference" }, { header: "Bank", key: "bank" }, { header: "Amount ₹", key: "amount" }], rows: payments.map((p) => ({ ...p })) })}>
              <FileSpreadsheet className="h-4 w-4" /> Export
            </Button>
            <Button size="sm" onClick={() => setNewOpen(true)}><Plus className="h-4 w-4" /> Record payment</Button>
          </>
        }
      />
      <ClientSubnav />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Received (total)" value={formatINR(total, true)} icon={HandCoins} sub={`${payments.length} receipts`} tone="success" />
        <KpiCard label="Open Invoices" value={`${openInvoices.length}`} icon={IndianRupee} sub={formatINR(openInvoices.reduce((s, i) => s + i.balanceDue, 0), true) + " outstanding"} tone="warning" />
        <KpiCard label="Banks" value="3" icon={Landmark} sub="HDFC · ICICI · SBI" tone="info" />
        <KpiCard label="Auto-posted" value={`${payments.length}`} icon={Banknote} sub="receipt vouchers in Day Book" />
      </div>

      <Card>
        <CardContent className="py-3">
          <p className="mb-3 text-sm font-bold">All Payments Received</p>
          <Table>
            <THead>
              <TR>
                <TH>Date</TH><TH>Receipt No</TH><TH>Customer</TH><TH>Invoice</TH>
                <TH>Mode</TH><TH>Reference</TH><TH>Bank</TH><TH className="text-right">Amount</TH>
              </TR>
            </THead>
            <TBody>
              {payments.map((p) => (
                <TR key={p.id}>
                  <TD className="text-muted-foreground">{formatDate(p.date)}</TD>
                  <TD className="font-semibold text-primary">{p.receiptNo}</TD>
                  <TD className="font-medium">{p.customer}</TD>
                  <TD className="text-muted-foreground">{p.invoiceRef}</TD>
                  <TD><Badge tone="info">{p.mode}</Badge></TD>
                  <TD className="font-mono text-[11px] text-muted-foreground">{p.reference}</TD>
                  <TD className="text-muted-foreground">{p.bank}</TD>
                  <TD className="text-right font-bold text-success">{formatINR(p.amount, true)}</TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {newOpen && (
        <FormModal
          title="Record Payment Received"
          description="Reduces the invoice balance and posts a receipt voucher into Finance → Day Book."
          submitLabel="Record payment"
          onClose={() => setNewOpen(false)}
          fields={[
            { name: "invoiceRef", label: "Against invoice", type: "select", options: openInvoices.length ? openInvoices.map((i) => `${i.invoiceNo} — ${i.customer} (${formatINR(i.balanceDue, true)} due)`) : ["— no open invoices —"], required: true },
            { name: "amount", label: "Amount (₹)", type: "number", required: true },
            { name: "mode", label: "Mode", type: "select", options: ["NEFT", "RTGS", "UPI", "Cheque", "Cash"] },
            { name: "bank", label: "Deposit to", type: "select", options: ["HDFC CA-2291", "ICICI CA-8804", "SBI CA-5521"] },
            { name: "reference", label: "UTR / Cheque no", required: true },
          ]}
          onSubmit={(v) => {
            if (openInvoices.length === 0) return "No open invoices to receive against.";
            const invoiceNo = v.invoiceRef.split(" ")[0];
            const inv = clients.invoices.find((i) => i.invoiceNo === invoiceNo)!;
            const amount = Number(v.amount);
            if (amount > inv.balanceDue) return `Amount exceeds balance due (${formatINR(inv.balanceDue, true)}).`;
            clients.recordPayment({ date: "2026-07-17", receiptNo: `RCP-${4472 + clients.payments.length}`, customer: inv.customer, invoiceRef: invoiceNo, mode: v.mode as "NEFT", reference: v.reference, amount, bank: v.bank });
            push(`Payment recorded`, `${inv.customer} · ${formatINR(amount, true)} against ${invoiceNo}. Receipt voucher posted to the Day Book; invoice balance updated.`);
          }}
        />
      )}
    </>
  );
}
