"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { ApexChart } from "@/components/charts/apex";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { nextId, useErp } from "@/stores/erp";
import { formatDate, formatINR } from "@/lib/utils";
import { Receipt, Wallet, FileClock, TrendingDown, Plus, FileSpreadsheet } from "lucide-react";

const CATEGORIES = ["Power & Fuel", "Repairs & Maintenance", "Freight & Logistics", "Staff Welfare", "Professional Fees", "Travel", "Printing & Stationery", "Miscellaneous"];
const COST_CENTERS = ["Unit 1 — Spinning", "Unit 2 — Spinning", "Unit 3 — OE + Doubling", "Sales", "Accounts", "HR", "Engineering"];
const PAY_MODES = ["Petty Cash", "HDFC CA-2291", "ICICI CA-8804", "Corporate Card"];

export default function ExpensesPage() {
  const [addOpen, setAddOpen] = useState(false);
  const expenses = useErp((s) => s.expenses);
  const addExpense = useErp((s) => s.addExpense);
  const setExpenseStatus = useErp((s) => s.setExpenseStatus);
  const addVoucher = useErp((s) => s.addVoucher);
  const push = useToast((s) => s.push);

  const mtd = expenses.reduce((s, e) => s + e.amount, 0);
  const pending = expenses.filter((e) => e.status === "Pending Approval");
  const byCategory = CATEGORIES.map((c) => ({
    cat: c,
    total: expenses.filter((e) => e.category === c).reduce((s, e) => s + e.amount, 0),
  })).filter((x) => x.total > 0);

  return (
    <>
      <PageHeader
        title="Expenses"
        description="Operational expense entries by category and cost centre — approved expenses post straight into the finance day book"
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                downloadExcel({
                  filename: "expense-register",
                  sheetName: "Expenses",
                  title: "Expense Register — Jul 2026 (MTD)",
                  columns: [
                    { header: "ID", key: "id" }, { header: "Date", key: "date" },
                    { header: "Category", key: "category" }, { header: "Cost Centre", key: "costCenter" },
                    { header: "Description", key: "description", width: 44 },
                    { header: "Amount ₹", key: "amount" }, { header: "Paid Via", key: "paidVia" },
                    { header: "Status", key: "status" },
                  ],
                  rows: expenses.map((e) => ({ ...e })),
                })
              }
            >
              <FileSpreadsheet className="h-4 w-4" /> Export register
            </Button>
            <Button size="sm" onClick={() => setAddOpen(true)}>
              <Plus className="h-4 w-4" /> New expense
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Expenses (MTD)" value={formatINR(mtd, true)} icon={Receipt} sub={`${expenses.length} entries`} />
        <KpiCard label="Pending Approval" value={`${pending.length}`} icon={FileClock} sub={pending[0] ? pending[0].description.slice(0, 30) + "…" : "queue clear"} tone="warning" />
        <KpiCard label="Petty Cash Balance" value={formatINR(84600, true)} icon={Wallet} sub="float ₹1.5 L · refill at ₹50 K" tone="info" />
        <KpiCard label="vs Budget (Jul)" value="−4.2%" icon={TrendingDown} sub="under budget so far" tone="success" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Expense register</CardTitle>
            <CardDescription>Approve here → a payment voucher posts to Finance → Day Book automatically.</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <THead>
                <TR>
                  <TH>ID</TH><TH>Date</TH><TH>Category</TH><TH>Cost Centre</TH>
                  <TH>Description</TH><TH className="text-right">Amount</TH><TH>Status</TH><TH></TH>
                </TR>
              </THead>
              <TBody>
                {expenses.map((e) => (
                  <TR key={e.id}>
                    <TD className="font-semibold text-primary">{e.id}</TD>
                    <TD>{formatDate(e.date)}</TD>
                    <TD><Badge tone="muted">{e.category}</Badge></TD>
                    <TD className="text-muted-foreground">{e.costCenter}</TD>
                    <TD className="max-w-[240px] truncate">{e.description}</TD>
                    <TD className="text-right font-semibold">{formatINR(e.amount, true)}</TD>
                    <TD>
                      <Badge tone={e.status === "Paid" ? "success" : e.status === "Approved" ? "info" : "warning"}>
                        {e.status}
                      </Badge>
                    </TD>
                    <TD>
                      {e.status === "Pending Approval" && (
                        <Button
                          size="sm"
                          className="h-6 px-2 text-[10px]"
                          onClick={() => {
                            setExpenseStatus(e.id, "Approved");
                            addVoucher({
                              date: "2026-07-17",
                              voucher: nextId("PMT-", useErp.getState().ledgerEntries.filter((l) => l.voucher.startsWith("PMT-")).map((l) => ({ id: l.voucher }))),
                              type: "Payment",
                              account: e.paidVia,
                              narration: `${e.category} — ${e.description} (${e.id})`,
                              debit: 0,
                              credit: e.amount,
                            });
                            push(`${e.id} approved`, `Payment voucher posted to the Day Book against ${e.paidVia} · cost centre ${e.costCenter}.`);
                          }}
                        >
                          Approve
                        </Button>
                      )}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>By category (MTD)</CardTitle>
            <CardDescription>Cost-centre P&L picks these up automatically.</CardDescription>
          </CardHeader>
          <CardContent>
            <ApexChart
              type="donut"
              height={280}
              series={byCategory.map((x) => x.total)}
              options={{
                labels: byCategory.map((x) => x.cat),
                legend: { position: "bottom" },
                stroke: { width: 0 },
                plotOptions: { pie: { donut: { size: "68%" } } },
              }}
            />
          </CardContent>
        </Card>
      </div>

      {addOpen && (
        <FormModal
          title="New expense"
          description="Entries above ₹25,000 route for approval; smaller entries post immediately."
          submitLabel="Save expense"
          onClose={() => setAddOpen(false)}
          fields={[
            { name: "category", label: "Category", type: "select", options: CATEGORIES, required: true },
            { name: "costCenter", label: "Cost centre", type: "select", options: COST_CENTERS, required: true },
            { name: "description", label: "Description", required: true },
            { name: "amount", label: "Amount (₹)", type: "number", required: true },
            { name: "paidVia", label: "Paid via", type: "select", options: PAY_MODES, required: true },
          ]}
          onSubmit={(v) => {
            const amount = Number(v.amount);
            const id = nextId("EXP-", useErp.getState().expenses);
            const needsApproval = amount > 25000;
            addExpense({
              id,
              date: "2026-07-17",
              category: v.category,
              costCenter: v.costCenter,
              description: v.description,
              amount,
              paidVia: v.paidVia,
              status: needsApproval ? "Pending Approval" : "Paid",
            });
            if (!needsApproval) {
              addVoucher({
                date: "2026-07-17",
                voucher: nextId("PMT-", useErp.getState().ledgerEntries.filter((l) => l.voucher.startsWith("PMT-")).map((l) => ({ id: l.voucher }))),
                type: "Payment",
                account: v.paidVia,
                narration: `${v.category} — ${v.description} (${id})`,
                debit: 0,
                credit: amount,
              });
            }
            push(
              `${id} saved`,
              needsApproval
                ? `${formatINR(amount, true)} exceeds ₹25 K — routed to Accounts for approval.`
                : `${formatINR(amount, true)} paid via ${v.paidVia}; voucher posted to the Day Book.`
            );
          }}
        />
      )}
    </>
  );
}
