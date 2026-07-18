"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { nextId, useErp } from "@/stores/erp";
import { formatINR, formatNumber } from "@/lib/utils";
import { Droplets, FlaskConical, Flame, Beaker, Plus } from "lucide-react";

const RECIPES = [
  { code: "RCP-114", version: 3, shade: "Navy 19-3933", chemicals: "Reactive Navy 4.2% · Soda ash 18 g/L · Salt 60 g/L", liquorRatio: "1:8", tempC: 60, timeMin: 90 },
  { code: "RCP-097", version: 2, shade: "Scarlet 18-1662", chemicals: "Reactive Scarlet 3.6% · Soda ash 15 g/L · Salt 55 g/L", liquorRatio: "1:8", tempC: 60, timeMin: 80 },
  { code: "RCP-201", version: 1, shade: "Bottle Green 19-5420", chemicals: "Reactive Green 4.8% + Navy 0.6% · Soda ash 20 g/L", liquorRatio: "1:7", tempC: 60, timeMin: 95 },
  { code: "RCP-076", version: 5, shade: "Charcoal 19-3906", chemicals: "Reactive Black 5.2% · Soda ash 22 g/L · Salt 70 g/L", liquorRatio: "1:8", tempC: 60, timeMin: 100 },
  { code: "RCP-055", version: 4, shade: "Bleached White", chemicals: "H₂O₂ 3% · Stabiliser 0.8 g/L · Optical brightener 0.4%", liquorRatio: "1:10", tempC: 98, timeMin: 60 },
  { code: "RCP-132", version: 2, shade: "Mélange Grey", chemicals: "Pre-dyed fibre blend — no exhaust dyeing", liquorRatio: "—", tempC: 0, timeMin: 0 },
];

export default function DyeingPage() {
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [newBatchOpen, setNewBatchOpen] = useState(false);
  const [recipeQuery, setRecipeQuery] = useState("");
  const dyeBatches = useErp((s) => s.dyeBatches);
  const addDyeBatch = useErp((s) => s.addDyeBatch);
  const push = useToast((s) => s.push);

  const totalWater = dyeBatches.reduce((s, b) => s + b.waterKl, 0);
  const totalSteam = dyeBatches.reduce((s, b) => s + b.steamT, 0);
  const totalChem = dyeBatches.reduce((s, b) => s + b.chemicalCost, 0);
  const inProcess = dyeBatches.filter((b) => b.status === "In Process").length;

  const filteredRecipes = RECIPES.filter((r) =>
    `${r.code} ${r.shade}`.toLowerCase().includes(recipeQuery.toLowerCase())
  );

  return (
    <>
      <PageHeader
        title="Dyeing"
        description="Recipes, batch tracking, shade matching and consumption"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setLibraryOpen(true)}>
              <Beaker className="h-4 w-4" /> Recipe library
            </Button>
            <Button size="sm" onClick={() => setNewBatchOpen(true)}>
              <Plus className="h-4 w-4" /> New dye batch
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Batches Today" value={`${dyeBatches.length}`} icon={Droplets} sub={`${inProcess} in process`} />
        <KpiCard label="Water Used" value={`${totalWater.toFixed(1)} kL`} icon={Droplets} sub="8.0 L/kg fabric avg" tone="info" />
        <KpiCard label="Steam Used" value={`${totalSteam.toFixed(1)} T`} icon={Flame} sub="boiler efficiency 84%" tone="warning" />
        <KpiCard label="Chemical Cost" value={formatINR(totalChem, true)} icon={FlaskConical} sub="today's batches" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dye batches</CardTitle>
          <CardDescription>
            Recipe versions, lab ΔE shade results and reprocessing status per batch. New batches appear at the top.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Batch</TH>
                <TH>Shade</TH>
                <TH>Recipe</TH>
                <TH className="text-right">Fabric (kg)</TH>
                <TH className="text-right">Water (kL)</TH>
                <TH className="text-right">Steam (T)</TH>
                <TH className="text-right">Chemical Cost</TH>
                <TH>Lab Result</TH>
                <TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {dyeBatches.map((b) => (
                <TR key={b.batch}>
                  <TD className="font-semibold text-primary">{b.batch}</TD>
                  <TD className="font-medium">{b.shade}</TD>
                  <TD className="text-muted-foreground">{b.recipe}</TD>
                  <TD className="text-right">{formatNumber(b.fabricKg)}</TD>
                  <TD className="text-right">{b.waterKl}</TD>
                  <TD className="text-right">{b.steamT}</TD>
                  <TD className="text-right">{formatINR(b.chemicalCost, true)}</TD>
                  <TD className={b.labResult.includes("fail") ? "font-semibold text-danger" : "text-success"}>
                    {b.labResult}
                  </TD>
                  <TD><Badge tone={statusTone(b.status)}>{b.status}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Shade matching queue</CardTitle>
            <CardDescription>Spectrophotometer readings vs customer standard.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { shade: "Scarlet 18-1662", customer: "Balaji Knits", dE: 0.9, limit: 1.0 },
              { shade: "Navy 19-3933", customer: "Sri Ganga Fabrics", dE: 0.4, limit: 0.8 },
              { shade: "Charcoal 19-3906", customer: "Kansal Textiles", dE: 2.3, limit: 1.0 },
            ].map((r) => (
              <div key={r.shade} className="flex items-center justify-between rounded-md border p-3">
                <div>
                  <p className="text-xs font-semibold">{r.shade}</p>
                  <p className="text-[11px] text-muted-foreground">{r.customer} · tolerance ΔE ≤ {r.limit}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={r.dE <= r.limit ? "success" : "danger"}>ΔE {r.dE}</Badge>
                  {r.dE <= r.limit ? (
                    <Button size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => push(`${r.shade} approved`, `Shade approved for ${r.customer}; batch released to finishing.`)}>
                      Approve
                    </Button>
                  ) : (
                    <Button variant="danger" size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => push(`${r.shade} sent to reprocess`, "Strip & re-dye work order created; recipe flagged for lab review.", "warning")}>
                      Reprocess
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Reprocessing</CardTitle>
            <CardDescription>Failed batches routed to strip / re-dye with cost capture.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-md border border-danger/30 bg-danger/5 p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">DY-0778 — Charcoal 19-3906</p>
                <Badge tone="danger">ΔE 2.3</Badge>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                Root cause: dye lot substitution (Colourtex batch change). Strip &
                re-dye approved by QA. Added cost {formatINR(31000, true)} · 800 kg.
              </p>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Reprocess rate this month: <span className="font-semibold text-foreground">3.1%</span> (target ≤ 2.5%). CAPA CMP-118 links dye-lot verification at GRN.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Recipe library */}
      {libraryOpen && (
        <Modal
          title="Recipe library"
          description="Versioned dyeing recipes with chemicals, liquor ratio and cycle parameters"
          onClose={() => setLibraryOpen(false)}
          wide
        >
          <Input
            placeholder="Search by code or shade…"
            value={recipeQuery}
            onChange={(e) => setRecipeQuery(e.target.value)}
            className="mb-3"
          />
          <div className="space-y-2">
            {filteredRecipes.map((r) => (
              <div key={r.code} className="rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold">{r.code} <Badge tone="muted">v{r.version}</Badge></p>
                  <span className="text-xs font-semibold">{r.shade}</span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">{r.chemicals}</p>
                {r.tempC > 0 && (
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Liquor {r.liquorRatio} · {r.tempC}°C · {r.timeMin} min
                  </p>
                )}
              </div>
            ))}
            {filteredRecipes.length === 0 && (
              <p className="py-6 text-center text-xs text-muted-foreground">No recipes match “{recipeQuery}”.</p>
            )}
          </div>
        </Modal>
      )}

      {/* New dye batch */}
      {newBatchOpen && (
        <FormModal
          title="New dye batch"
          description="Water, steam and chemical dosing are auto-computed from the recipe and fabric weight."
          submitLabel="Start batch"
          onClose={() => setNewBatchOpen(false)}
          fields={[
            { name: "recipe", label: "Recipe", type: "select", options: RECIPES.filter((r) => r.tempC > 0).map((r) => `${r.code} v${r.version} — ${r.shade}`), required: true },
            { name: "fabric", label: "Fabric weight (kg)", type: "number", required: true, placeholder: "e.g. 1200" },
          ]}
          onSubmit={(v) => {
            const kg = Number(v.fabric);
            if (kg <= 0 || kg > 2000) return "Fabric weight must be 1–2000 kg (machine capacity).";
            const [recipePart, shade] = v.recipe.split(" — ");
            const id = nextId("DY-", useErp.getState().dyeBatches.map((b) => ({ id: b.batch })));
            addDyeBatch({
              batch: id,
              shade,
              recipe: recipePart,
              fabricKg: kg,
              waterKl: +(kg * 0.008).toFixed(1),
              steamT: +(kg * 0.0018).toFixed(1),
              chemicalCost: Math.round(kg * 71),
              status: "In Process",
              labResult: "—",
            });
            push(`${id} started`, `${shade} · ${formatNumber(kg)} kg. Dosing: ${(kg * 0.008).toFixed(1)} kL water, ${(kg * 0.0018).toFixed(1)} T steam, est. chemicals ${formatINR(Math.round(kg * 71), true)}.`);
          }}
        />
      )}
    </>
  );
}
