"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { useToast } from "@/components/ui/toast";
import { useProducts } from "@/stores/products";
import {
  Building2, GitBranch, Factory, Users, BadgeCheck, Cog, Layers,
  CalendarDays, CalendarOff, Landmark, Percent, FileDigit, Banknote,
  Warehouse, Container, Grid3X3, Plus, Package, Hash,
} from "lucide-react";

const MASTERS = [
  { icon: Building2, name: "Company", count: 1, note: "Mehala Carona Textiles Pvt Ltd", records: ["Mehala Carona Textiles Pvt Ltd — CIN U17111TZ2004PTC011048"] },
  { icon: GitBranch, name: "Branches", count: 3, note: "Tiruppur HQ · Erode · Karur", records: ["Tiruppur HQ — GSTIN 33AAACM1234P1ZV", "Erode Branch — GSTIN 33AAACM1234P2ZU", "Karur Branch — GSTIN 33AAACM1234P3ZT"] },
  { icon: Factory, name: "Units", count: 3, note: "Spinning · OE · Doubling", records: ["Unit 1 — Combed Spinning (26,400 spindles)", "Unit 2 — Carded Spinning (14,400 spindles)", "Unit 3 — Open End + Doubling (9,600 spindles + 4 OE)"] },
  { icon: Users, name: "Departments", count: 18, note: "Preparatory → Packing + support", records: ["Blow Room", "Carding", "Draw Frame", "Comber", "Simplex", "Ring Frame", "Auto Coner", "Packing", "Quality Lab", "Engineering", "Stores", "Accounts", "HR", "Sales", "Purchase", "Security", "Dye House", "ETP"] },
  { icon: BadgeCheck, name: "Designations", count: 42, note: "Operator to Chairman", records: ["Operator", "Senior Operator", "Supervisor", "Shift In-charge", "Lab Analyst", "QA Head", "Maintenance Engineer", "Factory Manager", "…34 more"] },
  { icon: Cog, name: "Machines", count: 214, note: "incl. 42 ring frames", records: ["Ring Frames LR-9AX × 42", "Cards DK-903 × 12", "Combers E-86 × 8", "Autoconers X6 × 8", "Draw Frames RSB-D45 × 6", "Open End R-66 × 4", "…full register in Maintenance"] },
  { icon: Layers, name: "Machine Types", count: 23, note: "Blow room to autoconer", records: ["Blow Room Line", "Card", "Draw Frame", "Comber", "Simplex", "Ring Frame", "Open End", "Autoconer", "Doubler", "TFO", "…13 more"] },
  { icon: CalendarDays, name: "Shift Master", count: 4, note: "A / B / C / General", records: ["Shift A — 06:00–14:00", "Shift B — 14:00–22:00", "Shift C — 22:00–06:00", "General — 09:00–17:30"] },
  { icon: CalendarOff, name: "Holiday Master", count: 14, note: "FY 2026-27 calendar", records: ["15 Aug — Independence Day", "14 Sep — Onam", "01 Oct — Ayudha Pooja", "02 Oct — Gandhi Jayanthi", "20 Oct — Deepavali", "…9 more"] },
  { icon: Landmark, name: "Financial Year", count: 2, note: "FY 25-26 closed · FY 26-27 active", records: ["FY 2025-26 — Closed (audited)", "FY 2026-27 — Active"] },
  { icon: Percent, name: "Tax / GST", count: 9, note: "5% yarn · 12/18% others", records: ["GST 5% — Cotton yarn", "GST 12% — Blended yarn (some HSN)", "GST 18% — Dyes, chemicals, spares", "TDS 194Q — Goods purchase", "TDS 194C — Contractors", "…4 more"] },
  { icon: FileDigit, name: "HSN Codes", count: 31, note: "5205, 5206, 5509…", records: ["5205 — Cotton yarn ≥85%", "5206 — Cotton yarn <85%", "5509 — Synthetic staple yarn", "5201 — Raw cotton", "3204 — Reactive dyes", "…26 more"] },
  { icon: Banknote, name: "Bank Accounts", count: 4, note: "HDFC · ICICI · SBI · Axis OD", records: ["HDFC CA-2291 — Current", "ICICI CA-8804 — Current", "SBI CA-5521 — Current/Export", "Axis OD-1104 — OD limit ₹4 Cr"] },
  { icon: Warehouse, name: "Warehouses", count: 7, note: "RM, WIP, FG, Engg, Chem", records: ["RM Godown A", "RM Godown B", "Chem Store", "Engg Store", "Pack Store", "Yarn WH-1", "Yarn WH-2"] },
  { icon: Container, name: "Godowns", count: 12, note: "across 3 units", records: ["U1-G1 … U1-G5 (Unit 1)", "U2-G1 … U2-G4 (Unit 2)", "U3-G1 … U3-G3 (Unit 3)"] },
  { icon: Grid3X3, name: "Rack Locations", count: 486, note: "QR-coded racks", records: ["YW-1/R-01 … YW-1/R-48", "YW-2/R-01 … YW-2/R-36", "RM-A/R-01 … RM-A/R-64", "…QR-labelled, mapped to godowns"] },
];

/** Store-backed masters — live from the products store, used in Production & Sales. */
const STORE_MASTERS = [
  { icon: Package, name: "Products (Yarn)", note: "yarn product types for orders", storeKey: "products" as const },
  { icon: Hash, name: "Yarn Counts", note: "counts (20s, 30s, 40s…)", storeKey: "counts" as const },
];

type StaticMaster = (typeof MASTERS)[number];
type StoreMaster = (typeof STORE_MASTERS)[number];
type AnyMaster = (StaticMaster & { storeKey?: undefined }) | (StoreMaster & { count?: undefined; records?: undefined });

export default function MastersPage() {
  const [openMaster, setOpenMaster] = useState<AnyMaster | null>(null);
  const [extras, setExtras] = useState<Record<string, string[]>>({});
  const [newValue, setNewValue] = useState("");
  const push = useToast((s) => s.push);
  const products = useProducts((s) => s.products);
  const counts = useProducts((s) => s.counts);
  const addProduct = useProducts((s) => s.addProduct);
  const addCount = useProducts((s) => s.addCount);

  const storeRecords = (key: "products" | "counts") => (key === "products" ? products : counts);

  const recordsFor = (m: AnyMaster): string[] =>
    m.storeKey ? storeRecords(m.storeKey) : [...(m.records ?? []), ...(extras[m.name] ?? [])];
  const countFor = (m: AnyMaster): number =>
    m.storeKey ? storeRecords(m.storeKey).length : (m.count ?? 0) + (extras[m.name]?.length ?? 0);

  const addRecord = () => {
    if (!openMaster || !newValue.trim()) return;
    const v = newValue.trim();
    if (openMaster.storeKey) {
      const ok = openMaster.storeKey === "products" ? addProduct(v) : addCount(v);
      if (!ok) { push(`Not added`, `"${v}" already exists in ${openMaster.name}.`, "warning"); return; }
      push(`Added to ${openMaster.name}`, `"${v}" saved — now selectable in Production & Sales order forms.`);
    } else {
      setExtras((s) => ({ ...s, [openMaster.name]: [...(s[openMaster.name] ?? []), v] }));
      push(`Added to ${openMaster.name}`, `"${v}" saved. Available across all modules immediately.`);
    }
    setNewValue("");
  };

  const allMasters: AnyMaster[] = [...STORE_MASTERS, ...MASTERS] as AnyMaster[];

  return (
    <>
      <PageHeader
        title="Master Data"
        description="Single source of truth shared by every module — click any master to view and add records"
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {allMasters.map((m) => (
          <Card
            key={m.name}
            className={`flex cursor-pointer items-center gap-3.5 p-4 transition-colors hover:border-primary/40 ${m.storeKey ? "border-primary/30" : ""}`}
            onClick={() => { setOpenMaster(m); setNewValue(""); }}
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <m.icon className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold">{m.name}</p>
                <Badge tone={m.storeKey ? "default" : "muted"}>{countFor(m)}</Badge>
              </div>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{m.note}</p>
            </div>
          </Card>
        ))}
      </div>

      {openMaster && (
        <Modal
          title={`${openMaster.name} master`}
          description={`${countFor(openMaster)} records · ${openMaster.storeKey ? "used in Production & Sales order forms" : "changes propagate to every module"}`}
          onClose={() => setOpenMaster(null)}
        >
          <div className="max-h-[45vh] space-y-1.5 overflow-y-auto">
            {recordsFor(openMaster).map((r, i) => {
              const isStatic = !openMaster.storeKey && i < (openMaster.records?.length ?? 0);
              return (
                <div key={i} className={`rounded-md px-3 py-2 text-xs ${isStatic ? "bg-muted/60" : "bg-success/10 font-medium"}`}>
                  {r}
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex gap-2">
            <Input
              placeholder={`Add new ${openMaster.name.toLowerCase().replace(/ \(yarn\)| counts|s$/, "")}…`}
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addRecord()}
            />
            <Button onClick={addRecord}><Plus className="h-4 w-4" /> Add</Button>
          </div>
        </Modal>
      )}
    </>
  );
}
