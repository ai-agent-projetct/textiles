"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { customers } from "@/lib/data";
import { useDocflow } from "@/stores/docflow";
import { formatINR } from "@/lib/utils";
import { Headset, Timer, FileSignature, Cpu, Plus, ReceiptText } from "lucide-react";

const EQUIPMENT_CARDS = [
  { id: "EQ-041", customer: "Sri Ganga Fabrics", item: "Uster Tester 6 (on loan for joint QC)", serial: "UT6-88412", contract: "SLA-CON-012", warranty: "31 Mar 2027" },
  { id: "EQ-038", customer: "Balaji Knits", item: "Returnable beam set — 24 beams", serial: "BM-SET-114", contract: "SLA-CON-009", warranty: "—" },
  { id: "EQ-035", customer: "Meenakshi Mills", item: "Humidity logger kit (yarn storage)", serial: "HL-2291", contract: "SLA-CON-007", warranty: "30 Sep 2026" },
  { id: "EQ-029", customer: "Ravenna SpA", item: "Export pallet pool — 120 pallets", serial: "PL-EXP-77", contract: "SLA-CON-011", warranty: "—" },
];

const CONTRACTS = [
  { id: "SLA-CON-012", customer: "Sri Ganga Fabrics", type: "Joint QC + response SLA 4h", value: 480000, till: "31 Mar 2027", status: "Active" },
  { id: "SLA-CON-011", customer: "Ravenna SpA", type: "Export packing & pallet mgmt", value: 1240000, till: "31 Dec 2026", status: "Active" },
  { id: "SLA-CON-009", customer: "Balaji Knits", type: "Beam logistics — 48h turnaround", value: 360000, till: "30 Sep 2026", status: "Expiring in 75 days" },
  { id: "SLA-CON-007", customer: "Meenakshi Mills", type: "Doubling job-work — monthly 10T", value: 3980000, till: "31 Mar 2027", status: "Active" },
];

interface ServiceCall {
  id: string;
  customer: string;
  issue: string;
  equipment: string;
  priority: "High" | "Normal";
  slaHrsLeft: number;
  status: "Open" | "In Progress" | "Resolved";
  billable: boolean;
  amount: number;
}

const SEED_CALLS: ServiceCall[] = [
  { id: "SC-0221", customer: "Balaji Knits", issue: "Beam return pickup overdue — 6 beams at knitting unit", equipment: "EQ-038", priority: "High", slaHrsLeft: 3, status: "Open", billable: false, amount: 0 },
  { id: "SC-0220", customer: "Sri Ganga Fabrics", issue: "Joint QC session for Lot L-2291 before bulk knitting", equipment: "EQ-041", priority: "Normal", slaHrsLeft: 22, status: "In Progress", billable: false, amount: 0 },
  { id: "SC-0219", customer: "Meenakshi Mills", issue: "Doubling job-work — 2.4T lot rewinding (billable)", equipment: "EQ-035", priority: "Normal", slaHrsLeft: 40, status: "In Progress", billable: true, amount: 168000 },
  { id: "SC-0218", customer: "Ravenna SpA", issue: "Replace 14 damaged export pallets before Aug shipment", equipment: "EQ-029", priority: "Normal", slaHrsLeft: 60, status: "Resolved", billable: true, amount: 92400 },
];

export default function ServicePage() {
  const [calls, setCalls] = useState<ServiceCall[]>(SEED_CALLS);
  const [newCallOpen, setNewCallOpen] = useState(false);
  const push = useToast((s) => s.push);
  const docflow = useDocflow();

  const open = calls.filter((c) => c.status !== "Resolved");

  const resolve = (id: string) => {
    setCalls((prev) => prev.map((c) => (c.id === id ? { ...c, status: "Resolved" as const } : c)));
    const call = calls.find((c) => c.id === id);
    push(`${id} resolved`, `${call?.customer} — resolution logged, customer notified via WhatsApp.${call?.billable ? " Ready for service billing." : ""}`);
  };

  const bill = (call: ServiceCall) => {
    const max = docflow.docs
      .filter((d) => d.id.startsWith("ARI-"))
      .reduce((m, d) => Math.max(m, parseInt(d.id.slice(4), 10) || 0), 8800);
    const id = `ARI-${max + 1}`;
    useDocflow.setState((s) => ({
      docs: [
        {
          id,
          type: "AR Invoice" as const,
          partner: call.customer,
          detail: `Service billing — ${call.id}: ${call.issue.slice(0, 50)}`,
          amount: call.amount,
          date: "17 Jul 2026",
          status: "Open" as const,
          targetIds: [],
        },
        ...s.docs,
      ],
    }));
    setCalls((prev) => prev.map((c) => (c.id === call.id ? { ...c, billable: false } : c)));
    push(`Service invoice ${id} raised`, `${call.customer} · ${formatINR(call.amount, true)} — visible in Document Flow (sales stream) with IRN queued.`);
  };

  return (
    <>
      <PageHeader
        title="Service Management"
        description="Equipment cards, service calls with SLA, contracts and service billing — SAP B1-style service stream"
        actions={
          <Button size="sm" onClick={() => setNewCallOpen(true)}>
            <Plus className="h-4 w-4" /> New service call
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Open Service Calls" value={`${open.length}`} icon={Headset} sub={open.some((c) => c.slaHrsLeft <= 4) ? "1 approaching SLA breach" : "all within SLA"} tone={open.some((c) => c.slaHrsLeft <= 4) ? "danger" : "success"} />
        <KpiCard label="SLA Compliance (90d)" value="97.2%" icon={Timer} sub="target ≥ 95%" tone="success" />
        <KpiCard label="Active Contracts" value={`${CONTRACTS.filter((c) => c.status === "Active").length}`} icon={FileSignature} sub={`${formatINR(CONTRACTS.reduce((s, c) => s + c.value, 0), true)} annual value`} />
        <KpiCard label="Equipment Cards" value={`${EQUIPMENT_CARDS.length}`} icon={Cpu} sub="assets at customer sites" tone="info" />
      </div>

      <Tabs defaultValue="calls">
        <TabsList>
          <TabsTrigger value="calls">Service Calls</TabsTrigger>
          <TabsTrigger value="equipment">Equipment Cards</TabsTrigger>
          <TabsTrigger value="contracts">Contracts</TabsTrigger>
        </TabsList>

        <TabsContent value="calls">
          <Card>
            <CardHeader>
              <CardTitle>Service calls</CardTitle>
              <CardDescription>SLA countdown per contract; billable calls convert to AR invoices in Document Flow.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Call</TH><TH>Customer</TH><TH>Issue</TH><TH>Equipment</TH>
                    <TH>Priority</TH><TH>SLA</TH><TH>Status</TH><TH>Actions</TH>
                  </TR>
                </THead>
                <TBody>
                  {calls.map((c) => (
                    <TR key={c.id}>
                      <TD className="font-semibold text-primary">{c.id}</TD>
                      <TD className="font-medium">{c.customer}</TD>
                      <TD className="max-w-[300px] truncate text-muted-foreground">{c.issue}</TD>
                      <TD className="font-mono text-xs">{c.equipment}</TD>
                      <TD><Badge tone={c.priority === "High" ? "danger" : "muted"}>{c.priority}</Badge></TD>
                      <TD>
                        {c.status === "Resolved" ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : (
                          <Badge tone={c.slaHrsLeft <= 4 ? "danger" : c.slaHrsLeft <= 24 ? "warning" : "success"}>
                            {c.slaHrsLeft}h left
                          </Badge>
                        )}
                      </TD>
                      <TD><Badge tone={statusTone(c.status)}>{c.status}</Badge></TD>
                      <TD>
                        <div className="flex gap-1.5">
                          {c.status !== "Resolved" && (
                            <Button size="sm" className="h-7 px-2 text-[11px]" onClick={() => resolve(c.id)}>
                              Resolve
                            </Button>
                          )}
                          {c.status === "Resolved" && c.billable && (
                            <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => bill(c)}>
                              <ReceiptText className="h-3.5 w-3.5" /> Bill {formatINR(c.amount, true)}
                            </Button>
                          )}
                        </div>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="equipment">
          <Card>
            <CardHeader>
              <CardTitle>Customer equipment cards</CardTitle>
              <CardDescription>Company assets deployed at customer sites, linked to contracts and service history.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR><TH>Card</TH><TH>Customer</TH><TH>Equipment</TH><TH>Serial</TH><TH>Contract</TH><TH>Warranty</TH></TR>
                </THead>
                <TBody>
                  {EQUIPMENT_CARDS.map((e) => (
                    <TR key={e.id}>
                      <TD className="font-semibold text-primary">{e.id}</TD>
                      <TD className="font-medium">{e.customer}</TD>
                      <TD>{e.item}</TD>
                      <TD className="font-mono text-xs text-muted-foreground">{e.serial}</TD>
                      <TD>{e.contract}</TD>
                      <TD className="text-muted-foreground">{e.warranty}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contracts">
          <Card>
            <CardHeader>
              <CardTitle>Service contracts</CardTitle>
              <CardDescription>SLAs, job-work agreements and logistics contracts with renewal alerts.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR><TH>Contract</TH><TH>Customer</TH><TH>Coverage</TH><TH className="text-right">Annual Value</TH><TH>Valid Till</TH><TH>Status</TH></TR>
                </THead>
                <TBody>
                  {CONTRACTS.map((c) => (
                    <TR key={c.id}>
                      <TD className="font-semibold text-primary">{c.id}</TD>
                      <TD className="font-medium">{c.customer}</TD>
                      <TD>{c.type}</TD>
                      <TD className="text-right font-semibold">{formatINR(c.value, true)}</TD>
                      <TD>{c.till}</TD>
                      <TD><Badge tone={c.status === "Active" ? "success" : "warning"}>{c.status}</Badge></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {newCallOpen && (
        <FormModal
          title="New service call"
          description="SLA clock starts from the customer's contract terms."
          submitLabel="Log call"
          onClose={() => setNewCallOpen(false)}
          fields={[
            { name: "customer", label: "Customer", type: "select", options: customers.map((c) => c.name), required: true },
            { name: "issue", label: "Issue", type: "textarea", required: true },
            { name: "priority", label: "Priority", type: "select", options: ["Normal", "High"] },
            { name: "billable", label: "Billing", type: "select", options: ["Under contract (free)", "Billable job-work"] },
          ]}
          onSubmit={(v) => {
            const max = calls.reduce((m, c) => Math.max(m, parseInt(c.id.slice(3), 10)), 0);
            const id = `SC-${String(max + 1).padStart(4, "0")}`;
            const billable = v.billable.startsWith("Billable");
            setCalls((prev) => [
              { id, customer: v.customer, issue: v.issue, equipment: "—", priority: v.priority as "High" | "Normal", slaHrsLeft: v.priority === "High" ? 4 : 48, status: "Open", billable, amount: billable ? 120000 : 0 },
              ...prev,
            ]);
            push(`${id} logged`, `${v.customer} · SLA ${v.priority === "High" ? "4h" : "48h"} started. Technician assignment task created.`);
          }}
        />
      )}
    </>
  );
}
