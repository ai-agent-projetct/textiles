"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { complaints } from "@/lib/data";
import { nextId, useErp } from "@/stores/erp";
import { formatDate } from "@/lib/utils";
import { FlaskConical, ShieldCheck, AlertOctagon, FileCheck2, Plus, FileSpreadsheet } from "lucide-react";

const CERTIFICATES = [
  { cert: "QC-CERT-0912", lot: "L-2286", customer: "Meenakshi Mills", params: "Uster U% 9.4 · CV% 11.9 · RKM 24.6 · Moisture 6.8%", date: "2026-07-11" },
  { cert: "QC-CERT-0911", lot: "L-2288", customer: "Ravenna SpA", params: "Uster U% 12.4 · CV% 15.6 · RKM 17.2 · Moisture 7.1%", date: "2026-07-09" },
  { cert: "QC-CERT-0910", lot: "L-2284", customer: "Sri Ganga Fabrics", params: "Uster U% 10.2 · CV% 12.9 · RKM 21.8", date: "2026-07-05" },
];

const PARAM_STANDARDS: Record<string, string> = {
  "Uster CV%": "≤ 13.5",
  "Uster U%": "≤ 11.0",
  "Strength (RKM)": "≥ 19.0",
  "Moisture %": "≤ 8.5",
  "Neps / g": "≤ 120",
  "Shade match ΔE": "≤ 1.0",
};

export default function QualityPage() {
  const [certsOpen, setCertsOpen] = useState(false);
  const [newInspOpen, setNewInspOpen] = useState(false);
  const qualityChecks = useErp((s) => s.qualityChecks);
  const addQualityCheck = useErp((s) => s.addQualityCheck);
  const push = useToast((s) => s.push);

  const passed = qualityChecks.filter((q) => q.status === "Passed").length;
  const failed = qualityChecks.filter((q) => q.status === "Failed").length;
  const pending = qualityChecks.filter((q) => q.status === "Pending").length;

  const downloadCert = (c: (typeof CERTIFICATES)[number]) =>
    downloadExcel({
      filename: c.cert,
      sheetName: "Certificate",
      title: `Quality Certificate ${c.cert} — Mehala Carona Textiles Pvt Ltd`,
      columns: [
        { header: "Field", key: "f", width: 24 },
        { header: "Value", key: "v", width: 50 },
      ],
      rows: [
        { f: "Certificate No", v: c.cert },
        { f: "Yarn Lot", v: c.lot },
        { f: "Customer", v: c.customer },
        { f: "Test Parameters", v: c.params },
        { f: "Issued On", v: formatDate(c.date) },
        { f: "Tested By", v: "A. Devi — Lab Analyst (NABL Lab MC-1104)" },
        { f: "Approved By", v: "S. Priya — QA Head" },
      ],
    });

  return (
    <>
      <PageHeader
        title="Quality Control"
        description="Incoming · In-process · Final inspection · Lab (Uster, strength, moisture)"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setCertsOpen(true)}>
              <FileCheck2 className="h-4 w-4" /> Certificates
            </Button>
            <Button size="sm" onClick={() => setNewInspOpen(true)}>
              <Plus className="h-4 w-4" /> New inspection
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="First Pass Yield" value="96.8%" icon={ShieldCheck} trend={{ value: "0.4%", up: true }} sub="this month" tone="success" />
        <KpiCard label="Checks Logged" value={`${qualityChecks.length}`} icon={FlaskConical} sub={`${passed} passed · ${failed} failed · ${pending} pending`} />
        <KpiCard label="Open Complaints" value={`${complaints.filter((c) => c.status !== "Closed").length}`} icon={AlertOctagon} sub="1 CAPA in progress" tone="warning" />
        <KpiCard label="Avg Uster CV%" value="13.1" icon={FlaskConical} sub="30s Combed · target ≤ 13.5" tone="info" />
      </div>

      <Tabs defaultValue="checks">
        <TabsList>
          <TabsTrigger value="checks">Inspections & Lab</TabsTrigger>
          <TabsTrigger value="complaints">Complaints & CAPA</TabsTrigger>
        </TabsList>

        <TabsContent value="checks">
          <Card>
            <CardHeader>
              <CardTitle>Inspection log</CardTitle>
              <CardDescription>Result vs standard is evaluated automatically — new inspections appear at the top.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>ID</TH><TH>Type</TH><TH>Item</TH><TH>Parameter</TH>
                    <TH className="text-right">Result</TH><TH className="text-right">Standard</TH>
                    <TH>Inspector</TH><TH>Status</TH>
                  </TR>
                </THead>
                <TBody>
                  {qualityChecks.map((q) => (
                    <TR key={q.id}>
                      <TD className="font-semibold text-primary">{q.id}</TD>
                      <TD><Badge tone="info">{q.type}</Badge></TD>
                      <TD>{q.item}</TD>
                      <TD className="text-muted-foreground">{q.parameter}</TD>
                      <TD className="text-right font-semibold">{q.result}</TD>
                      <TD className="text-right text-muted-foreground">{q.standard}</TD>
                      <TD>{q.inspector}</TD>
                      <TD><Badge tone={statusTone(q.status)}>{q.status}</Badge></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="complaints">
          <Card>
            <CardHeader>
              <CardTitle>Customer complaints & CAPA</CardTitle>
              <CardDescription>Complaint → root cause → corrective/preventive action → verification.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR><TH>ID</TH><TH>Customer</TH><TH>Issue</TH><TH>Lot</TH><TH>Date</TH><TH>Status</TH></TR>
                </THead>
                <TBody>
                  {complaints.map((c) => (
                    <TR key={c.id}>
                      <TD className="font-semibold text-primary">{c.id}</TD>
                      <TD>{c.customer}</TD>
                      <TD>{c.issue}</TD>
                      <TD className="text-muted-foreground">{c.lot}</TD>
                      <TD>{formatDate(c.date)}</TD>
                      <TD><Badge tone={statusTone(c.status)}>{c.status}</Badge></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
              <div className="mt-4 rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
                <span className="font-semibold">CAPA CMP-118:</span> Imperfections traced to card wire wear on DK-903 #4/#5. Action — wire replacement (PO-2214) + tightened in-process neps limit to 110/g until verification lot passes.
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Certificates */}
      {certsOpen && (
        <Modal
          title="Quality certificates"
          description="Issued lot certificates — download as Excel or attach to dispatch documents"
          onClose={() => setCertsOpen(false)}
          wide
        >
          <div className="space-y-2">
            {CERTIFICATES.map((c) => (
              <div key={c.cert} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold">{c.cert} · Lot {c.lot}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {c.customer} · {c.params} · {formatDate(c.date)}
                  </p>
                </div>
                <Button variant="outline" size="sm" className="h-7 shrink-0 px-2 text-[11px]" onClick={() => downloadCert(c)}>
                  <FileSpreadsheet className="h-3.5 w-3.5" /> Download
                </Button>
              </div>
            ))}
            <p className="rounded-md bg-accent p-3 text-[11px] leading-relaxed text-accent-foreground">
              Certificates auto-attach to the dispatch email when a lot with a valid certificate is dispatched.
            </p>
          </div>
        </Modal>
      )}

      {/* New inspection */}
      {newInspOpen && (
        <FormModal
          title="New inspection"
          description="Pass/fail is computed automatically against the parameter standard."
          submitLabel="Log inspection"
          onClose={() => setNewInspOpen(false)}
          fields={[
            { name: "type", label: "Inspection type", type: "select", options: ["Lab", "Incoming", "In Process", "Final"], required: true },
            { name: "item", label: "Item / Lot", required: true, placeholder: "e.g. Lot L-2291 (30s Combed)" },
            { name: "parameter", label: "Parameter", type: "select", options: Object.keys(PARAM_STANDARDS), required: true },
            { name: "result", label: "Measured result", type: "number", required: true, placeholder: "e.g. 12.8" },
          ]}
          onSubmit={(v) => {
            const std = PARAM_STANDARDS[v.parameter];
            const limit = parseFloat(std.replace(/[^\d.]/g, ""));
            const val = Number(v.result);
            const pass = std.startsWith("≤") ? val <= limit : val >= limit;
            const id = nextId("QC-", useErp.getState().qualityChecks);
            addQualityCheck({
              id,
              type: v.type as "Incoming" | "In Process" | "Final" | "Lab",
              item: v.item,
              parameter: v.parameter,
              result: String(val),
              standard: std,
              inspector: "A. Devi",
              status: pass ? "Passed" : "Failed",
            });
            push(
              `${id} — ${pass ? "PASSED" : "FAILED"}`,
              `${v.parameter} = ${val} vs standard ${std} on ${v.item}.${pass ? "" : " Lot moved to QC Hold; supervisor notified."}`,
              pass ? "success" : "danger"
            );
          }}
        />
      )}
    </>
  );
}
