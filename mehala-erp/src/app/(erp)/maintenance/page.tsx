"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { nextId, useErp } from "@/stores/erp";
import { formatDate, formatINR } from "@/lib/utils";
import { Wrench, Activity, Timer, Gauge, Plus, CalendarDays } from "lucide-react";

export default function MaintenancePage() {
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [newWoOpen, setNewWoOpen] = useState(false);
  const machines = useErp((s) => s.machines);
  const workOrders = useErp((s) => s.workOrders);
  const addWorkOrder = useErp((s) => s.addWorkOrder);
  const setMachineStatus = useErp((s) => s.setMachineStatus);
  const push = useToast((s) => s.push);

  const running = machines.filter((m) => m.oee > 0);
  const avgOee = running.length
    ? running.reduce((s, m) => s + m.oee, 0) / running.length
    : 0;
  const breakdowns = machines.filter((m) => m.status === "Breakdown").length;
  const serviceSorted = [...machines].sort((a, b) => a.nextService.localeCompare(b.nextService));

  return (
    <>
      <PageHeader
        title="Machine Maintenance"
        description="Machine register, preventive & breakdown maintenance, MTBF/MTTR/OEE"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setCalendarOpen(true)}>
              <CalendarDays className="h-4 w-4" /> Service calendar
            </Button>
            <Button size="sm" onClick={() => setNewWoOpen(true)}>
              <Plus className="h-4 w-4" /> New work order
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Avg OEE (running)" value={`${avgOee.toFixed(1)}%`} icon={Gauge} sub="availability × performance × quality" />
        <KpiCard label="Active Breakdowns" value={`${breakdowns}`} icon={Wrench} sub={breakdowns > 0 ? "RF-14 — spindle drive" : "all clear"} tone={breakdowns > 0 ? "danger" : "success"} />
        <KpiCard label="Downtime Today" value="4.5 hrs" icon={Timer} sub="MTTR trailing: 3.7 hrs" tone="warning" />
        <KpiCard label="Service Due" value="3" icon={Activity} sub="RF-14, CB-05, CMP-2 today" tone="info" />
      </div>

      <Tabs defaultValue="register">
        <TabsList>
          <TabsTrigger value="register">Machine Register</TabsTrigger>
          <TabsTrigger value="workorders">Work Orders</TabsTrigger>
        </TabsList>

        <TabsContent value="register">
          <Card>
            <CardHeader>
              <CardTitle>Machine health</CardTitle>
              <CardDescription>
                Health score blends vibration, temperature, breakdown frequency and age. AMC & warranty tracked per asset.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Code</TH><TH>Machine</TH><TH>Location</TH>
                    <TH>Health</TH><TH className="text-right">OEE</TH>
                    <TH className="text-right">MTBF (h)</TH><TH className="text-right">MTTR (h)</TH>
                    <TH>Next Service</TH><TH>Status</TH><TH></TH>
                  </TR>
                </THead>
                <TBody>
                  {machines.map((m) => (
                    <TR key={m.code}>
                      <TD className="font-semibold text-primary">{m.code}</TD>
                      <TD className="font-medium">{m.name}</TD>
                      <TD className="text-muted-foreground">{m.location}</TD>
                      <TD>
                        <div className="flex items-center gap-2">
                          <Progress
                            value={m.healthScore}
                            className="w-16"
                            tone={m.healthScore >= 80 ? "success" : m.healthScore >= 60 ? "warning" : "danger"}
                          />
                          <span className="w-7 text-xs font-semibold">{m.healthScore}</span>
                        </div>
                      </TD>
                      <TD className="text-right">{m.oee > 0 ? `${m.oee}%` : "—"}</TD>
                      <TD className="text-right">{m.mtbfHrs}</TD>
                      <TD className="text-right">{m.mttrHrs}</TD>
                      <TD>{formatDate(m.nextService)}</TD>
                      <TD><Badge tone={statusTone(m.status)}>{m.status}</Badge></TD>
                      <TD>
                        {(m.status === "Breakdown" || m.status === "Maintenance") && (
                          <Button
                            size="sm"
                            className="h-6 px-2 text-[10px]"
                            onClick={() => {
                              setMachineStatus(m.code, "Running");
                              push(`${m.code} back online`, `${m.name} restored to production. Downtime logged against the open work order.`);
                            }}
                          >
                            Mark running
                          </Button>
                        )}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workorders">
          <Card>
            <CardHeader>
              <CardTitle>Work orders</CardTitle>
              <CardDescription>Spares issued from Engg Store are auto-costed to the work order.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>WO</TH><TH>Machine</TH><TH>Type</TH><TH>Issue</TH>
                    <TH>Assignee</TH><TH className="text-right">Cost</TH>
                    <TH className="text-right">Downtime</TH><TH>Status</TH>
                  </TR>
                </THead>
                <TBody>
                  {workOrders.map((w) => (
                    <TR key={w.id}>
                      <TD className="font-semibold text-primary">{w.id}</TD>
                      <TD className="font-medium">{w.machine}</TD>
                      <TD>
                        <Badge tone={w.type === "Breakdown" ? "danger" : "info"}>{w.type}</Badge>
                      </TD>
                      <TD className="max-w-[320px] truncate text-muted-foreground">{w.issue}</TD>
                      <TD>{w.assignee}</TD>
                      <TD className="text-right">{formatINR(w.cost, true)}</TD>
                      <TD className="text-right">{w.downtimeHrs > 0 ? `${w.downtimeHrs} h` : "—"}</TD>
                      <TD><Badge tone={statusTone(w.status)}>{w.status}</Badge></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
              <div className="mt-4 flex items-start justify-between gap-3 rounded-md bg-accent p-3">
                <p className="text-xs leading-relaxed text-accent-foreground">
                  <span className="font-semibold">AI predictive maintenance:</span> RF-09 shows the same vibration signature RF-14 had 11 days before failure (87% confidence). A preventive WO within 5 days avoids ~6.5 hrs of downtime.
                </p>
                <Button
                  size="sm"
                  className="h-7 shrink-0 px-2.5 text-[11px]"
                  onClick={() => {
                    const id = nextId("WO-", useErp.getState().workOrders);
                    addWorkOrder({ id, machine: "RF-09", type: "Preventive", issue: "AI-flagged: spindle drive bearing inspection (vibration signature match)", assignee: "E. Manoj", cost: 12000, status: "Open", downtimeHrs: 0 });
                    push(`${id} created from AI prediction`, "RF-09 preventive inspection scheduled — assigned to E. Manoj, spares reserved from Engg Store.");
                  }}
                >
                  Create WO
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Service calendar */}
      {calendarOpen && (
        <Modal
          title="Service calendar"
          description="Preventive schedule by due date, with AMC coverage"
          onClose={() => setCalendarOpen(false)}
          wide
        >
          <div className="space-y-2">
            {serviceSorted.map((m) => {
              const overdue = m.nextService <= "2026-07-16";
              return (
                <div key={m.code} className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="w-16 shrink-0 rounded-md bg-primary/10 py-1.5 text-center">
                      <p className="text-[10px] font-bold uppercase text-primary">{formatDate(m.nextService).slice(0, 6)}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{m.code} — {m.name}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{m.location} · AMC till {formatDate(m.amcExpiry)}</p>
                    </div>
                  </div>
                  <Badge tone={overdue ? "danger" : "info"}>{overdue ? "Due today" : "Scheduled"}</Badge>
                </div>
              );
            })}
          </div>
        </Modal>
      )}

      {/* New work order */}
      {newWoOpen && (
        <FormModal
          title="New work order"
          description="Breakdown WOs immediately mark the machine down and alert the section supervisor."
          submitLabel="Create work order"
          onClose={() => setNewWoOpen(false)}
          fields={[
            { name: "machine", label: "Machine", type: "select", options: machines.map((m) => `${m.code} — ${m.name}`), required: true },
            { name: "type", label: "Type", type: "select", options: ["Preventive", "Breakdown", "Calibration", "Oil Change"], required: true },
            { name: "issue", label: "Issue / scope", type: "textarea", required: true },
            { name: "assignee", label: "Assignee", type: "select", options: ["E. Manoj", "S. Ravi"], required: true },
          ]}
          onSubmit={(v) => {
            const code = v.machine.split(" — ")[0];
            const id = nextId("WO-", useErp.getState().workOrders);
            addWorkOrder({
              id,
              machine: code,
              type: v.type as "Preventive" | "Breakdown" | "Calibration" | "Oil Change",
              issue: v.issue,
              assignee: v.assignee,
              cost: 0,
              status: "Open",
              downtimeHrs: 0,
            });
            if (v.type === "Breakdown") setMachineStatus(code, "Breakdown");
            push(
              `${id} created`,
              `${code} · ${v.type} · assigned to ${v.assignee}.${v.type === "Breakdown" ? " Machine marked DOWN; supervisor alerted via push + WhatsApp." : ""}`,
              v.type === "Breakdown" ? "warning" : "success"
            );
          }}
        />
      )}
    </>
  );
}
