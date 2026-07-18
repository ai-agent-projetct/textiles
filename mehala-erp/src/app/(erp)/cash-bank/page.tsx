"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { accountBalance, useCashBank, type CbType } from "@/stores/cashbank";
import { formatDate, formatINR } from "@/lib/utils";
import { Wallet, Landmark, ArrowLeftRight, FileCheck, Plus, FileSpreadsheet } from "lucide-react";

export default function CashBankPage() {
  const [txnOpen, setTxnOpen] = useState(false);
  const [chequeOpen, setChequeOpen] = useState(false);
  const cb = useCashBank();
  const push = useToast((s) => s.push);

  const cashBal = accountBalance(cb, "Cash in Hand");
  const bankBal = cb.accounts.filter((a) => a.kind === "Bank").reduce((s, a) => s + accountBalance(cb, a.name), 0);
  const pendingCheques = cb.cheques.filter((c) => c.status === "Pending");

  return (
    <>
      <PageHeader
        title="Cash & Bank"
        description="Cash-in-hand, bank accounts, deposits, withdrawals, transfers and cheque register — every entry posts to the day book"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setChequeOpen(true)}>
              <FileCheck className="h-4 w-4" /> Add cheque
            </Button>
            <Button size="sm" onClick={() => setTxnOpen(true)}>
              <Plus className="h-4 w-4" /> New transaction
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Cash in Hand" value={formatINR(cashBal, true)} icon={Wallet} sub="petty cash + collections" tone="success" />
        <KpiCard label="Bank Balance (net)" value={formatINR(bankBal, true)} icon={Landmark} sub={`${cb.accounts.filter((a) => a.kind === "Bank").length} accounts incl. OD`} tone="info" />
        <KpiCard label="Transactions" value={`${cb.txns.length}`} icon={ArrowLeftRight} sub="this period" />
        <KpiCard label="Cheques Pending" value={`${pendingCheques.length}`} icon={FileCheck} sub={formatINR(pendingCheques.reduce((s, c) => s + c.amount, 0), true) + " in clearing"} tone="warning" />
      </div>

      {/* Account balances */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {cb.accounts.map((a) => {
          const bal = accountBalance(cb, a.name);
          return (
            <Card key={a.id} className="p-4">
              <div className="flex items-center gap-2">
                {a.kind === "Cash" ? <Wallet className="h-4 w-4 text-success" /> : <Landmark className="h-4 w-4 text-primary" />}
                <p className="text-xs font-semibold">{a.name}</p>
              </div>
              <p className={`mt-2 text-lg font-bold ${bal < 0 ? "text-danger" : ""}`}>{formatINR(bal, true)}</p>
              <p className="text-[11px] text-muted-foreground">{a.accountNo ?? "Physical cash"}</p>
            </Card>
          );
        })}
      </div>

      <Tabs defaultValue="txns">
        <TabsList>
          <TabsTrigger value="txns">Transactions</TabsTrigger>
          <TabsTrigger value="cheques">Cheque Register</TabsTrigger>
        </TabsList>

        <TabsContent value="txns">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Cash & bank transactions</CardTitle>
                <CardDescription>Deposits, withdrawals and transfers — each posts a matching voucher to Finance.</CardDescription>
              </div>
              <Button variant="outline" size="sm" onClick={() => downloadExcel({ filename: "cash-bank-txns", sheetName: "Transactions", title: "Cash & Bank Transactions", columns: [{ header: "Date", key: "date" }, { header: "Type", key: "type" }, { header: "From", key: "fromAccount", width: 16 }, { header: "To", key: "toAccount", width: 16 }, { header: "Party", key: "party", width: 26 }, { header: "Mode", key: "mode" }, { header: "Reference", key: "reference" }, { header: "Amount ₹", key: "amount" }], rows: cb.txns.map((t) => ({ ...t, toAccount: t.toAccount ?? "—" })) })}>
                <FileSpreadsheet className="h-4 w-4" /> Export
              </Button>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Date</TH><TH>Type</TH><TH>From</TH><TH>To</TH><TH>Party</TH>
                    <TH>Mode</TH><TH>Reference</TH><TH className="text-right">Amount</TH>
                  </TR>
                </THead>
                <TBody>
                  {cb.txns.map((t) => (
                    <TR key={t.id}>
                      <TD className="text-muted-foreground">{formatDate(t.date)}</TD>
                      <TD>
                        <Badge tone={t.type === "Cash In" ? "success" : t.type === "Cash Out" ? "danger" : "info"}>{t.type}</Badge>
                      </TD>
                      <TD className="font-medium">{t.fromAccount}</TD>
                      <TD className="text-muted-foreground">{t.toAccount ?? "—"}</TD>
                      <TD>{t.party}</TD>
                      <TD className="text-muted-foreground">{t.mode}</TD>
                      <TD className="font-mono text-[11px] text-muted-foreground">{t.reference}</TD>
                      <TD className="text-right font-semibold">{formatINR(t.amount, true)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="cheques">
          <Card>
            <CardHeader>
              <CardTitle>Cheque register</CardTitle>
              <CardDescription>Track issued & received cheques through clearing; mark cleared or bounced.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Cheque No</TH><TH>Party</TH><TH>Bank</TH><TH>Direction</TH>
                    <TH>Date</TH><TH className="text-right">Amount</TH><TH>Status</TH><TH></TH>
                  </TR>
                </THead>
                <TBody>
                  {cb.cheques.map((c) => (
                    <TR key={c.id}>
                      <TD className="font-mono font-semibold text-primary">{c.chequeNo}</TD>
                      <TD className="font-medium">{c.party}</TD>
                      <TD className="text-muted-foreground">{c.bank}</TD>
                      <TD><Badge tone={c.direction === "Received" ? "success" : "info"}>{c.direction}</Badge></TD>
                      <TD>{formatDate(c.date)}</TD>
                      <TD className="text-right font-semibold">{formatINR(c.amount, true)}</TD>
                      <TD>
                        <Badge tone={c.status === "Cleared" ? "success" : c.status === "Bounced" ? "danger" : "warning"}>{c.status}</Badge>
                      </TD>
                      <TD>
                        {c.status === "Pending" && (
                          <div className="flex gap-1.5">
                            <Button size="sm" className="h-6 px-2 text-[10px]" onClick={() => { cb.setChequeStatus(c.id, "Cleared"); push(`Cheque ${c.chequeNo} cleared`, `${c.party} · ${formatINR(c.amount, true)} realised.`); }}>Clear</Button>
                            <Button variant="outline" size="sm" className="h-6 px-2 text-[10px] text-danger" onClick={() => { cb.setChequeStatus(c.id, "Bounced"); push(`Cheque ${c.chequeNo} bounced`, `${c.party} — follow-up + bank charges to be booked.`, "danger"); }}>Bounce</Button>
                          </div>
                        )}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {txnOpen && (
        <FormModal
          title="New Cash / Bank Transaction"
          description="Posts a receipt, payment or contra voucher to the Finance day book."
          submitLabel="Save transaction"
          onClose={() => setTxnOpen(false)}
          fields={[
            { name: "type", label: "Type", type: "select", options: ["Cash In", "Cash Out", "Deposit", "Withdraw", "Bank Transfer"], required: true },
            { name: "fromAccount", label: "From account", type: "select", options: cb.accounts.map((a) => a.name), required: true },
            { name: "toAccount", label: "To account (transfers)", type: "select", options: ["—", ...cb.accounts.map((a) => a.name)] },
            { name: "amount", label: "Amount (₹)", type: "number", required: true },
            { name: "party", label: "Party / description", required: true },
            { name: "mode", label: "Mode", type: "select", options: ["Cash", "NEFT", "RTGS", "UPI", "Cheque", "Cash Deposit", "Cash Withdrawal"] },
            { name: "reference", label: "Reference no", required: true },
          ]}
          onSubmit={(v) => {
            const type = v.type as CbType;
            const needsTo = type === "Deposit" || type === "Withdraw" || type === "Bank Transfer";
            if (needsTo && (v.toAccount === "—" || v.toAccount === v.fromAccount)) return "Select a different destination account for transfers/deposits.";
            cb.addTxn({
              date: "2026-07-18", type, fromAccount: v.fromAccount,
              toAccount: needsTo ? v.toAccount : undefined, amount: Number(v.amount),
              party: v.party, mode: v.mode, reference: v.reference, note: v.party,
            });
            push(`${type} recorded`, `${formatINR(Number(v.amount), true)} · ${v.party}. Voucher posted to the Day Book; balances updated.`);
          }}
        />
      )}

      {chequeOpen && (
        <FormModal
          title="Add Cheque"
          submitLabel="Add to register"
          onClose={() => setChequeOpen(false)}
          fields={[
            { name: "chequeNo", label: "Cheque no", required: true },
            { name: "party", label: "Party", required: true },
            { name: "bank", label: "Bank", type: "select", options: ["HDFC CA-2291", "ICICI CA-8804", "SBI CA-5521"], required: true },
            { name: "amount", label: "Amount (₹)", type: "number", required: true },
            { name: "direction", label: "Direction", type: "select", options: ["Received", "Issued"], required: true },
          ]}
          onSubmit={(v) => {
            cb.addCheque({ chequeNo: v.chequeNo, party: v.party, bank: v.bank, amount: Number(v.amount), date: "2026-07-18", direction: v.direction as "Received" | "Issued", status: "Pending" });
            push(`Cheque ${v.chequeNo} added`, `${v.direction} · ${v.party} · ${formatINR(Number(v.amount), true)} — pending clearance.`);
          }}
        />
      )}
    </>
  );
}
