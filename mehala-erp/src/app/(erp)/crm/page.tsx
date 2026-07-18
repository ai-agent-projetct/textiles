"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { customers } from "@/lib/data";
import { nextId, useErp } from "@/stores/erp";
import { formatINR } from "@/lib/utils";
import { Users, Target, IndianRupee, MessageSquare, Plus, Star, ChevronLeft, ChevronRight } from "lucide-react";

const STAGES = ["New", "Qualified", "Quotation", "Negotiation", "Won"] as const;

export default function CrmPage() {
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [newLeadOpen, setNewLeadOpen] = useState(false);
  const leads = useErp((s) => s.leads);
  const addLead = useErp((s) => s.addLead);
  const moveLead = useErp((s) => s.moveLead);
  const push = useToast((s) => s.push);

  const pipeline = leads.filter((l) => l.stage !== "Won" && l.stage !== "Lost");
  const pipelineValue = pipeline.reduce((s, l) => s + l.value, 0);
  const wonValue = leads.filter((l) => l.stage === "Won").reduce((s, l) => s + l.value, 0);

  return (
    <>
      <PageHeader
        title="CRM"
        description="Leads, inquiries, quotations, credit control and communication history"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setBroadcastOpen(true)}>
              <MessageSquare className="h-4 w-4" /> WhatsApp broadcast
            </Button>
            <Button size="sm" onClick={() => setNewLeadOpen(true)}>
              <Plus className="h-4 w-4" /> New lead
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Open Pipeline" value={formatINR(pipelineValue, true)} icon={Target} sub={`${pipeline.length} active leads`} />
        <KpiCard label="Won This Month" value={formatINR(wonValue, true)} icon={IndianRupee} sub="Dhaka Knitwear — 30T/mo" tone="success" />
        <KpiCard label="Active Customers" value={`${customers.length}`} icon={Users} sub="2 export accounts" tone="info" />
        <KpiCard label="Credit Alerts" value="2" icon={Star} sub="Kansal & Balaji over terms" tone="danger" />
      </div>

      <Tabs defaultValue="pipeline">
        <TabsList>
          <TabsTrigger value="pipeline">Lead Pipeline</TabsTrigger>
          <TabsTrigger value="customers">Customers & Credit</TabsTrigger>
        </TabsList>

        <TabsContent value="pipeline">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
            {STAGES.map((stage) => {
              const items = leads.filter((l) => l.stage === stage);
              return (
                <Card key={stage} className="p-3">
                  <div className="mb-2 flex items-center justify-between px-1">
                    <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">{stage}</p>
                    <Badge tone={stage === "Won" ? "success" : "muted"}>{items.length}</Badge>
                  </div>
                  <div className="space-y-2">
                    {items.map((l) => (
                      <div key={l.id} className="rounded-md border bg-background p-2.5 shadow-sm">
                        <p className="text-xs font-semibold leading-snug">{l.company}</p>
                        <p className="mt-0.5 text-[11px] text-muted-foreground">{l.requirement}</p>
                        <div className="mt-1.5 flex items-center justify-between">
                          <span className="text-[11px] font-bold text-primary">{formatINR(l.value, true)}</span>
                          <span className="text-[10px] text-muted-foreground">{l.owner}</span>
                        </div>
                        <div className="mt-2 flex justify-between border-t pt-1.5">
                          <button
                            className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                            disabled={stage === "New"}
                            aria-label="Move back"
                            onClick={() => { moveLead(l.id, -1); push(`${l.company} moved back`, undefined, "info"); }}
                          >
                            <ChevronLeft className="h-3.5 w-3.5" />
                          </button>
                          <button
                            className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                            disabled={stage === "Won"}
                            aria-label="Advance stage"
                            onClick={() => {
                              moveLead(l.id, 1);
                              const next = STAGES[Math.min(STAGES.indexOf(stage) + 1, 4)];
                              push(
                                `${l.company} → ${next}`,
                                next === "Won"
                                  ? `Deal won at ${formatINR(l.value, true)}! Convert to sales order from the Sales module.`
                                  : next === "Quotation"
                                    ? "Quotation drafted from the price list — pending Sales Manager release."
                                    : undefined
                              );
                            }}
                          >
                            <ChevronRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                    {items.length === 0 && (
                      <p className="px-1 py-4 text-center text-[11px] text-muted-foreground">Empty</p>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="customers">
          <Card>
            <CardHeader>
              <CardTitle>Customer credit control</CardTitle>
              <CardDescription>Credit limit utilisation and overdue tracking with follow-up automation.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Customer</TH><TH>City</TH>
                    <TH className="text-right">Credit Limit</TH>
                    <TH className="text-right">Outstanding</TH>
                    <TH>Utilisation</TH>
                    <TH className="text-right">Credit Days</TH>
                    <TH>Overdue</TH>
                    <TH></TH>
                  </TR>
                </THead>
                <TBody>
                  {customers.map((c) => {
                    const util = Math.round((c.outstanding / c.creditLimit) * 100);
                    return (
                      <TR key={c.id}>
                        <TD className="font-medium">{c.name}</TD>
                        <TD className="text-muted-foreground">{c.city}</TD>
                        <TD className="text-right">{formatINR(c.creditLimit, true)}</TD>
                        <TD className="text-right font-semibold">{formatINR(c.outstanding, true)}</TD>
                        <TD>
                          <div className="flex items-center gap-2">
                            <Progress value={util} className="w-20" tone={util > 70 ? "danger" : util > 45 ? "warning" : "success"} />
                            <span className="text-xs font-medium">{util}%</span>
                          </div>
                        </TD>
                        <TD className="text-right">{c.creditDays}d</TD>
                        <TD>
                          {c.overdueDays > 0 ? (
                            <Badge tone="danger">{c.overdueDays}d overdue</Badge>
                          ) : (
                            <Badge tone="success">On time</Badge>
                          )}
                        </TD>
                        <TD>
                          {c.overdueDays > 0 && (
                            <Button variant="outline" size="sm" className="h-6 px-2 text-[10px]" onClick={() => push(`Follow-up logged — ${c.name}`, `Payment follow-up task assigned to sales desk; customer statement emailed with overdue summary.`)}>
                              Follow up
                            </Button>
                          )}
                        </TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* WhatsApp broadcast */}
      {broadcastOpen && (
        <FormModal
          title="WhatsApp broadcast"
          description="Sends via the WhatsApp Business API with per-customer personalisation."
          submitLabel="Send broadcast"
          onClose={() => setBroadcastOpen(false)}
          fields={[
            { name: "audience", label: "Audience", type: "select", options: ["All active customers (5)", "Overdue customers (2)", "Export customers (1)", "Hosiery buyers (3)"], required: true },
            { name: "template", label: "Template", type: "select", options: ["July price list update", "Diwali advance booking offer", "Payment reminder (approved template)", "New count availability — 2/60s"], required: true },
            { name: "note", label: "Personal note (optional)", type: "textarea", placeholder: "Added to the template header…" },
          ]}
          onSubmit={(v) => {
            const n = parseInt(v.audience.match(/\((\d+)\)/)?.[1] ?? "0", 10);
            push(`Broadcast queued to ${n} customers`, `Template "${v.template}" via WhatsApp Business API. Delivery receipts will appear in Communication History.`);
          }}
        />
      )}

      {/* New lead */}
      {newLeadOpen && (
        <FormModal
          title="New lead"
          description="Lands in the New column; assign an owner and requirement."
          submitLabel="Add lead"
          onClose={() => setNewLeadOpen(false)}
          fields={[
            { name: "company", label: "Company", required: true },
            { name: "contact", label: "Contact person", required: true },
            { name: "requirement", label: "Requirement", required: true, placeholder: "e.g. 30s Combed — 15T/month" },
            { name: "value", label: "Estimated value (₹)", type: "number", required: true },
            { name: "owner", label: "Owner", type: "select", options: ["K. Srinivas", "M. Farhan"], required: true },
          ]}
          onSubmit={(v) => {
            const id = nextId("LD-", useErp.getState().leads, 3);
            addLead({
              id,
              company: v.company,
              contact: v.contact,
              requirement: v.requirement,
              value: Number(v.value),
              stage: "New",
              owner: v.owner,
            });
            push(`Lead ${id} added`, `${v.company} — ${v.requirement} (${formatINR(Number(v.value), true)}), owned by ${v.owner}.`);
          }}
        />
      )}
    </>
  );
}
