"use client";

import { useState } from "react";
import {
  Activity,
  AlertTriangle,
  Banknote,
  CheckCircle2,
  ClipboardCheck,
  Droplets,
  Factory,
  Gauge,
  IndianRupee,
  Package,
  TrendingUp,
  Truck,
  Users,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { ApexChart } from "@/components/charts/apex";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { getReport } from "@/lib/reports-registry";
import {
  dashboardKpis as k,
  liveAlerts,
  machineUtilisation,
  powerTrend,
  productionTrend,
  yarnCountMix,
} from "@/lib/data";
import { formatINR, formatNumber } from "@/lib/utils";
import { useAuth } from "@/stores/auth";
import { useErp } from "@/stores/erp";

export default function DashboardPage() {
  const user = useAuth((s) => s.user);
  const [factoryOpen, setFactoryOpen] = useState(false);
  const approvals = useErp((s) => s.approvals);
  const approve = useErp((s) => s.approve);
  const machines = useErp((s) => s.machines);
  const push = useToast((s) => s.push);

  const downloadDayReport = async () => {
    const r = getReport("daily-production-summary");
    if (!r) return;
    await downloadExcel({
      filename: "day-report-16-jul-2026",
      sheetName: "Day Report",
      columns: r.columns,
      rows: r.rows(),
      title: "Mehala ERP — Day Report · 16 Jul 2026 (Production, all units)",
    });
    push("Day report downloaded", "day-report-16-jul-2026.xlsx — stage-wise production for all units.");
  };

  return (
    <>
      <PageHeader
        title={`Good morning, ${user?.name.split(" ")[0] ?? "there"}`}
        description="Wednesday, 16 July 2026 · Shift A running · All units reporting live"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={downloadDayReport}>
              Download day report
            </Button>
            <Button size="sm" onClick={() => setFactoryOpen(true)}>
              <Zap className="h-4 w-4" /> Live factory view
            </Button>
          </>
        }
      />

      {/* KPI grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Today's Production" value={`${formatNumber(k.todayProductionKg)} kg`} icon={Factory} trend={{ value: "4.1%", up: true }} sub="vs yesterday" />
        <KpiCard label="Today's Dispatch" value={`${formatNumber(k.todayDispatchKg)} kg`} icon={Truck} trend={{ value: "2.3%", up: false, good: false }} sub="3 vehicles loading" tone="info" />
        <KpiCard label="Sales Today" value={formatINR(k.salesToday, true)} icon={IndianRupee} trend={{ value: "8.7%", up: true }} sub="5 invoices raised" tone="success" />
        <KpiCard label="Profit Today (est.)" value={formatINR(k.profitToday, true)} icon={TrendingUp} trend={{ value: "1.2%", up: true }} sub="15.0% margin" tone="success" />
        <KpiCard label="Machines Running" value={`${k.machineRunningPct}%`} icon={Activity} sub={`${k.machineBreakdowns} breakdown${k.machineBreakdowns > 1 ? "s" : ""} active`} tone={k.machineBreakdowns > 0 ? "warning" : "success"} />
        <KpiCard label="Factory OEE" value={`${k.factoryOee}%`} icon={Gauge} trend={{ value: "0.8%", up: true }} sub={`Efficiency ${k.productionEfficiency}%`} />
        <KpiCard label="Stock Value" value={formatINR(k.stockValue, true)} icon={Package} sub="RM + WIP + FG" tone="info" />
        <KpiCard label="Outstanding (AR)" value={formatINR(k.outstandingReceivable, true)} icon={Wallet} trend={{ value: "5.4%", up: false, good: true }} sub={`Payables ${formatINR(k.outstandingPayable, true)}`} tone="warning" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Production vs Dispatch — last 8 days</CardTitle>
            <CardDescription>Kilograms per day across all units</CardDescription>
          </CardHeader>
          <CardContent>
            <ApexChart
              type="area"
              height={300}
              series={[
                { name: "Production (kg)", data: productionTrend.production },
                { name: "Dispatch (kg)", data: productionTrend.dispatch },
              ]}
              options={{
                xaxis: { categories: productionTrend.categories },
                fill: { type: "gradient", gradient: { opacityFrom: 0.35, opacityTo: 0.02 } },
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Yarn Count Mix</CardTitle>
            <CardDescription>Share of today&apos;s production</CardDescription>
          </CardHeader>
          <CardContent>
            <ApexChart
              type="donut"
              height={300}
              series={yarnCountMix.series}
              options={{
                labels: yarnCountMix.labels,
                legend: { position: "bottom" },
                stroke: { width: 0 },
                plotOptions: { pie: { donut: { size: "70%" } } },
              }}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Section Utilisation</CardTitle>
            <CardDescription>Machine utilisation by department (%)</CardDescription>
          </CardHeader>
          <CardContent>
            <ApexChart
              type="bar"
              height={280}
              series={[{ name: "Utilisation %", data: machineUtilisation.utilisation }]}
              options={{
                xaxis: { categories: machineUtilisation.categories },
                plotOptions: { bar: { borderRadius: 5, horizontal: true, barHeight: "55%" } },
                colors: ["#14b8a6"],
              }}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Power Consumption</CardTitle>
            <CardDescription>
              kWh per 2-hour block · {formatNumber(k.powerConsumptionKwh)} kWh today · Water {k.waterConsumptionKl} kL
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ApexChart
              type="bar"
              height={280}
              series={[{ name: "kWh", data: powerTrend.kwh }]}
              options={{
                xaxis: { categories: powerTrend.categories },
                plotOptions: { bar: { borderRadius: 4, columnWidth: "60%" } },
                colors: ["#f59e0b"],
              }}
            />
          </CardContent>
        </Card>

        {/* Live alerts */}
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Live Alerts</CardTitle>
              <CardDescription>Streaming from machines & modules</CardDescription>
            </div>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold text-success">
              <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-success" /> LIVE
            </span>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {liveAlerts.map((a) => (
              <div key={a.id} className="flex items-start gap-2.5 rounded-md border p-2.5">
                <AlertTriangle
                  className={
                    a.severity === "critical"
                      ? "mt-0.5 h-4 w-4 shrink-0 text-danger"
                      : a.severity === "warning"
                        ? "mt-0.5 h-4 w-4 shrink-0 text-warning"
                        : "mt-0.5 h-4 w-4 shrink-0 text-info"
                  }
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs leading-snug">{a.message}</p>
                  <p className="mt-0.5 text-[10px] text-muted-foreground">
                    {a.module} · {a.time}
                  </p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Bottom row: workforce, approvals, pending work */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Workforce Today</CardTitle>
            <CardDescription>
              {formatNumber(k.employeesPresent)} of {formatNumber(k.employeesTotal)} present · {k.payrollStatus}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <Users className="h-3.5 w-3.5 text-primary" /> Attendance
                </span>
                <span className="font-semibold">
                  {((k.employeesPresent / k.employeesTotal) * 100).toFixed(1)}%
                </span>
              </div>
              <Progress value={(k.employeesPresent / k.employeesTotal) * 100} tone="success" />
            </div>
            {[
              { label: "Shift A", present: 428, total: 452 },
              { label: "Shift B", present: 402, total: 431 },
              { label: "Shift C", present: 311, total: 350 },
              { label: "General", present: 43, total: 79 },
            ].map((s) => (
              <div key={s.label}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">{s.label}</span>
                  <span className="font-medium">
                    {s.present}/{s.total}
                  </span>
                </div>
                <Progress value={(s.present / s.total) * 100} />
              </div>
            ))}
            <div className="flex items-center gap-2 rounded-md bg-success/10 p-2.5 text-xs text-success">
              <Banknote className="h-4 w-4" />
              <span className="font-medium">June payroll disbursed — {formatINR(34016845, true)}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle>Pending Approvals</CardTitle>
              <CardDescription>{approvals.length} items waiting on you</CardDescription>
            </div>
            <ClipboardCheck className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent className="space-y-2">
            {approvals.map((a) => (
              <div key={a.id} className="flex items-center justify-between gap-3 rounded-md border p-2.5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <Badge tone="info">{a.type}</Badge>
                    <span className="text-[10px] text-muted-foreground">{a.age} ago</span>
                  </div>
                  <p className="mt-1 truncate text-xs">{a.ref}</p>
                  {a.amount && (
                    <p className="text-[11px] font-semibold text-muted-foreground">
                      {formatINR(a.amount, true)}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 gap-1.5">
                  <Button
                    size="sm"
                    className="h-7 px-2.5 text-[11px]"
                    onClick={() => {
                      approve(a.id);
                      push(`${a.type} approved`, `${a.ref}${a.amount ? ` · ${formatINR(a.amount, true)}` : ""}. Requester notified via WhatsApp + push.`);
                    }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </Button>
                </div>
              </div>
            ))}
            {approvals.length === 0 && (
              <p className="py-6 text-center text-xs text-muted-foreground">
                All caught up — nothing pending your approval. 🎉
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Operations Snapshot</CardTitle>
            <CardDescription>Open work across modules</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[
              { icon: ClipboardCheck, label: "Pending purchase orders", value: k.pendingPurchaseOrders, tone: "warning" as const, href: "Purchase" },
              { icon: Gauge, label: "Pending quality checks", value: k.pendingQualityChecks, tone: "info" as const, href: "Quality" },
              { icon: Wrench, label: "Machines due for service", value: k.pendingMachineService, tone: "danger" as const, href: "Maintenance" },
              { icon: Droplets, label: "Dye batches in process", value: 2, tone: "info" as const, href: "Dyeing" },
              { icon: Truck, label: "Dispatches scheduled today", value: 4, tone: "success" as const, href: "Sales" },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between rounded-md border p-3">
                <div className="flex items-center gap-3">
                  <row.icon className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-medium">{row.label}</span>
                </div>
                <Badge tone={row.tone}>{row.value}</Badge>
              </div>
            ))}
            <div className="rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
              <span className="font-semibold">AI note:</span> Comber section is the
              bottleneck for week 4 — see AI Assistant for the recommended plan.
            </div>
          </CardContent>
        </Card>
      </div>

      {factoryOpen && (
        <Modal
          title="Live factory view"
          description="Machine states streaming from PLC/IoT gateways — refreshed every 5 s in production"
          onClose={() => setFactoryOpen(false)}
          wide
        >
          <div className="grid gap-2 sm:grid-cols-2">
            {machines.map((m) => (
              <div key={m.code} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      m.status === "Running"
                        ? "animate-pulse-dot bg-success"
                        : m.status === "Breakdown"
                          ? "bg-danger"
                          : "bg-warning"
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold">{m.code} — {m.name}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {m.location} · health {m.healthScore} · {m.oee > 0 ? `OEE ${m.oee}%` : "stopped"}
                    </p>
                  </div>
                </div>
                <Badge
                  tone={m.status === "Running" ? "success" : m.status === "Breakdown" ? "danger" : "warning"}
                >
                  {m.status}
                </Badge>
              </div>
            ))}
          </div>
          <p className="mt-3 rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
            91.4% of 214 machines running · RF-14 down (WO-1873 in progress) · CB-05 in planned maintenance · Compressor C-2 vibration watch.
          </p>
        </Modal>
      )}
    </>
  );
}
