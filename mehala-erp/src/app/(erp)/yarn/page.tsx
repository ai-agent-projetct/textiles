"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { customers } from "@/lib/data";
import { useErp } from "@/stores/erp";
import { formatNumber } from "@/lib/utils";
import { Package, QrCode, Boxes, ArrowRightLeft, Truck, ChevronRight } from "lucide-react";

/** Traceability chains per lot — cone QR → cotton bale. */
const TRACE: Record<string, { batch: string; prd: string; frames: string; mixing: string; bales: string; grn: string }> = {
  "L-2291": { batch: "B-0716-A", prd: "PRD-0921", frames: "RF-01…RF-08", mixing: "MX-118", bales: "GCT-2611, GCT-2598, GCT-2587, RCT-0441", grn: "GRN-3298, GRN-3301" },
  "L-2290": { batch: "B-0715-C", prd: "PRD-0922", frames: "RF-21…RF-26", mixing: "MX-117", bales: "GCT-2575, RCT-0438", grn: "GRN-3287" },
  "L-2289": { batch: "B-0715-A", prd: "PRD-0920", frames: "RF-31…RF-34", mixing: "MX-115", bales: "GCT-2560 + PSF RP-889", grn: "GRN-3280" },
  "L-2288": { batch: "B-0714-B", prd: "PRD-0919", frames: "OE R-66 #1/#2", mixing: "MX-116", bales: "RCT-0432, RCT-0429", grn: "GRN-3277" },
  "L-2287": { batch: "B-0714-A", prd: "PRD-0921", frames: "RF-09…RF-14", mixing: "MX-118", bales: "GCT-2611, GCT-2598", grn: "GRN-3298" },
  "L-2286": { batch: "B-0713-B", prd: "PRD-0919", frames: "Doubler D-04", mixing: "MX-114", bales: "GCT-2544, GCT-2531", grn: "GRN-3266" },
};

export default function YarnPage() {
  const [scanOpen, setScanOpen] = useState(false);
  const [scanLot, setScanLot] = useState<string | null>(null);
  const [transferOpen, setTransferOpen] = useState(false);
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const yarnLots = useErp((s) => s.yarnLots);
  const updateLot = useErp((s) => s.updateLot);
  const push = useToast((s) => s.push);

  const inStock = yarnLots.filter((l) => l.status === "In Stock" || l.status === "Reserved");
  const totalKg = inStock.reduce((s, l) => s + l.weightKg, 0);
  const totalCones = inStock.reduce((s, l) => s + l.cones, 0);
  const scanned = yarnLots.find((l) => l.lot === scanLot);
  const trace = scanLot ? TRACE[scanLot] : undefined;

  return (
    <>
      <PageHeader
        title="Yarn Management"
        description="Lots, counts, blends, shades and cone-level traceability with barcode/QR"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => { setScanLot(null); setScanOpen(true); }}>
              <QrCode className="h-4 w-4" /> Scan lot
            </Button>
            <Button variant="outline" size="sm" onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft className="h-4 w-4" /> Stock transfer
            </Button>
            <Button size="sm" onClick={() => setDispatchOpen(true)}>
              <Truck className="h-4 w-4" /> Create dispatch
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Yarn in Stock" value={`${formatNumber(totalKg)} kg`} icon={Package} sub={`${inStock.length} active lots`} />
        <KpiCard label="Total Cones" value={formatNumber(totalCones)} icon={Boxes} sub="avg 1.89 kg / cone" tone="info" />
        <KpiCard label="Reserved" value="5,150 kg" icon={ArrowRightLeft} sub="against SO-1189" tone="warning" />
        <KpiCard label="QC Hold" value="7,300 kg" icon={QrCode} sub="Lot L-2287 — Uster review" tone="danger" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Yarn lots</CardTitle>
          <CardDescription>
            Click a lot number to open its traceability chain — cone QR → lot → batch → production order → cotton bale.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Lot</TH>
                <TH>Count</TH>
                <TH>Blend</TH>
                <TH>Shade</TH>
                <TH className="text-right">Weight (kg)</TH>
                <TH className="text-right">Cones</TH>
                <TH>Batch</TH>
                <TH>Location</TH>
                <TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {yarnLots.map((l) => (
                <TR key={l.lot}>
                  <TD>
                    <button
                      className="font-semibold text-primary hover:underline"
                      onClick={() => { setScanLot(l.lot); setScanOpen(true); }}
                    >
                      {l.lot}
                    </button>
                  </TD>
                  <TD className="font-medium">{l.count}</TD>
                  <TD>{l.blend}</TD>
                  <TD className="text-muted-foreground">{l.shade}</TD>
                  <TD className="text-right">{formatNumber(l.weightKg)}</TD>
                  <TD className="text-right">{formatNumber(l.cones)}</TD>
                  <TD className="text-muted-foreground">{l.batch}</TD>
                  <TD>{l.location}</TD>
                  <TD><Badge tone={statusTone(l.status)}>{l.status}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {/* Scan lot / traceability explorer */}
      {scanOpen && (
        <Modal
          title="Lot scanner & traceability explorer"
          description="In the plant this fires from the handheld QR scanner — here, pick a lot."
          onClose={() => setScanOpen(false)}
          wide
        >
          <div className="mb-4 flex flex-wrap gap-1.5">
            {yarnLots.map((l) => (
              <button
                key={l.lot}
                onClick={() => setScanLot(l.lot)}
                className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors ${scanLot === l.lot ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}
              >
                {l.lot}
              </button>
            ))}
          </div>
          {scanned && trace ? (
            <div className="space-y-3">
              <div className="rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">{scanned.lot} — {scanned.count}</p>
                  <Badge tone={statusTone(scanned.status)}>{scanned.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {scanned.blend} · {scanned.shade} · {formatNumber(scanned.weightKg)} kg · {formatNumber(scanned.cones)} cones · {scanned.location}
                </p>
              </div>
              <div className="space-y-1.5">
                {[
                  ["Cone QR range", `${scanned.lot}-C0001 → ${scanned.lot}-C${String(scanned.cones).padStart(4, "0")}`],
                  ["Batch", trace.batch],
                  ["Production order", trace.prd],
                  ["Ring frames", trace.frames],
                  ["Mixing / laydown", trace.mixing],
                  ["Cotton bale lots", trace.bales],
                  ["GRNs (vendor receipt)", trace.grn],
                ].map(([label, value], i, arr) => (
                  <div key={label} className="flex items-center gap-2">
                    <div className="flex w-full items-center justify-between rounded-md bg-muted/60 px-3 py-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">{label}</span>
                      <span className="text-xs font-semibold">{value}</span>
                    </div>
                    {i < arr.length - 1 && <ChevronRight className="hidden h-3 w-3 shrink-0 text-muted-foreground" />}
                  </div>
                ))}
              </div>
              <p className="rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
                Full farm-to-cone chain: any customer complaint on this lot traces back to the exact cotton bales and GRN in two clicks.
              </p>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Select a lot above to trace it.</p>
          )}
        </Modal>
      )}

      {/* Stock transfer */}
      {transferOpen && (
        <FormModal
          title="Yarn stock transfer"
          description="Moves a lot between warehouses/racks; the movement posts to the stock ledger."
          submitLabel="Transfer"
          onClose={() => setTransferOpen(false)}
          fields={[
            { name: "lot", label: "Lot", type: "select", options: inStock.map((l) => `${l.lot} — ${l.count} (${l.location})`), required: true },
            { name: "to", label: "Destination location", type: "select", options: ["YW-1 / R-05", "YW-1 / R-14", "YW-1 / R-21", "YW-2 / R-03", "YW-2 / R-09", "YW-2 / R-15", "Unit 3 / YW-3 R-02"], required: true },
            { name: "reason", label: "Reason", type: "select", options: ["Space consolidation", "Dispatch staging", "Inter-unit transfer", "QC segregation"] },
          ]}
          onSubmit={(v) => {
            const lot = v.lot.split(" — ")[0];
            updateLot(lot, { location: v.to });
            push(`${lot} transferred`, `Now at ${v.to} (${v.reason}). Stock ledger entry posted.`);
          }}
        />
      )}

      {/* Create dispatch */}
      {dispatchOpen && (
        <FormModal
          title="Create dispatch"
          description="Marks the lot dispatched, generates the packing list and queues the e-way bill."
          submitLabel="Dispatch"
          onClose={() => setDispatchOpen(false)}
          fields={[
            { name: "lot", label: "Lot", type: "select", options: inStock.map((l) => `${l.lot} — ${l.count} · ${formatNumber(l.weightKg)} kg`), required: true },
            { name: "customer", label: "Customer", type: "select", options: customers.map((c) => c.name), required: true },
            { name: "vehicle", label: "Vehicle no", required: true, placeholder: "TN 39 XX 0000" },
          ]}
          onSubmit={(v) => {
            const lot = v.lot.split(" — ")[0];
            updateLot(lot, { status: "Dispatched" });
            push(`${lot} dispatched`, `To ${v.customer} via ${v.vehicle}. Packing list generated; e-way bill queued on the GST portal.`);
          }}
        />
      )}
    </>
  );
}
