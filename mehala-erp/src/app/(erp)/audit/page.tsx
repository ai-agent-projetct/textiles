"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmailDialog } from "@/components/email-dialog";
import { downloadExcel } from "@/lib/excel";
import { getReport, type ReportDef } from "@/lib/reports-registry";
import {
  CheckCircle2, Clock, FileSpreadsheet, FolderLock, Mail, ScrollText,
} from "lucide-react";

const AUDIT_PACK: { reportId: string; note: string }[] = [
  { reportId: "trial-balance", note: "Account-wise with opening, movements and closing" },
  { reportId: "profit-loss", note: "FYTD P&L with % of revenue" },
  { reportId: "balance-sheet", note: "Position vs previous year-end" },
  { reportId: "cash-flow", note: "Indirect method, FYTD" },
  { reportId: "fixed-asset-register", note: "Block-wise cost, additions, depreciation, WDV" },
  { reportId: "stock-valuation", note: "FIFO valuation across warehouses" },
  { reportId: "related-party", note: "AS-18 / Sec 188 disclosures with arm's-length notes" },
  { reportId: "statutory-dues", note: "Form 3CD Clause 26 — dues vs payment dates" },
  { reportId: "tds-register", note: "Section-wise deduction and challan trail" },
  { reportId: "debtors-confirmation", note: "External balance confirmations — customers" },
  { reportId: "creditors-confirmation", note: "External balance confirmations — vendors" },
  { reportId: "audit-trail-export", note: "MCA-mandated audit trail (edit log) extract" },
];

const FILING_CALENDAR = [
  { item: "Tax Audit — Form 3CA/3CD", authority: "Income Tax", due: "30 Sep 2026", status: "Fieldwork in progress" },
  { item: "ITR-6 (Company return)", authority: "Income Tax", due: "31 Oct 2026", status: "Pending audit" },
  { item: "AOC-4 (Financials)", authority: "MCA / ROC", due: "29 Oct 2026", status: "Pending AGM" },
  { item: "MGT-7 (Annual return)", authority: "MCA / ROC", due: "28 Nov 2026", status: "Pending AGM" },
  { item: "GSTR-9 / 9C (Annual + reco)", authority: "GST", due: "31 Dec 2026", status: "Not started" },
  { item: "AGM", authority: "Companies Act", due: "30 Sep 2026", status: "Notice drafted" },
];

const CHECKLIST = [
  { item: "Books closed & TB tallied (Apr–Jun)", done: true },
  { item: "Bank reconciliations — all 4 accounts", done: true },
  { item: "Debtors/creditors confirmations dispatched", done: true },
  { item: "Physical stock verification (Q1 cycle counts)", done: true },
  { item: "Fixed asset physical verification", done: false },
  { item: "GST 2B vs books reconciliation signed off", done: false },
  { item: "Related party contracts — board approvals filed", done: true },
  { item: "Contingent liabilities schedule updated", done: false },
];

export default function AuditPage() {
  const [emailReport, setEmailReport] = useState<ReportDef | null>(null);

  const download = (r: ReportDef) =>
    downloadExcel({
      filename: r.id,
      sheetName: r.category,
      columns: r.columns,
      rows: r.rows(),
      title: `${r.name} — Audit Pack FY 2026-27 (as at 16 Jul 2026)`,
    });

  const downloadFullPack = async () => {
    for (const { reportId } of AUDIT_PACK) {
      const r = getReport(reportId);
      if (r) await download(r);
    }
  };

  const doneCount = CHECKLIST.filter((c) => c.done).length;

  return (
    <>
      <PageHeader
        title="Auditor Filing"
        description="Audit pack, statutory filing calendar and readiness checklist — auditor role gets read-only access with IP restriction"
        actions={
          <Button size="sm" onClick={downloadFullPack}>
            <FolderLock className="h-4 w-4" /> Download full audit pack ({AUDIT_PACK.length} files)
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Audit pack — Excel downloads</CardTitle>
            <CardDescription>
              Statements and registers the statutory auditor needs, generated live from the books.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2.5 md:grid-cols-2">
            {AUDIT_PACK.map(({ reportId, note }) => {
              const r = getReport(reportId);
              if (!r) return null;
              return (
                <div key={reportId} className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">{r.name}</p>
                    <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{note}</p>
                  </div>
                  <div className="flex shrink-0 gap-1.5">
                    <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]" onClick={() => download(r)}>
                      <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
                    </Button>
                    <Button size="sm" className="h-7 px-2 text-[11px]" onClick={() => setEmailReport(r)}>
                      <Mail className="h-3.5 w-3.5" /> Email
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Audit readiness</CardTitle>
            <CardDescription>{doneCount} of {CHECKLIST.length} items complete</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {CHECKLIST.map((c) => (
              <div key={c.item} className="flex items-start gap-2.5 rounded-md border p-2.5">
                {c.done ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                ) : (
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                )}
                <span className={`text-xs ${c.done ? "" : "font-medium"}`}>{c.item}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-primary" /> Statutory filing calendar — FY 2026-27
          </CardTitle>
          <CardDescription>Income tax, ROC and GST annual obligations with owner reminders via WhatsApp/email.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR><TH>Filing</TH><TH>Authority</TH><TH>Due Date</TH><TH>Status</TH></TR>
            </THead>
            <TBody>
              {FILING_CALENDAR.map((f) => (
                <TR key={f.item}>
                  <TD className="font-medium">{f.item}</TD>
                  <TD className="text-muted-foreground">{f.authority}</TD>
                  <TD>{f.due}</TD>
                  <TD>
                    <Badge tone={f.status === "Not started" ? "danger" : f.status.startsWith("Pending") ? "warning" : "info"}>
                      {f.status}
                    </Badge>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {emailReport && (
        <EmailDialog report={emailReport} onClose={() => setEmailReport(null)} />
      )}
    </>
  );
}
