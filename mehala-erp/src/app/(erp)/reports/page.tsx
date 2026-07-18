"use client";

import { useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { EmailDialog } from "@/components/email-dialog";
import { downloadCsv, downloadExcel } from "@/lib/excel";
import { REPORT_CATEGORIES, REPORTS, type ReportDef } from "@/lib/reports-registry";
import { useOutbox } from "@/stores/outbox";
import {
  ChevronDown, ChevronUp, Download, Eye, FileSpreadsheet, FileText,
  FileUp, Mail, Send,
} from "lucide-react";

export default function ReportsPage() {
  const [q, setQ] = useState("");
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [emailReport, setEmailReport] = useState<ReportDef | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const sent = useOutbox((s) => s.sent);

  const match = (r: ReportDef) =>
    r.name.toLowerCase().includes(q.toLowerCase()) ||
    r.category.toLowerCase().includes(q.toLowerCase());

  const exportExcel = async (r: ReportDef) => {
    setBusy(r.id);
    try {
      await downloadExcel({
        filename: r.id,
        sheetName: r.category,
        columns: r.columns,
        rows: r.rows(),
        title: r.name,
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <PageHeader
        title="Report Center"
        description={`${REPORTS.length} reports · every report downloads as a real Excel/CSV file, previews in place, and can be emailed directly`}
        actions={
          <>
            <Link href="/imports">
              <Button variant="outline" size="sm">
                <FileUp className="h-4 w-4" /> Import / Export Center
              </Button>
            </Link>
            <Input
              placeholder="Search reports…"
              className="w-56"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </>
        }
      />

      <div className="space-y-5">
        {REPORT_CATEGORIES.map((cat) => {
          const items = REPORTS.filter((r) => r.category === cat && match(r));
          if (items.length === 0) return null;
          return (
            <div key={cat}>
              <div className="mb-2 flex items-center gap-2">
                <h2 className="text-sm font-bold">{cat}</h2>
                <Badge tone="muted">{items.length}</Badge>
              </div>
              <div className="space-y-2">
                {items.map((r) => {
                  const open = previewId === r.id;
                  const rows = open ? r.rows() : [];
                  return (
                    <Card key={r.id} className="overflow-hidden">
                      <div className="flex flex-wrap items-center justify-between gap-2 p-3.5">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-primary" />
                          <span className="truncate text-xs font-semibold">{r.name}</span>
                          <span className="hidden text-[11px] text-muted-foreground sm:inline">
                            {r.columns.length} columns · {r.rows().length} rows
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => setPreviewId(open ? null : r.id)}
                          >
                            <Eye className="h-3.5 w-3.5" /> Preview{" "}
                            {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            disabled={busy === r.id}
                            onClick={() => exportExcel(r)}
                          >
                            <FileSpreadsheet className="h-3.5 w-3.5" />
                            {busy === r.id ? "Generating…" : "Excel"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => downloadCsv(r.id, r.columns, r.rows())}
                          >
                            <Download className="h-3.5 w-3.5" /> CSV
                          </Button>
                          <Button
                            size="sm"
                            className="h-7 px-2 text-[11px]"
                            onClick={() => setEmailReport(r)}
                          >
                            <Mail className="h-3.5 w-3.5" /> Email
                          </Button>
                        </div>
                      </div>
                      {open && (
                        <div className="border-t bg-muted/30 p-3">
                          <Table>
                            <THead>
                              <TR>
                                {r.columns.map((c) => (
                                  <TH key={c.key}>{c.header}</TH>
                                ))}
                              </TR>
                            </THead>
                            <TBody>
                              {rows.slice(0, 8).map((row, i) => (
                                <TR key={i}>
                                  {r.columns.map((c) => (
                                    <TD key={c.key} className="text-xs">
                                      {String(row[c.key] ?? "")}
                                    </TD>
                                  ))}
                                </TR>
                              ))}
                            </TBody>
                          </Table>
                          {rows.length > 8 && (
                            <p className="mt-2 text-center text-[11px] text-muted-foreground">
                              Showing 8 of {rows.length} rows — export for the full report.
                            </p>
                          )}
                        </div>
                      )}
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}

        {REPORTS.filter(match).length === 0 && (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No reports match “{q}”.
          </p>
        )}

        {/* Email history */}
        <Card className="p-4">
          <div className="mb-2 flex items-center gap-2">
            <Send className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold">Email history</h2>
            <Badge tone="muted">{sent.length}</Badge>
          </div>
          {sent.length === 0 ? (
            <p className="py-4 text-xs text-muted-foreground">
              No reports emailed yet — use the Email button on any report.
            </p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Sent</TH><TH>Report</TH><TH>To</TH><TH>Subject</TH><TH>Via</TH>
                </TR>
              </THead>
              <TBody>
                {sent.slice(0, 10).map((e) => (
                  <TR key={e.id}>
                    <TD className="text-muted-foreground">{e.sentAt}</TD>
                    <TD className="font-medium">{e.report}</TD>
                    <TD>{e.to}</TD>
                    <TD className="max-w-[280px] truncate text-muted-foreground">{e.subject}</TD>
                    <TD>
                      <Badge tone={e.via === "app" ? "success" : "info"}>
                        {e.via === "app" ? "Mehala ERP" : "Mail client"}
                      </Badge>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </Card>
      </div>

      {emailReport && (
        <EmailDialog report={emailReport} onClose={() => setEmailReport(null)} />
      )}
    </>
  );
}
