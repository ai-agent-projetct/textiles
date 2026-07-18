"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmailDialog } from "@/components/email-dialog";
import { downloadExcel } from "@/lib/excel";
import { getReport, reportsByCategory, type ReportDef } from "@/lib/reports-registry";
import { formatINR } from "@/lib/utils";
import {
  FileSpreadsheet, IndianRupee, Landmark, Mail, ReceiptText, ShieldCheck,
} from "lucide-react";

const FILING_TRACKER = [
  { ret: "GSTR-1", period: "Jun 2026", due: "11 Jul 2026", filed: "11 Jul 2026", arn: "AA330726000841X", status: "Filed" },
  { ret: "GSTR-3B", period: "Jun 2026", due: "20 Jul 2026", filed: "—", arn: "—", status: "Due in 4 days" },
  { ret: "GSTR-1", period: "Jul 2026", due: "11 Aug 2026", filed: "—", arn: "—", status: "Open period" },
  { ret: "ITC-04 (Job work)", period: "Apr–Jun 2026", due: "25 Jul 2026", filed: "—", arn: "—", status: "Due in 9 days" },
  { ret: "GSTR-9 (Annual)", period: "FY 2025-26", due: "31 Dec 2026", filed: "—", arn: "—", status: "Not yet due" },
];

const GST_DOWNLOADS: { reportId: string; note: string }[] = [
  { reportId: "gstr1-b2b", note: "Invoice-level B2B annexure in portal-ready columns" },
  { reportId: "gstr1-hsn", note: "HSN-wise outward summary (Table 12)" },
  { reportId: "gstr3b-summary", note: "3B computation — outward, ITC and net payable" },
  { reportId: "gstr2b-itc-recon", note: "2B vs books reconciliation with mismatch reasons" },
  { reportId: "einvoice-register", note: "IRN / acknowledgement register from the IRP" },
  { reportId: "eway-register", note: "E-way bills with vehicle, validity and status" },
];

export default function GstPage() {
  const [emailReport, setEmailReport] = useState<ReportDef | null>(null);
  const gstReports = reportsByCategory("GST");

  const download = (r: ReportDef) =>
    downloadExcel({
      filename: r.id,
      sheetName: "GST",
      columns: r.columns,
      rows: r.rows(),
      title: `${r.name} — GSTIN 33AAACM1234P1ZV — Jul 2026`,
    });

  return (
    <>
      <PageHeader
        title="GST Returns & Documents"
        description="GSTIN 33AAACM1234P1ZV · Tamil Nadu · Monthly filer · e-invoice & e-way live"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Output Tax (Jul MTD)" value={formatINR(2113712, true)} icon={ReceiptText} sub="incl. IGST ₹83.5 K" />
        <KpiCard label="Eligible ITC (2B)" value={formatINR(1696200, true)} icon={Landmark} sub="₹1.15 L not yet in 2B" tone="info" />
        <KpiCard label="Net Payable (est.)" value={formatINR(656012, true)} icon={IndianRupee} sub="GSTR-3B due 20 Jul" tone="warning" />
        <KpiCard label="Compliance Score" value="98%" icon={ShieldCheck} sub="0 late filings in FY 26-27" tone="success" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Filing tracker</CardTitle>
          <CardDescription>Live from the GST APIs; ARN captured on submission.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Return</TH><TH>Period</TH><TH>Due Date</TH><TH>Filed On</TH><TH>ARN</TH><TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {FILING_TRACKER.map((f) => (
                <TR key={`${f.ret}-${f.period}`}>
                  <TD className="font-semibold">{f.ret}</TD>
                  <TD>{f.period}</TD>
                  <TD>{f.due}</TD>
                  <TD className="text-muted-foreground">{f.filed}</TD>
                  <TD className="font-mono text-xs text-muted-foreground">{f.arn}</TD>
                  <TD>
                    <Badge tone={f.status === "Filed" ? "success" : f.status.startsWith("Due") ? "warning" : "muted"}>
                      {f.status}
                    </Badge>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Return documents — download as Excel</CardTitle>
          <CardDescription>
            Portal-ready workbooks for filing and CA review; every document can also be emailed directly.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-2.5 md:grid-cols-2">
          {GST_DOWNLOADS.map(({ reportId, note }) => {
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

      <div className="rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
        <span className="font-semibold">ITC watch:</span> Lakshmi Card Clothing
        invoice LCC/886 (₹1.15 L ITC) is booked but not yet in GSTR-2B — vendor
        yet to file. Sri Murugan Transport appears in 2B but is unbooked
        (₹56 K) — verify RCM applicability before 3B. Full details in the
        2B reconciliation download ({gstReports.length} GST documents available).
      </div>

      {emailReport && (
        <EmailDialog report={emailReport} onClose={() => setEmailReport(null)} />
      )}
    </>
  );
}
