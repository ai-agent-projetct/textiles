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
import { formatINR } from "@/lib/utils";
import { ArrowRight, GitBranch, FileInput, FileOutput, Network, Workflow } from "lucide-react";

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
}: {
  docs: FlowDoc[];
  onCopy: (d: FlowDoc) => void;
  onMap: (d: FlowDoc) => void;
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
              <TD className="font-medium">{d.partner}</TD>
              <TD className="max-w-[280px] truncate text-muted-foreground">{d.detail}</TD>
              <TD className="text-right font-semibold">{formatINR(d.amount, true)}</TD>
              <TD className="text-muted-foreground">{d.date}</TD>
              <TD>
                <Badge tone={d.status === "Open" ? "warning" : "success"}>{d.status}</Badge>
              </TD>
              <TD>
                <div className="flex gap-1.5">
                  {d.status === "Open" && next && (
                    <Button size="sm" className="h-7 px-2 text-[11px]" onClick={() => onCopy(d)}>
                      Copy to {next} <ArrowRight className="h-3 w-3" />
                    </Button>
                  )}
                  <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]" onClick={() => onMap(d)}>
                    <Network className="h-3.5 w-3.5" /> Map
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
  const docs = useDocflow((s) => s.docs);
  const copyTo = useDocflow((s) => s.copyTo);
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
              <DocTable docs={salesDocs} onCopy={handleCopy} onMap={setMapDoc} />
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
              <DocTable docs={purchaseDocs} onCopy={handleCopy} onMap={setMapDoc} />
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
    </>
  );
}
