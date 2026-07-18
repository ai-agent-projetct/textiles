"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { ApexChart } from "@/components/charts/apex";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { bankAccounts, financeSnapshot as fin, revenueVsExpense } from "@/lib/data";
import { nextId, useErp } from "@/stores/erp";
import { formatDate, formatINR } from "@/lib/utils";
import { Banknote, Landmark, ReceiptIndianRupee, TrendingUp, Plus, CheckCircle2 } from "lucide-react";

const RECON_LINES = [
  { ref: "UTR-HD8841022", date: "15 Jul", amount: 1840000, narration: "NEFT credit — SRI GANGA FABRICS", suggestion: "RCP-4471" },
  { ref: "CHQ-002214", date: "15 Jul", amount: -1900000, narration: "Cheque debit — RELIANCE POLYMERS", suggestion: "PMT-3388" },
  { ref: "UTR-SB5521904", date: "13 Jul", amount: 3924000, narration: "SWIFT credit — RAVENNA SPA (EUR conv.)", suggestion: "RCP-4470" },
  { ref: "ACH-TNEB-0714", date: "14 Jul", amount: -3865000, narration: "ACH debit — TNEB TANGEDCO", suggestion: "PMT-3387" },
];

export default function FinancePage() {
  const [voucherOpen, setVoucherOpen] = useState(false);
  const [reconOpen, setReconOpen] = useState(false);
  const [matched, setMatched] = useState<string[]>([]);
  const ledgerEntries = useErp((s) => s.ledgerEntries);
  const addVoucher = useErp((s) => s.addVoucher);
  const push = useToast((s) => s.push);

  return (
    <>
      <PageHeader
        title="Finance"
        description="Books, banking, GST/TDS, P&L — day books through balance sheet"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setReconOpen(true)}>
              Bank reconciliation
            </Button>
            <Button size="sm" onClick={() => setVoucherOpen(true)}>
              <Plus className="h-4 w-4" /> New voucher
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Cash & Bank" value={formatINR(fin.cashAndBank, true)} icon={Landmark} sub="4 accounts + OD headroom ₹2.75 Cr" />
        <KpiCard label="Receivables" value={formatINR(fin.receivables, true)} icon={ReceiptIndianRupee} sub={`Payables ${formatINR(fin.payables, true)}`} tone="warning" />
        <KpiCard label="Revenue FYTD" value={formatINR(fin.revenueFyTd, true)} icon={TrendingUp} trend={{ value: "11.2%", up: true }} sub="vs FY 25-26" tone="success" />
        <KpiCard label="Net Profit FYTD" value={formatINR(fin.netProfitFyTd, true)} icon={Banknote} sub={`EBITDA ${formatINR(fin.ebitdaFyTd, true)} (14.0%)`} tone="success" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Revenue vs Expense (₹ Lakh)</CardTitle>
            <CardDescription>Monthly, Feb – Jul 2026 (MTD)</CardDescription>
          </CardHeader>
          <CardContent>
            <ApexChart
              type="bar"
              height={280}
              series={[
                { name: "Revenue", data: revenueVsExpense.revenue },
                { name: "Expense", data: revenueVsExpense.expense },
              ]}
              options={{
                xaxis: { categories: revenueVsExpense.categories },
                plotOptions: { bar: { borderRadius: 4, columnWidth: "50%" } },
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Bank accounts</CardTitle>
            <CardDescription>Live balances via banking APIs (ICICI/HDFC/SBI/Axis)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {bankAccounts.map((b) => (
              <div key={b.account} className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <p className="text-xs font-semibold">{b.bank} · {b.account}</p>
                  <p className="text-[11px] text-muted-foreground">{b.type}</p>
                </div>
                <span className={`text-sm font-bold ${b.balance < 0 ? "text-danger" : "text-success"}`}>
                  {formatINR(b.balance, true)}
                </span>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-md bg-warning/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-warning">GST payable (Jul)</p>
                <p className="mt-0.5 text-sm font-bold">{formatINR(fin.gstPayableJul, true)}</p>
              </div>
              <div className="rounded-md bg-info/10 p-3">
                <p className="text-[10px] font-bold uppercase tracking-wider text-info">TDS payable (Jul)</p>
                <p className="mt-0.5 text-sm font-bold">{formatINR(fin.tdsPayableJul, true)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="daybook">
        <TabsList>
          <TabsTrigger value="daybook">Day Book</TabsTrigger>
          <TabsTrigger value="statements">Statements</TabsTrigger>
        </TabsList>

        <TabsContent value="daybook">
          <Card>
            <CardHeader>
              <CardTitle>Recent vouchers</CardTitle>
              <CardDescription>Receipt · Payment · Journal · Contra with full audit trail.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Date</TH><TH>Voucher</TH><TH>Type</TH><TH>Account</TH>
                    <TH>Narration</TH><TH className="text-right">Debit</TH><TH className="text-right">Credit</TH>
                  </TR>
                </THead>
                <TBody>
                  {ledgerEntries.map((l) => (
                    <TR key={l.voucher}>
                      <TD>{formatDate(l.date)}</TD>
                      <TD className="font-semibold text-primary">{l.voucher}</TD>
                      <TD><Badge tone={l.type === "Receipt" ? "success" : l.type === "Payment" ? "warning" : "info"}>{l.type}</Badge></TD>
                      <TD>{l.account}</TD>
                      <TD className="max-w-[320px] truncate text-muted-foreground">{l.narration}</TD>
                      <TD className="text-right font-medium text-success">{l.debit ? formatINR(l.debit, true) : "—"}</TD>
                      <TD className="text-right font-medium text-danger">{l.credit ? formatINR(l.credit, true) : "—"}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="statements">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>P&L snapshot — FYTD (Apr–Jul 2026)</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TBody>
                    {[
                      ["Revenue from operations", fin.revenueFyTd],
                      ["Raw material consumed", -262440000],
                      ["Power & fuel", -43740000],
                      ["Employee cost", -77760000],
                      ["Other expenses", -34020000],
                      ["EBITDA", fin.ebitdaFyTd],
                      ["Depreciation & finance cost", -26730000],
                      ["Net profit (PBT)", fin.netProfitFyTd],
                    ].map(([label, v]) => {
                      const bold = ["EBITDA", "Net profit (PBT)", "Revenue from operations"].includes(label as string);
                      return (
                        <TR key={label as string}>
                          <TD className={bold ? "font-bold" : "text-muted-foreground"}>{label}</TD>
                          <TD className={`text-right ${bold ? "font-bold" : ""} ${(v as number) < 0 ? "text-muted-foreground" : "text-success"}`}>
                            {(v as number) < 0 ? `(${formatINR(Math.abs(v as number), true)})` : formatINR(v as number, true)}
                          </TD>
                        </TR>
                      );
                    })}
                  </TBody>
                </Table>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Compliance calendar</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {[
                  { label: "GSTR-1 (Jun)", status: "Filed 11 Jul" },
                  { label: "GSTR-3B (Jun)", status: "Due 20 Jul" },
                  { label: "TDS payment (Jul)", status: "Due 07 Aug" },
                  { label: "Advance tax Q2", status: "Due 15 Sep" },
                  { label: "E-invoice sync", status: "Live — IRP connected" },
                ].map((r) => (
                  <div key={r.label} className="flex items-center justify-between rounded-md border p-3">
                    <span className="text-xs font-medium">{r.label}</span>
                    <Badge tone={r.status.startsWith("Due") ? "warning" : "success"}>{r.status}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* New voucher */}
      {voucherOpen && (
        <FormModal
          title="New voucher"
          description="Posts to the day book immediately; ledger and trial balance update in real time."
          submitLabel="Post voucher"
          onClose={() => setVoucherOpen(false)}
          fields={[
            { name: "type", label: "Voucher type", type: "select", options: ["Receipt", "Payment", "Journal", "Contra"], required: true },
            { name: "account", label: "Bank / account", type: "select", options: ["HDFC CA-2291", "ICICI CA-8804", "SBI CA-5521", "Axis OD-1104", "Cash", "Depreciation", "Round-off"], required: true },
            { name: "amount", label: "Amount (₹)", type: "number", required: true },
            { name: "narration", label: "Narration", required: true, placeholder: "e.g. Advance to Guntur Cotton Traders" },
          ]}
          onSubmit={(v) => {
            const type = v.type as "Receipt" | "Payment" | "Journal" | "Contra";
            const prefix = { Receipt: "RCP-", Payment: "PMT-", Journal: "JRN-", Contra: "CNT-" }[type];
            const id = nextId(prefix, useErp.getState().ledgerEntries.map((l) => ({ id: l.voucher })).filter((x) => x.id.startsWith(prefix)));
            const amt = Number(v.amount);
            addVoucher({
              date: "2026-07-16",
              voucher: id,
              type,
              account: v.account,
              narration: v.narration,
              debit: type === "Receipt" || type === "Journal" || type === "Contra" ? amt : 0,
              credit: type === "Payment" || type === "Journal" || type === "Contra" ? amt : 0,
            });
            push(`${id} posted`, `${type} · ${v.account} · ${formatINR(amt, true)} — "${v.narration}". Audit-trail entry logged.`);
          }}
        />
      )}

      {/* Bank reconciliation */}
      {reconOpen && (
        <Modal
          title="Bank reconciliation — HDFC CA-2291"
          description="Statement pulled via bank API · AI suggests the matching voucher for each line"
          onClose={() => setReconOpen(false)}
          wide
        >
          <div className="space-y-2">
            {RECON_LINES.map((l) => {
              const isMatched = matched.includes(l.ref);
              return (
                <div key={l.ref} className={`flex items-center justify-between gap-3 rounded-md border p-3 ${isMatched ? "border-success/40 bg-success/5" : ""}`}>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">{l.narration}</p>
                    <p className="mt-0.5 text-[11px] text-muted-foreground">
                      {l.ref} · {l.date} · <span className={l.amount < 0 ? "font-semibold text-danger" : "font-semibold text-success"}>{formatINR(Math.abs(l.amount), true)} {l.amount < 0 ? "Dr" : "Cr"}</span> · suggested: {l.suggestion}
                    </p>
                  </div>
                  {isMatched ? (
                    <Badge tone="success"><CheckCircle2 className="h-3 w-3" /> Matched</Badge>
                  ) : (
                    <Button
                      size="sm"
                      className="h-7 shrink-0 px-2.5 text-[11px]"
                      onClick={() => {
                        const next = [...matched, l.ref];
                        setMatched(next);
                        if (next.length === RECON_LINES.length)
                          push("Reconciliation complete", "All 4 statement lines matched to vouchers. HDFC CA-2291 reconciles to the paisa — statement saved for the auditor.");
                      }}
                    >
                      Match {l.suggestion}
                    </Button>
                  )}
                </div>
              );
            })}
            <p className="rounded-md bg-accent p-3 text-[11px] leading-relaxed text-accent-foreground">
              {matched.length}/{RECON_LINES.length} matched — AI pre-matches on UTR, amount and date; unmatched lines older than 7 days escalate to Accounts.
            </p>
          </div>
        </Modal>
      )}
    </>
  );
}
