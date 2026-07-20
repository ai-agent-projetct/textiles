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
import { Input } from "@/components/ui/input";
import { SelectWithAdd } from "@/components/select-with-add";
import { useToast } from "@/components/ui/toast";
import { productionStages, customers } from "@/lib/data";
import { nextId, useErp } from "@/stores/erp";
import { useProducts, composeProduct } from "@/stores/products";
import { formatDate, formatNumber } from "@/lib/utils";
import { Factory, Gauge, Recycle, Timer, Plus, CalendarDays, Cpu } from "lucide-react";

/** New production order — Product and Count are separate, each with add-new. */
function NewProductionOrderModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (product: string, customer: string, qty: number, due: string, priority: "High" | "Normal" | "Low") => void;
}) {
  const products = useProducts((s) => s.products);
  const counts = useProducts((s) => s.counts);
  const addProduct = useProducts((s) => s.addProduct);
  const addCount = useProducts((s) => s.addCount);

  const [product, setProduct] = useState(products[0]);
  const [count, setCount] = useState(counts[2] ?? counts[0]);
  const [customer, setCustomer] = useState(customers[0].name);
  const [qty, setQty] = useState("");
  const [due, setDue] = useState("2026-08-05");
  const [priority, setPriority] = useState<"High" | "Normal" | "Low">("Normal");
  const [error, setError] = useState("");

  const submit = () => {
    if (!product) return setError("Select a product.");
    if (!count) return setError("Select a count.");
    if (!qty.trim() || isNaN(Number(qty)) || Number(qty) <= 0) return setError("Enter a valid quantity in kg.");
    onCreate(composeProduct(count, product), customer, Number(qty), due, priority);
    onClose();
  };

  return (
    <Modal
      title="New production order"
      description="Product and Count are separate. Use “＋ New” to add a product or count on the fly — it saves to the master and appears everywhere."
      onClose={onClose}
    >
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-3">
          <SelectWithAdd label="Product" value={product} onChange={setProduct} options={products} onAdd={addProduct} addLabel="New product" placeholder="e.g. Slub Yarn" required />
          <SelectWithAdd label="Count" value={count} onChange={setCount} options={counts} onAdd={addCount} addLabel="New count" placeholder="e.g. 50s" required />
        </div>
        <div className="rounded-md bg-muted/50 px-3 py-2 text-xs">
          Order product: <span className="font-semibold">{composeProduct(count, product)}</span>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted-foreground">Customer</label>
          <select value={customer} onChange={(e) => setCustomer(e.target.value)} className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {customers.map((c) => (<option key={c.id} value={c.name}>{c.name}</option>))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">Quantity (kg) <span className="text-danger">*</span></label>
            <Input value={qty} onChange={(e) => { setQty(e.target.value); setError(""); }} placeholder="e.g. 25000" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">Due date <span className="text-danger">*</span></label>
            <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted-foreground">Priority</label>
          <select value={priority} onChange={(e) => setPriority(e.target.value as "High" | "Normal" | "Low")} className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {["Normal", "High", "Low"].map((p) => (<option key={p} value={p}>{p}</option>))}
          </select>
        </div>
        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-xs font-medium text-danger">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>Create order</Button>
        </div>
      </div>
    </Modal>
  );
}

/** Bill of Materials per yarn count: cotton mix, standard waste, realisation. */
const BOMS = [
  { count: "30s Combed", mix: [{ mat: "Cotton — Shankar-6", pct: 70 }, { mat: "Cotton — MCU-5", pct: 30 }], noilPct: 16.0, realisation: 90.4 },
  { count: "40s Combed", mix: [{ mat: "Cotton — Shankar-6", pct: 60 }, { mat: "Cotton — MCU-5", pct: 40 }], noilPct: 16.5, realisation: 89.8 },
  { count: "20s Carded OE", mix: [{ mat: "Cotton — MCU-5", pct: 100 }], noilPct: 0, realisation: 93.0 },
  { count: "24s Carded", mix: [{ mat: "Cotton — Shankar-6", pct: 60 }, { mat: "Polyester Staple 1.2D", pct: 40 }], noilPct: 0, realisation: 93.1 },
  { count: "34s Carded", mix: [{ mat: "Cotton — Shankar-6", pct: 100 }], noilPct: 0, realisation: 92.6 },
];

/** kg available per raw material (bales ≈ 170 kg). */
const STOCK_KG: Record<string, number> = {
  "Cotton — Shankar-6": 1240 * 170,
  "Cotton — MCU-5": 310 * 170,
  "Polyester Staple 1.2D": 96 * 1000,
};

interface MrpRow {
  material: string;
  requiredKg: number;
  availableKg: number;
  shortageKg: number;
}

export default function ProductionPage() {
  const [showNewOrder, setShowNewOrder] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [mrpResult, setMrpResult] = useState<MrpRow[] | null>(null);
  const productionOrders = useErp((s) => s.productionOrders);
  const addProductionOrder = useErp((s) => s.addProductionOrder);
  const addPurchaseOrder = useErp((s) => s.addPurchaseOrder);
  const push = useToast((s) => s.push);

  const runMrp = () => {
    const req: Record<string, number> = {};
    for (const o of productionOrders) {
      if (o.status === "Completed") continue;
      const bom = BOMS.find((b) => o.product.toLowerCase().includes(b.count.split(" ")[0].toLowerCase()));
      if (!bom) continue;
      const remaining = Math.max(0, o.qtyKg - o.producedKg);
      const cottonNeeded = remaining / (bom.realisation / 100);
      for (const m of bom.mix) {
        req[m.mat] = (req[m.mat] ?? 0) + (cottonNeeded * m.pct) / 100;
      }
    }
    const rows: MrpRow[] = Object.entries(req).map(([material, requiredKg]) => {
      const availableKg = STOCK_KG[material] ?? 0;
      return {
        material,
        requiredKg: Math.round(requiredKg),
        availableKg,
        shortageKg: Math.max(0, Math.round(requiredKg - availableKg)),
      };
    });
    setMrpResult(rows);
    const shortages = rows.filter((r) => r.shortageKg > 0).length;
    push(
      "MRP run complete",
      `${productionOrders.filter((o) => o.status !== "Completed").length} open orders exploded through BOMs. ${shortages} material${shortages === 1 ? "" : "s"} short — purchase suggestions ready.`,
      shortages > 0 ? "warning" : "success"
    );
  };

  const totalWaste = productionStages.reduce((s, x) => s + x.wasteKg, 0);
  const avgEff =
    productionStages.reduce((s, x) => s + x.efficiencyPct, 0) /
    productionStages.length;

  const calendarGroups = [...productionOrders]
    .filter((o) => o.status !== "Completed")
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  return (
    <>
      <PageHeader
        title="Production"
        description="Blow Room → Cone Packing · Shift A · 16 Jul 2026"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setShowCalendar(true)}>
              <CalendarDays className="h-4 w-4" /> Production calendar
            </Button>
            <Button size="sm" onClick={() => setShowNewOrder(true)}>
              <Plus className="h-4 w-4" /> New production order
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Shift Output" value="16,590 kg" icon={Factory} trend={{ value: "3.4%", up: true }} sub="packed cones" />
        <KpiCard label="Avg Efficiency" value={`${avgEff.toFixed(1)}%`} icon={Gauge} sub="across 9 stages" tone="success" />
        <KpiCard label="Total Waste" value={`${formatNumber(totalWaste)} kg`} icon={Recycle} sub="incl. comber noil 2,050 kg" tone="warning" />
        <KpiCard label="Production Loss" value="2.1 hrs" icon={Timer} sub="RF-14 breakdown + CB-05 PM" tone="danger" />
      </div>

      <Tabs defaultValue="stages">
        <TabsList>
          <TabsTrigger value="stages">Stage-wise Flow</TabsTrigger>
          <TabsTrigger value="orders">Production Orders</TabsTrigger>
          <TabsTrigger value="planning">Planning & Allocation</TabsTrigger>
          <TabsTrigger value="mrp">BOM & MRP</TabsTrigger>
        </TabsList>

        <TabsContent value="stages">
          <Card>
            <CardHeader>
              <CardTitle>Stage-wise production — today, Shift A</CardTitle>
              <CardDescription>
                Input / output / waste captured per stage with machine, operator, supervisor and shift.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Stage</TH>
                    <TH>Machine</TH>
                    <TH className="text-right">Input (kg)</TH>
                    <TH className="text-right">Output (kg)</TH>
                    <TH className="text-right">Waste</TH>
                    <TH>Operator</TH>
                    <TH>Supervisor</TH>
                    <TH className="text-right">Efficiency</TH>
                    <TH>Status</TH>
                  </TR>
                </THead>
                <TBody>
                  {productionStages.map((s) => (
                    <TR key={s.stage}>
                      <TD className="font-semibold">{s.stage}</TD>
                      <TD className="text-muted-foreground">{s.machine}</TD>
                      <TD className="text-right">{formatNumber(s.inputKg)}</TD>
                      <TD className="text-right font-medium">{formatNumber(s.outputKg)}</TD>
                      <TD className="text-right">
                        <span className={s.wastePct > 5 ? "font-semibold text-warning" : ""}>
                          {formatNumber(s.wasteKg)} kg ({s.wastePct}%)
                        </span>
                      </TD>
                      <TD>{s.operator}</TD>
                      <TD className="text-muted-foreground">{s.supervisor}</TD>
                      <TD className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Progress value={s.efficiencyPct} className="w-16" tone={s.efficiencyPct >= 92 ? "success" : "warning"} />
                          <span className="w-9 text-xs font-semibold">{s.efficiencyPct}%</span>
                        </div>
                      </TD>
                      <TD><Badge tone={statusTone(s.status)}>{s.status}</Badge></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="orders">
          <Card>
            <CardHeader>
              <CardTitle>Production orders</CardTitle>
              <CardDescription>Linked to sales orders with due-date tracking. New orders appear at the top.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH>Order</TH>
                    <TH>Product</TH>
                    <TH>Customer</TH>
                    <TH className="text-right">Ordered</TH>
                    <TH className="text-right">Produced</TH>
                    <TH>Progress</TH>
                    <TH>Due</TH>
                    <TH>Priority</TH>
                    <TH>Status</TH>
                  </TR>
                </THead>
                <TBody>
                  {productionOrders.map((o) => {
                    const pct = Math.round((o.producedKg / o.qtyKg) * 100);
                    return (
                      <TR key={o.id}>
                        <TD className="font-semibold text-primary">{o.id}</TD>
                        <TD>{o.product}</TD>
                        <TD className="text-muted-foreground">{o.customer}</TD>
                        <TD className="text-right">{formatNumber(o.qtyKg)} kg</TD>
                        <TD className="text-right">{formatNumber(o.producedKg)} kg</TD>
                        <TD>
                          <div className="flex items-center gap-2">
                            <Progress value={pct} className="w-20" tone={pct === 100 ? "success" : "primary"} />
                            <span className="text-xs font-medium">{pct}%</span>
                          </div>
                        </TD>
                        <TD>{formatDate(o.dueDate)}</TD>
                        <TD>
                          <Badge tone={o.priority === "High" ? "danger" : o.priority === "Normal" ? "info" : "muted"}>
                            {o.priority}
                          </Badge>
                        </TD>
                        <TD><Badge tone={statusTone(o.status)}>{o.status}</Badge></TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="planning">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Capacity — week 29</CardTitle>
                <CardDescription>Planned load vs available capacity per section.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { s: "Blow Room", load: 82 },
                  { s: "Carding", load: 88 },
                  { s: "Comber", load: 96 },
                  { s: "Ring Frame", load: 91 },
                  { s: "Auto Coner", load: 84 },
                ].map((r) => (
                  <div key={r.s}>
                    <div className="mb-1.5 flex justify-between text-xs">
                      <span className="font-medium">{r.s}</span>
                      <span className={r.load > 94 ? "font-bold text-danger" : "font-semibold"}>{r.load}%</span>
                    </div>
                    <Progress value={r.load} tone={r.load > 94 ? "danger" : r.load > 88 ? "warning" : "primary"} />
                  </div>
                ))}
                <div className="flex items-start justify-between gap-3 rounded-md bg-accent p-3">
                  <p className="text-xs leading-relaxed text-accent-foreground">
                    <span className="font-semibold">Auto-planner:</span> Comber at 96% is the constraint. Suggest advancing PRD-0923 (OE — bypasses comber) and shifting 8T of PRD-0922 to week 31.
                  </p>
                  <Button
                    size="sm"
                    className="h-7 shrink-0 px-2.5 text-[11px]"
                    onClick={() => push("Plan applied", "PRD-0923 advanced to week 29; 8T of PRD-0922 moved to week 31. Machine allocation updated.")}
                  >
                    Apply plan
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Shift allocation — today</CardTitle>
                <CardDescription>Operator and supervisor coverage.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <THead>
                    <TR><TH>Shift</TH><TH>Time</TH><TH className="text-right">Operators</TH><TH>Supervisors</TH><TH>Status</TH></TR>
                  </THead>
                  <TBody>
                    <TR><TD className="font-semibold">A</TD><TD>06:00 – 14:00</TD><TD className="text-right">428</TD><TD>V. Prakash, T. Ilango, R. Sathish</TD><TD><Badge tone="success">Running</Badge></TD></TR>
                    <TR><TD className="font-semibold">B</TD><TD>14:00 – 22:00</TD><TD className="text-right">402</TD><TD>K. Vel, S. Hari, N. Kumar</TD><TD><Badge tone="info">Planned</Badge></TD></TR>
                    <TR><TD className="font-semibold">C</TD><TD>22:00 – 06:00</TD><TD className="text-right">311</TD><TD>A. Riyaz, D. Mohan</TD><TD><Badge tone="info">Planned</Badge></TD></TR>
                  </TBody>
                </Table>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="mrp">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Bill of Materials — yarn counts</CardTitle>
                <CardDescription>Cotton mix, comber noil and realisation per count; MRP explodes open orders through these.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <THead>
                    <TR><TH>Count</TH><TH>Mix</TH><TH className="text-right">Noil %</TH><TH className="text-right">Realisation %</TH></TR>
                  </THead>
                  <TBody>
                    {BOMS.map((b) => (
                      <TR key={b.count}>
                        <TD className="font-semibold">{b.count}</TD>
                        <TD className="text-muted-foreground">
                          {b.mix.map((m) => `${m.mat.replace("Cotton — ", "")} ${m.pct}%`).join(" + ")}
                        </TD>
                        <TD className="text-right">{b.noilPct > 0 ? b.noilPct : "—"}</TD>
                        <TD className="text-right font-semibold">{b.realisation}</TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>MRP run</CardTitle>
                  <CardDescription>Open orders → BOM explosion → net requirements vs stock → purchase suggestions.</CardDescription>
                </div>
                <Button size="sm" onClick={runMrp}><Cpu className="h-4 w-4" /> Run MRP</Button>
              </CardHeader>
              <CardContent>
                {!mrpResult ? (
                  <p className="py-8 text-center text-xs text-muted-foreground">
                    Run MRP to compute raw-material requirements for all open production orders.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {mrpResult.map((r) => (
                      <div key={r.material} className={`rounded-md border p-3 ${r.shortageKg > 0 ? "border-warning/50 bg-warning/5" : ""}`}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold">{r.material}</p>
                          {r.shortageKg > 0 ? (
                            <Badge tone="danger">Short {formatNumber(r.shortageKg)} kg</Badge>
                          ) : (
                            <Badge tone="success">Covered</Badge>
                          )}
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          Required {formatNumber(r.requiredKg)} kg · available {formatNumber(r.availableKg)} kg
                        </p>
                        {r.shortageKg > 0 && (
                          <Button
                            size="sm"
                            className="mt-2 h-7 px-2.5 text-[11px]"
                            onClick={() => {
                              const bales = Math.ceil((r.shortageKg * 1.1) / 170);
                              const id = nextId("PO-", useErp.getState().purchaseOrders);
                              addPurchaseOrder({
                                id,
                                vendor: r.material.includes("Polyester") ? "Reliance Polymers" : "Guntur Cotton Traders",
                                items: `${r.material} — ${bales} bales (MRP suggestion, 10% buffer)`,
                                amount: bales * 24000,
                                date: "2026-07-17",
                                delivery: "2026-07-27",
                                status: "Pending Approval",
                              });
                              push(`${id} created from MRP`, `${r.material}: ${bales} bales to cover ${formatNumber(r.shortageKg)} kg shortage — routed for approval.`);
                            }}
                          >
                            Create purchase request
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {showNewOrder && (
        <NewProductionOrderModal
          onClose={() => setShowNewOrder(false)}
          onCreate={(product, customer, qty, due, priority) => {
            const id = nextId("PRD-", useErp.getState().productionOrders);
            addProductionOrder({
              id, product, customer, qtyKg: qty, producedKg: 0, dueDate: due,
              status: "Scheduled", priority,
            });
            push(`${id} created`, `${product} · ${formatNumber(qty)} kg for ${customer}, due ${formatDate(due)}. Auto-planner will slot it into capacity.`);
          }}
        />
      )}

      {showCalendar && (
        <Modal
          title="Production calendar"
          description="Open orders by due date — capacity view for weeks 29–33"
          onClose={() => setShowCalendar(false)}
          wide
        >
          <div className="space-y-2">
            {calendarGroups.map((o) => {
              const days = Math.ceil((new Date(o.dueDate).getTime() - new Date("2026-07-16").getTime()) / 86400000);
              return (
                <div key={o.id} className="flex items-center justify-between gap-3 rounded-md border p-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="w-16 shrink-0 rounded-md bg-primary/10 py-1.5 text-center">
                      <p className="text-[10px] font-bold uppercase text-primary">{formatDate(o.dueDate).slice(0, 6)}</p>
                      <p className="text-[10px] text-muted-foreground">{days}d left</p>
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold">{o.id} — {o.product}</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {o.customer} · {formatNumber(o.qtyKg)} kg · {Math.round((o.producedKg / o.qtyKg) * 100)}% done
                      </p>
                    </div>
                  </div>
                  <Badge tone={days < 7 ? "danger" : days < 14 ? "warning" : "info"}>
                    {o.status}
                  </Badge>
                </div>
              );
            })}
          </div>
        </Modal>
      )}
    </>
  );
}
