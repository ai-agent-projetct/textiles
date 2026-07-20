"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import {
  PURCHASE_CHAIN, SALES_CHAIN, nextDocType, relationshipChain, useDocflow,
  type DocType, type FlowDoc,
} from "@/stores/docflow";
import { downloadDocPdf, downloadPartnerStatementPdf } from "@/lib/pdf";
import { formatINR } from "@/lib/utils";
import { ArrowRight, GitBranch, FileInput, FileOutput, Network, Workflow, FileDown, User, Download } from "lucide-react";

const TYPE_TONE: Record<DocType, "info" | "warning" | "success" | "default" | "muted" | "danger"> = {
  "Sales Quotation": "info",
  "Sales Order": "default",
  "Delivery Note": "warning",
  "AR Invoice": "danger",
  "Incoming Payment": "success",
  "Purchase Request": "info",
  "Purchase Quotation": "muted",
  "Purchase Order": "default",
  "Goods Receipt PO": "warning",
  "AP Invoice": "danger",
  "Outgoing Payment": "success",
};

function DocTable({
  docs,
  onCopy,
  onMap,
  onStatus,
  onPartner,
}: {
  docs: FlowDoc[];
  onCopy: (d: FlowDoc) => void;
  onMap: (d: FlowDoc) => void;
  onStatus: (id: string, status: FlowDoc["status"]) => void;
  onPartner: (partner: string) => void;
}) {
  return (
    <Table>
      <THead>
        <TR>
          <TH>Document</TH><TH>Type</TH><TH>Business Partner</TH><TH>Detail</TH>
          <TH className="text-right">Amount</TH><TH>Date</TH><TH>Status</TH><TH>Actions</TH>
        </TR>
      </THead>
      <TBody>
        {docs.map((d) => {
          const next = nextDocType(d.type);
          return (
            <TR key={d.id}>
              <TD className="font-semibold text-primary">{d.id}</TD>
              <TD><Badge tone={TYPE_TONE[d.type]}>{d.type}</Badge></TD>
              <TD>
                <button
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                  onClick={() => onPartner(d.partner)}
                  title="View partner details & history"
                >
                  {d.partner}
                </button>
              </TD>
              <TD className="max-w-[280px] truncate text-muted-foreground">{d.detail}</TD>
              <TD className="text-right font-semibold">{formatINR(d.amount, true)}</TD>
              <TD className="text-muted-foreground">{d.date}</TD>
              <TD>
                {/* Editable status */}
                <select
                  value={d.status}
                  onChange={(e) => onStatus(d.id, e.target.value as FlowDoc["status"])}
                  className={`h-7 rounded-md border px-2 text-[11px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    d.status === "Open" ? "border-warning/40 bg-warning/10 text-warning" : "border-success/40 bg-success/10 text-success"
                  }`}
                >
                  <option value="Open">Open</option>
                  <option value="Closed">Closed</option>
                </select>
              </TD>
              <TD>
                <div className="flex gap-1.5">
                  {d.status === "Open" && next && (
                    <Button size="sm" className="h-7 px-2 text-[11px]" onClick={() => onCopy(d)}>
                      Copy to {next} <ArrowRight className="h-3 w-3" />
                    </Button>
                  )}
                  <Button variant="outline" size="sm" className="h-7 w-7 p-0" title="Relationship map" onClick={() => onMap(d)}>
                    <Network className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="outline" size="sm" className="h-7 w-7 p-0" title="Download PDF" onClick={() => downloadDocPdf(d)}>
                    <FileDown className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </TD>
            </TR>
          );
        })}
      </TBody>
    </Table>
  );
}

export default function DocflowPage() {
  const [mapDoc, setMapDoc] = useState<FlowDoc | null>(null);
  const [partner, setPartner] = useState<string | null>(null);
  const docs = useDocflow((s) => s.docs);
  const copyTo = useDocflow((s) => s.copyTo);
  const setStatus = useDocflow((s) => s.setStatus);
  const push = useToast((s) => s.push);

  const salesDocs = docs.filter((d) => SALES_CHAIN.includes(d.type));
  const purchaseDocs = docs.filter((d) => PURCHASE_CHAIN.includes(d.type));
  const openDocs = docs.filter((d) => d.status === "Open");

  const handleCopy = (d: FlowDoc) => {
    const created = copyTo(d.id);
    if (created) {
      push(
        `${created.id} created from ${d.id}`,
        `${d.type} → ${created.type} · ${created.partner} · ${formatINR(created.amount, true)}. ${
          created.type.includes("Payment")
            ? "Payment posted to the cash book; invoice closed."
            : "Base document closed; references linked both ways."
        }`
      );
    }
  };

  const handleStatus = (id: string, status: FlowDoc["status"]) => {
    setStatus(id, status);
    const d = docs.find((x) => x.id === id);
    push(`${id} marked ${status}`, `${d?.type} for ${d?.partner} is now ${status}.`, status === "Closed" ? "success" : "warning");
  };

  const partnerDocs = partner ? docs.filter((d) => d.partner === partner) : [];
  const chain = mapDoc ? relationshipChain(docs, mapDoc.id) : [];

  return (
    <>
      <PageHeader
        title="Document Flow"
        description="SAP-style linked document chains — every document knows its base and target; Copy To creates the next step"
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Open Documents" value={`${openDocs.length}`} icon={Workflow} sub="awaiting the next step" tone="warning" />
        <KpiCard label="Sales Stream" value={`${salesDocs.length}`} icon={FileOutput} sub="Quotation → Payment" />
        <KpiCard label="Purchase Stream" value={`${purchaseDocs.length}`} icon={FileInput} sub="Request → Payment" tone="info" />
        <KpiCard label="Linked Chains" value={`${docs.filter((d) => !d.baseId).length}`} icon={GitBranch} sub="full traceability both ways" tone="success" />
      </div>

      <Card className="border-primary/30 bg-accent/40">
        <CardContent className="flex flex-wrap items-center gap-2 py-3.5">
          <span className="text-xs font-bold text-accent-foreground">Sales flow:</span>
          {SALES_CHAIN.map((t, i) => (
            <span key={t} className="flex items-center gap-2 text-xs text-accent-foreground">
              <span className="rounded-md border bg-card px-2 py-1 font-medium">{t}</span>
              {i < SALES_CHAIN.length - 1 && <ArrowRight className="h-3 w-3" />}
            </span>
          ))}
        </CardContent>
      </Card>

      <Tabs defaultValue="sales">
        <TabsList>
          <TabsTrigger value="sales">Sales Stream</TabsTrigger>
          <TabsTrigger value="purchase">Purchase Stream</TabsTrigger>
        </TabsList>
        <TabsContent value="sales">
          <Card>
            <CardHeader>
              <CardTitle>Sales documents</CardTitle>
              <CardDescription>
                Quotation → Order → Delivery → AR Invoice → Incoming Payment. “Copy to” carries partner, lines and amount forward.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DocTable docs={salesDocs} onCopy={handleCopy} onMap={setMapDoc} onStatus={handleStatus} onPartner={setPartner} />
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="purchase">
          <Card>
            <CardHeader>
              <CardTitle>Purchase documents</CardTitle>
              <CardDescription>
                Request → Quotation → PO → Goods Receipt → AP Invoice → Outgoing Payment, with 3-way match before payment.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <DocTable docs={purchaseDocs} onCopy={handleCopy} onMap={setMapDoc} onStatus={handleStatus} onPartner={setPartner} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Relationship map */}
      {mapDoc && (
        <Modal
          title={`Relationship map — ${mapDoc.id}`}
          description="Full base → target chain for this document (SAP B1 relationship map)"
          onClose={() => setMapDoc(null)}
          wide
        >
          <div className="flex flex-wrap items-center gap-1">
            {chain.map((d, i) => (
              <div key={d.id} className="flex items-center gap-1">
                <div
                  className={`rounded-lg border p-3 ${
                    d.id === mapDoc.id ? "border-primary bg-primary/10" : "bg-muted/40"
                  }`}
                >
                  <p className="text-xs font-bold">{d.id}</p>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{d.type}</p>
                  <p className="mt-1 text-[11px]">{formatINR(d.amount, true)}</p>
                  <Badge tone={d.status === "Open" ? "warning" : "success"} className="mt-1">
                    {d.status}
                  </Badge>
                </div>
                {i < chain.length - 1 && <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />}
              </div>
            ))}
          </div>
          {(() => {
            const last = chain[chain.length - 1];
            const pending = last && last.status === "Open" ? nextDocType(last.type) : null;
            return (
              <p className="mt-4 rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
                {pending
                  ? `Next step: copy ${last.id} to ${pending}.`
                  : "Chain complete — every stage closed with two-way references."}{" "}
                {chain[0]?.partner} · started {chain[0]?.date}.
              </p>
            );
          })()}
        </Modal>
      )}

      {/* Partner details & history */}
      {partner && (
        <Modal
          title={partner}
          description="Full document history for this business partner — download any document or the whole statement as PDF"
          onClose={() => setPartner(null)}
          wide
        >
          {(() => {
            const total = partnerDocs.reduce((s, d) => s + d.amount, 0);
            const open = partnerDocs.filter((d) => d.status === "Open").length;
            return (
              <>
                <div className="mb-4 grid grid-cols-3 gap-3">
                  <div className="rounded-md bg-muted/50 p-3 text-center">
                    <p className="text-lg font-bold">{partnerDocs.length}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Documents</p>
                  </div>
                  <div className="rounded-md bg-muted/50 p-3 text-center">
                    <p className="text-lg font-bold">{formatINR(total, true)}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Total value</p>
                  </div>
                  <div className="rounded-md bg-muted/50 p-3 text-center">
                    <p className="text-lg font-bold">{open}</p>
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Open</p>
                  </div>
                </div>

                <div className="mb-3 flex items-center justify-between">
                  <p className="flex items-center gap-2 text-xs font-bold"><User className="h-4 w-4 text-primary" /> Document history</p>
                  <Button size="sm" onClick={() => downloadPartnerStatementPdf(partner, partnerDocs)}>
                    <Download className="h-3.5 w-3.5" /> Download statement (PDF)
                  </Button>
                </div>

                <div className="space-y-2">
                  {partnerDocs.map((d) => (
                    <div key={d.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-primary">{d.id}</span>
                          <Badge tone={TYPE_TONE[d.type]}>{d.type}</Badge>
                          <Badge tone={d.status === "Open" ? "warning" : "success"}>{d.status}</Badge>
                        </div>
                        <p className="mt-1 truncate text-[11px] text-muted-foreground">{d.detail}</p>
                        <p className="text-[11px] text-muted-foreground">{d.date} · {formatINR(d.amount, true)}{d.baseId ? ` · from ${d.baseId}` : ""}</p>
                      </div>
                      <Button variant="outline" size="sm" className="h-7 shrink-0 px-2 text-[11px]" onClick={() => downloadDocPdf(d)}>
                        <FileDown className="h-3.5 w-3.5" /> {d.type.includes("Payment") ? "Receipt" : "PDF"}
                      </Button>
                    </div>
                  ))}
                  {partnerDocs.length === 0 && <p className="py-6 text-center text-xs text-muted-foreground">No documents for this partner.</p>}
                </div>
              </>
            );
          })()}
        </Modal>
      )}
    </>
  );
}
