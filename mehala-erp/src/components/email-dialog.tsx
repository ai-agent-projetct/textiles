"use client";

import { useState } from "react";
import { CheckCircle2, Mail, Paperclip, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { downloadExcel } from "@/lib/excel";
import type { ReportDef } from "@/lib/reports-registry";
import { useOutbox } from "@/stores/outbox";
import { useAuth } from "@/stores/auth";

/**
 * Email-a-report dialog. "Send from Mehala ERP" simulates the production
 * path (backend renders the Excel and sends via SES/SMTP with the file
 * attached — see docs/architecture.md → Notifications). "Open in mail
 * client" downloads the Excel and opens a prefilled mailto: draft, since
 * browsers cannot attach files to mailto links.
 */
export function EmailDialog({
  report,
  onClose,
}: {
  report: ReportDef;
  onClose: () => void;
}) {
  const user = useAuth((s) => s.user);
  const addToOutbox = useOutbox((s) => s.add);
  const [to, setTo] = useState("auditor@mehala.in");
  const [subject, setSubject] = useState(
    `${report.name} — Mehala ERP (${new Date().toLocaleDateString("en-IN")})`
  );
  const [body, setBody] = useState(
    `Dear Sir/Madam,\n\nPlease find attached the "${report.name}" report generated from Mehala ERP.\n\nRegards,\n${user?.name ?? "Mehala ERP"}\n${user?.role ?? ""} · Mehala Carona Textiles Pvt Ltd`
  );
  const [sent, setSent] = useState(false);

  const sendFromApp = () => {
    addToOutbox({ to, subject, report: report.name, via: "app" });
    setSent(true);
  };

  const openMailClient = async () => {
    await downloadExcel({
      filename: report.id,
      sheetName: report.category,
      columns: report.columns,
      rows: report.rows(),
      title: report.name,
    });
    addToOutbox({ to, subject, report: report.name, via: "mail-client" });
    window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body + "\n\n(Attach the downloaded file: " + report.id + ".xlsx)")}`;
    setSent(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-lg border bg-card p-5 shadow-card-hover"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-bold">
            <Mail className="h-4 w-4 text-primary" /> Email report
          </h3>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>

        {sent ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <CheckCircle2 className="h-10 w-10 text-success" />
            <p className="text-sm font-semibold">Queued for delivery</p>
            <p className="max-w-sm text-xs text-muted-foreground">
              “{report.name}” to {to} — logged in the email history below the
              report list. In production this is delivered by the notification
              service (SES/SMTP) with the Excel attached.
            </p>
            <Button size="sm" onClick={onClose}>Done</Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2 rounded-md bg-muted p-2.5 text-xs">
              <Paperclip className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
              <span className="font-medium">{report.id}.xlsx</span>
              <span className="text-muted-foreground">
                · {report.rows().length} rows · generated on send
              </span>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">To</label>
              <Input value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@company.com" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">Subject</label>
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted-foreground">Message</label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={5}
                className="w-full rounded-md border border-input bg-card px-3 py-2 text-xs shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="flex flex-col gap-2 pt-1 sm:flex-row">
              <Button className="flex-1" onClick={sendFromApp}>
                <Send className="h-4 w-4" /> Send from Mehala ERP
              </Button>
              <Button variant="outline" className="flex-1" onClick={openMailClient}>
                <Mail className="h-4 w-4" /> Open in mail client
              </Button>
            </div>
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              “Open in mail client” downloads the Excel and opens a prefilled
              draft in your default email app — attach the downloaded file
              before sending.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
