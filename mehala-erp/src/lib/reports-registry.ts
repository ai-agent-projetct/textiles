/**
 * Report registry: every report in the ERP with its columns and a row
 * generator. The Report Center, GST Returns and Auditor Filing modules all
 * export from here, so each report downloads as a real Excel/CSV file.
 * In production the generators become server-side queries (Elasticsearch /
 * Postgres read replicas) behind the same interface.
 */

import type { ExcelColumn } from "./excel";
import {
  complaints, customers, dyeBatches, employees, inventory, ledgerEntries,
  machines, productionOrders, productionStages, purchaseOrders,
  qualityChecks, salesOrders, vendors, workOrders, yarnLots,
} from "./data";

export interface ReportDef {
  id: string;
  name: string;
  category: string;
  columns: ExcelColumn[];
  rows: () => Record<string, unknown>[];
}

const col = (header: string, key: string, width?: number): ExcelColumn => ({ header, key, width });

// Shorthand: build columns from [header, key] pairs.
const cols = (...pairs: [string, string][]) => pairs.map(([h, k]) => col(h, k));

export const REPORTS: ReportDef[] = [
  // ============================================================ Production
  {
    id: "daily-production-summary",
    name: "Daily Production Summary",
    category: "Production",
    columns: cols(["Stage", "stage"], ["Machine", "machine"], ["Input (kg)", "input"], ["Output (kg)", "output"], ["Waste (kg)", "waste"], ["Waste %", "wastePct"], ["Operator", "operator"], ["Supervisor", "supervisor"], ["Shift", "shift"], ["Efficiency %", "eff"], ["Status", "status"]),
    rows: () => productionStages.map((s) => ({ stage: s.stage, machine: s.machine, input: s.inputKg, output: s.outputKg, waste: s.wasteKg, wastePct: s.wastePct, operator: s.operator, supervisor: s.supervisor, shift: s.shift, eff: s.efficiencyPct, status: s.status })),
  },
  {
    id: "count-wise-production",
    name: "Count-wise Production & Contribution",
    category: "Production",
    columns: cols(["Count", "count"], ["Spindles Allotted", "spindles"], ["Production (kg)", "kg"], ["Grams/Spindle/Shift", "gss"], ["Realisation %", "real"], ["Rate ₹/kg", "rate"], ["Cost ₹/kg", "cost"], ["Contribution ₹/kg", "contrib"]),
    rows: () => [
      { count: "20s Combed", spindles: 9600, kg: 4430, gss: 153.8, real: 91.2, rate: 262, cost: 224, contrib: 38 },
      { count: "30s Combed", spindles: 14400, kg: 5166, gss: 119.6, real: 90.4, rate: 292, cost: 246, contrib: 46 },
      { count: "40s Combed", spindles: 12000, kg: 3321, gss: 92.2, real: 89.8, rate: 334, cost: 289, contrib: 45 },
      { count: "24s Carded", spindles: 6000, kg: 2214, gss: 123.0, real: 93.1, rate: 248, cost: 218, contrib: 30 },
      { count: "34s Carded", spindles: 5400, kg: 2029, gss: 125.2, real: 92.6, rate: 268, cost: 236, contrib: 32 },
      { count: "2/60s Doubled", spindles: 3000, kg: 1290, gss: 143.3, real: 95.0, rate: 398, cost: 341, contrib: 57 },
    ],
  },
  {
    id: "stage-waste-analysis",
    name: "Stage-wise Waste Analysis",
    category: "Production",
    columns: cols(["Stage", "stage"], ["Waste (kg)", "waste"], ["Waste %", "pct"], ["Std %", "std"], ["Variance %", "varPct"], ["Saleable (kg)", "saleable"], ["Est. Value ₹", "value"]),
    rows: () => productionStages.map((s) => ({ stage: s.stage, waste: s.wasteKg, pct: s.wastePct, std: s.stage === "Comber" ? 16.0 : s.stage === "Carding" ? 5.0 : 2.5, varPct: +(s.wastePct - (s.stage === "Comber" ? 16.0 : s.stage === "Carding" ? 5.0 : 2.5)).toFixed(1), saleable: Math.round(s.wasteKg * 0.8), value: Math.round(s.wasteKg * 0.8 * 62) })),
  },
  {
    id: "yarn-realisation",
    name: "Yarn Realisation (Mixing-wise)",
    category: "Production",
    columns: cols(["Mixing", "mixing"], ["Cotton Issued (kg)", "cotton"], ["Yarn Produced (kg)", "yarn"], ["Realisation %", "real"], ["Target %", "target"], ["Variance %", "varPct"], ["Waste Value Recovered ₹", "recov"]),
    rows: () => [
      { mixing: "MX-118 (Shankar-6)", cotton: 48200, yarn: 43520, real: 90.3, target: 90.5, varPct: -0.2, recov: 182400 },
      { mixing: "MX-117 (Shankar-6 + MCU-5)", cotton: 51600, yarn: 46850, real: 90.8, target: 90.5, varPct: 0.3, recov: 194100 },
      { mixing: "MX-116 (MCU-5)", cotton: 44900, yarn: 40140, real: 89.4, target: 90.0, varPct: -0.6, recov: 168800 },
      { mixing: "MX-115 (Cotton/Poly 60:40)", cotton: 38400, yarn: 36020, real: 93.8, target: 93.5, varPct: 0.3, recov: 96200 },
    ],
  },
  {
    id: "mixing-laydown",
    name: "Mixing / Bale Laydown Register",
    category: "Production",
    columns: cols(["Mixing", "mixing"], ["Bale Lot", "lot"], ["Station", "station"], ["Bales", "bales"], ["Weight (kg)", "kg"], ["Mic", "mic"], ["Staple (mm)", "staple"], ["Strength (g/tex)", "str"], ["Moisture %", "moist"]),
    rows: () => [
      { mixing: "MX-118", lot: "GCT-2611 (Shankar-6)", station: 1, bales: 18, kg: 3060, mic: 3.9, staple: 29.5, str: 28.4, moist: 7.8 },
      { mixing: "MX-118", lot: "GCT-2598 (Shankar-6)", station: 2, bales: 16, kg: 2720, mic: 4.1, staple: 29.1, str: 27.9, moist: 7.6 },
      { mixing: "MX-118", lot: "GCT-2587 (Shankar-6)", station: 3, bales: 14, kg: 2380, mic: 4.0, staple: 29.8, str: 28.8, moist: 8.0 },
      { mixing: "MX-118", lot: "RCT-0441 (MCU-5)", station: 4, bales: 8, kg: 1360, mic: 3.7, staple: 30.2, str: 29.6, moist: 7.4 },
      { mixing: "MX-117", lot: "GCT-2575 (Shankar-6)", station: 1, bales: 20, kg: 3400, mic: 4.2, staple: 28.9, str: 27.5, moist: 7.9 },
      { mixing: "MX-117", lot: "RCT-0438 (MCU-5)", station: 2, bales: 12, kg: 2040, mic: 3.8, staple: 30.0, str: 29.2, moist: 7.5 },
    ],
  },
  {
    id: "doff-register",
    name: "Doff Register (Ring Frame)",
    category: "Production",
    columns: cols(["Doff No", "doff"], ["Frame", "frame"], ["Count", "count"], ["Doff Time", "time"], ["Weight (kg)", "kg"], ["Bobbins", "bobbins"], ["Operator", "operator"], ["Shift", "shift"]),
    rows: () => [
      { doff: "D-8841", frame: "RF-03", count: "30s Combed", time: "06:48", kg: 62.4, bobbins: 1200, operator: "R. Muthukumar", shift: "A" },
      { doff: "D-8842", frame: "RF-07", count: "30s Combed", time: "07:12", kg: 61.8, bobbins: 1200, operator: "S. Velan", shift: "A" },
      { doff: "D-8843", frame: "RF-21", count: "40s Combed", time: "07:36", kg: 48.2, bobbins: 1200, operator: "K. Mani", shift: "A" },
      { doff: "D-8844", frame: "RF-22", count: "40s Combed", time: "08:04", kg: 47.9, bobbins: 1200, operator: "K. Mani", shift: "A" },
      { doff: "D-8845", frame: "RF-11", count: "20s Combed", time: "08:22", kg: 78.6, bobbins: 1200, operator: "P. Raja", shift: "A" },
      { doff: "D-8846", frame: "RF-03", count: "30s Combed", time: "09:31", kg: 62.1, bobbins: 1200, operator: "R. Muthukumar", shift: "A" },
    ],
  },
  {
    id: "shift-efficiency",
    name: "Shift Efficiency by Section",
    category: "Production",
    columns: cols(["Section", "section"], ["Shift A %", "a"], ["Shift B %", "b"], ["Shift C %", "c"], ["Day Avg %", "avg"]),
    rows: () => [
      { section: "Blow Room", a: 95, b: 93, c: 91, avg: 93.0 },
      { section: "Carding", a: 93, b: 92, c: 90, avg: 91.7 },
      { section: "Comber", a: 91, b: 90, c: 88, avg: 89.7 },
      { section: "Ring Frame", a: 94, b: 92, c: 91, avg: 92.3 },
      { section: "Auto Coner", a: 90, b: 89, c: 87, avg: 88.7 },
    ],
  },
  {
    id: "machine-wise-output",
    name: "Machine-wise Output",
    category: "Production",
    columns: cols(["Machine", "machine"], ["Type", "type"], ["Location", "location"], ["OEE %", "oee"], ["Health", "health"], ["Status", "status"]),
    rows: () => machines.map((m) => ({ machine: m.name, type: m.type, location: m.location, oee: m.oee || "—", health: m.healthScore, status: m.status })),
  },
  {
    id: "production-loss-downtime",
    name: "Production Loss & Downtime",
    category: "Production",
    columns: cols(["Machine", "machine"], ["Reason", "reason"], ["Downtime (hrs)", "hrs"], ["Est. Loss (kg)", "kg"], ["Shift", "shift"]),
    rows: () => [
      { machine: "RF-14", reason: "Spindle drive failure (breakdown)", hrs: 4.5, kg: 168, shift: "A" },
      { machine: "CB-05", reason: "Preventive maintenance (planned)", hrs: 6.0, kg: 310, shift: "A" },
      { machine: "AC-03", reason: "Power dip restart", hrs: 0.4, kg: 22, shift: "C" },
      { machine: "CD-07", reason: "Sliver breakage / lap-up", hrs: 0.7, kg: 41, shift: "B" },
    ],
  },
  {
    id: "oee-trend",
    name: "OEE Trend (8 days)",
    category: "Production",
    columns: cols(["Date", "date"], ["Availability %", "av"], ["Performance %", "pf"], ["Quality %", "q"], ["OEE %", "oee"]),
    rows: () => [
      { date: "09 Jul", av: 92.1, pf: 88.4, q: 96.8, oee: 78.8 }, { date: "10 Jul", av: 93.0, pf: 88.9, q: 96.9, oee: 80.1 },
      { date: "11 Jul", av: 90.2, pf: 87.1, q: 96.5, oee: 75.8 }, { date: "12 Jul", av: 93.4, pf: 89.2, q: 97.0, oee: 80.8 },
      { date: "13 Jul", av: 92.6, pf: 88.1, q: 96.7, oee: 78.9 }, { date: "14 Jul", av: 94.1, pf: 89.6, q: 97.1, oee: 81.9 },
      { date: "15 Jul", av: 92.8, pf: 88.7, q: 96.8, oee: 79.7 }, { date: "16 Jul", av: 91.4, pf: 88.9, q: 96.7, oee: 78.6 },
    ],
  },
  {
    id: "comber-noil",
    name: "Comber Noil Analysis",
    category: "Production",
    columns: cols(["Machine", "machine"], ["Input (kg)", "input"], ["Noil (kg)", "noil"], ["Noil %", "pct"], ["Target %", "target"], ["Sliver CV%", "cv"]),
    rows: () => [
      { machine: "E-86 #1", input: 1580, noil: 258, pct: 16.3, target: 16.0, cv: 3.8 },
      { machine: "E-86 #2", input: 1560, noil: 262, pct: 16.8, target: 16.0, cv: 4.1 },
      { machine: "E-86 #3", input: 1545, noil: 249, pct: 16.1, target: 16.0, cv: 3.7 },
      { machine: "E-86 #4", input: 1552, noil: 251, pct: 16.2, target: 16.0, cv: 3.9 },
      { machine: "E-86 #6", input: 1571, noil: 266, pct: 16.9, target: 16.0, cv: 4.3 },
      { machine: "E-86 #7", input: 1538, noil: 247, pct: 16.1, target: 16.0, cv: 3.8 },
      { machine: "E-86 #8", input: 1554, noil: 517, pct: 16.5, target: 16.0, cv: 4.0 },
    ],
  },

  // ============================================================ Quality
  {
    id: "uster-by-lot",
    name: "Uster Statistics by Lot",
    category: "Quality",
    columns: cols(["Lot", "lot"], ["Count", "count"], ["U %", "u"], ["CV %", "cv"], ["Thin (-50%)", "thin"], ["Thick (+50%)", "thick"], ["Neps (+200%)", "neps"], ["Hairiness", "h"], ["RKM", "rkm"], ["Result", "result"]),
    rows: () => [
      { lot: "L-2291", count: "30s Combed", u: 10.1, cv: 12.8, thin: 2, thick: 28, neps: 42, h: 5.6, rkm: 22.1, result: "Pass" },
      { lot: "L-2290", count: "40s Combed", u: 11.2, cv: 14.1, thin: 6, thick: 41, neps: 68, h: 5.2, rkm: 20.8, result: "Pass" },
      { lot: "L-2289", count: "24s Carded", u: 11.8, cv: 14.9, thin: 9, thick: 66, neps: 104, h: 6.3, rkm: 19.4, result: "Pass" },
      { lot: "L-2288", count: "20s OE", u: 12.4, cv: 15.6, thin: 12, thick: 82, neps: 121, h: 6.8, rkm: 17.2, result: "Pass" },
      { lot: "L-2287", count: "30s Combed", u: 11.6, cv: 14.6, thin: 8, thick: 52, neps: 88, h: 5.9, rkm: 21.0, result: "FAIL — CV%" },
      { lot: "L-2286", count: "2/60s Doubled", u: 9.4, cv: 11.9, thin: 1, thick: 19, neps: 30, h: 4.9, rkm: 24.6, result: "Pass" },
    ],
  },
  {
    id: "first-pass-yield",
    name: "First Pass Yield",
    category: "Quality",
    columns: cols(["Month", "month"], ["Lots Inspected", "inspected"], ["Passed", "passed"], ["FPY %", "fpy"]),
    rows: () => [
      { month: "Feb 2026", inspected: 118, passed: 112, fpy: 94.9 }, { month: "Mar 2026", inspected: 126, passed: 121, fpy: 96.0 },
      { month: "Apr 2026", inspected: 121, passed: 116, fpy: 95.9 }, { month: "May 2026", inspected: 124, passed: 120, fpy: 96.8 },
      { month: "Jun 2026", inspected: 129, passed: 125, fpy: 96.9 }, { month: "Jul 2026 (MTD)", inspected: 63, passed: 61, fpy: 96.8 },
    ],
  },
  {
    id: "complaints-capa",
    name: "Complaint & CAPA Register",
    category: "Quality",
    columns: cols(["ID", "id"], ["Customer", "customer"], ["Issue", "issue"], ["Lot", "lot"], ["Date", "date"], ["Status", "status"]),
    rows: () => complaints.map((c) => ({ ...c })),
  },
  {
    id: "incoming-inspection",
    name: "Incoming Inspection Log",
    category: "Quality",
    columns: cols(["ID", "id"], ["Type", "type"], ["Item", "item"], ["Parameter", "parameter"], ["Result", "result"], ["Standard", "standard"], ["Inspector", "inspector"], ["Status", "status"]),
    rows: () => qualityChecks.map((q) => ({ ...q })),
  },
  {
    id: "shade-matching-history",
    name: "Shade Matching History",
    category: "Quality",
    columns: cols(["Batch", "batch"], ["Shade", "shade"], ["Recipe", "recipe"], ["ΔE", "dE"], ["Status", "status"]),
    rows: () => dyeBatches.map((b) => ({ batch: b.batch, shade: b.shade, recipe: b.recipe, dE: b.labResult, status: b.status })),
  },
  {
    id: "lab-certificates",
    name: "Quality Certificates Issued",
    category: "Quality",
    columns: cols(["Cert No", "cert"], ["Lot", "lot"], ["Customer", "customer"], ["Parameters", "params"], ["Issued On", "date"]),
    rows: () => [
      { cert: "QC-CERT-0912", lot: "L-2286", customer: "Meenakshi Mills", params: "Uster, RKM, Moisture", date: "2026-07-11" },
      { cert: "QC-CERT-0911", lot: "L-2288", customer: "Ravenna SpA", params: "Uster, RKM, Moisture, Shade", date: "2026-07-09" },
      { cert: "QC-CERT-0910", lot: "L-2284", customer: "Sri Ganga Fabrics", params: "Uster, RKM", date: "2026-07-05" },
    ],
  },

  // ============================================================ Inventory
  {
    id: "stock-valuation",
    name: "Stock Valuation (FIFO)",
    category: "Inventory",
    columns: cols(["Code", "code"], ["Item", "name"], ["Category", "category"], ["Qty", "qty"], ["UoM", "uom"], ["Value ₹", "value"], ["Warehouse", "warehouse"], ["Status", "status"]),
    rows: () => inventory.map((i) => ({ ...i })),
  },
  {
    id: "reorder-alerts",
    name: "Reorder Alert List",
    category: "Inventory",
    columns: cols(["Code", "code"], ["Item", "name"], ["Qty", "qty"], ["Reorder Level", "reorderLevel"], ["Shortfall", "short"], ["Suggested PO Qty", "po"]),
    rows: () => inventory.filter((i) => i.qty <= i.reorderLevel).map((i) => ({ code: i.code, name: i.name, qty: i.qty, reorderLevel: i.reorderLevel, short: i.reorderLevel - i.qty, po: Math.max(0, Math.round((i.reorderLevel - i.qty) * 1.5)) })),
  },
  {
    id: "slow-moving-stock",
    name: "Slow / Non-moving Stock",
    category: "Inventory",
    columns: cols(["Code", "code"], ["Item", "item"], ["Last Movement", "last"], ["Idle Days", "days"], ["Qty", "qty"], ["Value ₹", "value"]),
    rows: () => [
      { code: "SP-LOOM-114", item: "Shuttle loom picker (legacy)", last: "2025-11-04", days: 254, qty: 240, value: 86400 },
      { code: "CH-DYE-031", item: "Vat dye — Olive (discontinued shade)", last: "2026-01-19", days: 178, qty: 55, value: 148500 },
      { code: "PK-CTN-009", item: "Old-brand carton 55×35", last: "2026-03-02", days: 136, qty: 3100, value: 189100 },
      { code: "LUB-GRS-002", item: "Grease EP-1 (superseded)", last: "2026-04-15", days: 92, qty: 66, value: 25080 },
    ],
  },
  {
    id: "stock-ageing",
    name: "Stock Ageing",
    category: "Inventory",
    columns: cols(["Item", "item"], ["0–30 d", "b1"], ["31–60 d", "b2"], ["61–90 d", "b3"], ["> 90 d", "b4"], ["Total Qty", "total"]),
    rows: () => [
      { item: "Cotton — Shankar-6 (bales)", b1: 720, b2: 380, b3: 140, b4: 0, total: 1240 },
      { item: "Cotton — MCU-5 (bales)", b1: 110, b2: 120, b3: 80, b4: 0, total: 310 },
      { item: "PSF 1.2D (MT)", b1: 60, b2: 36, b3: 0, b4: 0, total: 96 },
      { item: "30s Combed FG (kg)", b1: 36200, b2: 6400, b3: 0, b4: 0, total: 42600 },
      { item: "Reactive Dyes (kg)", b1: 310, b2: 120, b3: 40, b4: 10, total: 480 },
    ],
  },
  {
    id: "godown-stock",
    name: "Godown-wise Stock",
    category: "Inventory",
    columns: cols(["Godown", "godown"], ["Item", "item"], ["Qty", "qty"], ["UoM", "uom"], ["Racks Used", "racks"]),
    rows: () => [
      { godown: "RM Godown A", item: "Cotton — Shankar-6", qty: 1240, uom: "Bales", racks: 31 },
      { godown: "RM Godown A", item: "Cotton — MCU-5", qty: 310, uom: "Bales", racks: 8 },
      { godown: "RM Godown B", item: "PSF 1.2D / Viscose 1.5D", qty: 118, uom: "MT", racks: 12 },
      { godown: "Yarn WH-1", item: "Combed FG cones", qty: 47750, uom: "Kg", racks: 41 },
      { godown: "Yarn WH-2", item: "Carded / OE FG cones", qty: 16400, uom: "Kg", racks: 18 },
      { godown: "Chem Store", item: "Dyes & chemicals", qty: 1830, uom: "Kg", racks: 9 },
      { godown: "Engg Store", item: "Spares & lubricants", qty: 4120, uom: "Nos", racks: 22 },
    ],
  },
  {
    id: "cycle-count-variance",
    name: "Cycle Count Variance",
    category: "Inventory",
    columns: cols(["Date", "date"], ["Item", "item"], ["System Qty", "sys"], ["Counted Qty", "counted"], ["Variance", "varc"], ["Variance %", "pct"], ["Remarks", "remarks"]),
    rows: () => [
      { date: "2026-07-12", item: "Ring Traveller EL1 (box)", sys: 4, counted: 0, varc: -4, pct: -100, remarks: "Issue slips missing — WO usage untracked" },
      { date: "2026-07-12", item: "Export Carton 60×40", sys: 8720, counted: 8600, varc: -120, pct: -1.4, remarks: "Damaged cartons scrapped" },
      { date: "2026-07-05", item: "Spindle Oil VG-22 (ltr)", sys: 615, counted: 620, varc: 5, pct: 0.8, remarks: "OK" },
      { date: "2026-07-05", item: "Cotton MCU-5 (bales)", sys: 310, counted: 310, varc: 0, pct: 0, remarks: "OK" },
    ],
  },
  {
    id: "batch-traceability",
    name: "Batch Traceability (Lot → Bale)",
    category: "Inventory",
    columns: cols(["Yarn Lot", "lot"], ["Batch", "batch"], ["Production Order", "prd"], ["Ring Frames", "frames"], ["Mixing", "mixing"], ["Cotton Lots", "cotton"], ["GRNs", "grn"]),
    rows: () => [
      { lot: "L-2291", batch: "B-0716-A", prd: "PRD-0921", frames: "RF-01…RF-08", mixing: "MX-118", cotton: "GCT-2611, GCT-2598, GCT-2587, RCT-0441", grn: "GRN-3298, GRN-3301" },
      { lot: "L-2290", batch: "B-0715-C", prd: "PRD-0922", frames: "RF-21…RF-26", mixing: "MX-117", cotton: "GCT-2575, RCT-0438", grn: "GRN-3287" },
      { lot: "L-2288", batch: "B-0714-B", prd: "PRD-0919", frames: "OE R-66 #1/#2", mixing: "MX-116", cotton: "RCT-0432, RCT-0429", grn: "GRN-3277" },
    ],
  },

  // ============================================================ Sales
  {
    id: "sales-register",
    name: "Sales Register",
    category: "Sales",
    columns: cols(["Invoice", "inv"], ["Date", "date"], ["Customer", "customer"], ["GSTIN", "gstin"], ["Taxable ₹", "taxable"], ["GST ₹", "gst"], ["Total ₹", "total"], ["Status", "status"]),
    rows: () => [
      { inv: "INV-8845", date: "2026-07-16", customer: "Sri Ganga Fabrics", gstin: "33AABCS4471Q1ZP", taxable: 2452800, gst: 122640, total: 2575440, status: "Unpaid" },
      { inv: "INV-8844", date: "2026-07-16", customer: "Meenakshi Mills", gstin: "33AAACM8812K1ZH", taxable: 1194000, gst: 59700, total: 1253700, status: "Unpaid" },
      { inv: "INV-8843", date: "2026-07-15", customer: "Balaji Knits", gstin: "33AABFB6641R1ZC", taxable: 964800, gst: 48240, total: 1013040, status: "Unpaid" },
      { inv: "INV-8842", date: "2026-07-14", customer: "Kansal Textiles", gstin: "03AAACK7719L1ZM", taxable: 1670000, gst: 83500, total: 1753500, status: "Unpaid" },
      { inv: "INV-8841", date: "2026-07-10", customer: "Sri Ganga Fabrics", gstin: "33AABCS4471Q1ZP", taxable: 1752380, gst: 87620, total: 1840000, status: "Paid" },
      { inv: "EXP-0221", date: "2026-07-08", customer: "Ravenna SpA (Export — LUT)", gstin: "—", taxable: 3924000, gst: 0, total: 3924000, status: "Advance received" },
    ],
  },
  {
    id: "customer-outstanding-ageing",
    name: "Customer Outstanding Ageing",
    category: "Sales",
    columns: cols(["Customer", "customer"], ["Total ₹", "total"], ["0–30 d", "b1"], ["31–60 d", "b2"], ["61–90 d", "b3"], ["> 90 d", "b4"], ["Overdue Days", "overdue"]),
    rows: () => customers.map((c) => ({ customer: c.name, total: c.outstanding, b1: Math.round(c.outstanding * 0.55), b2: Math.round(c.outstanding * 0.3), b3: Math.round(c.outstanding * 0.15), b4: 0, overdue: c.overdueDays })),
  },
  {
    id: "dispatch-register",
    name: "Dispatch Register & E-way Bills",
    category: "Sales",
    columns: cols(["Date", "date"], ["SO", "so"], ["Vehicle", "vehicle"], ["Destination", "dest"], ["Qty (kg)", "kg"], ["E-way Bill", "eway"], ["Status", "status"]),
    rows: () => [
      { date: "2026-07-16", so: "SO-1190", vehicle: "TN 39 CQ 4821", dest: "Meenakshi Mills, Madurai", kg: 6000, eway: "331100428867", status: "Dispatched" },
      { date: "2026-07-16", so: "SO-1188", vehicle: "TN 39 BT 1174", dest: "Balaji Knits, Tiruppur", kg: 9000, eway: "331100429102", status: "Loading" },
      { date: "2026-07-16", so: "SO-1192 (part)", vehicle: "TN 66 AD 7719", dest: "Sri Ganga Fabrics, Tiruppur", kg: 8400, eway: "pending", status: "Scheduled" },
      { date: "2026-07-15", so: "SO-1191 (adv)", vehicle: "Container MSKU-77", dest: "Tuticorin Port (Ravenna SpA)", kg: 12000, eway: "331100430011", status: "In transit" },
    ],
  },
  {
    id: "order-book",
    name: "Order Book vs Capacity",
    category: "Sales",
    columns: cols(["SO", "id"], ["Customer", "customer"], ["Product", "product"], ["Qty (kg)", "qtyKg"], ["Rate ₹/kg", "rate"], ["Amount ₹", "amount"], ["Due", "dueDate"], ["Status", "status"]),
    rows: () => salesOrders.map((o) => ({ ...o })),
  },
  {
    id: "price-realisation",
    name: "Price Realisation by Count",
    category: "Sales",
    columns: cols(["Count", "count"], ["Avg Rate ₹/kg", "rate"], ["Cost ₹/kg", "cost"], ["Margin ₹/kg", "margin"], ["Margin %", "pct"], ["MTD Qty (kg)", "qty"]),
    rows: () => [
      { count: "20s Combed", rate: 262, cost: 224, margin: 38, pct: 14.5, qty: 48200 },
      { count: "30s Combed", rate: 292, cost: 246, margin: 46, pct: 15.8, qty: 61400 },
      { count: "40s Combed", rate: 334, cost: 289, margin: 45, pct: 13.5, qty: 38900 },
      { count: "24s Carded", rate: 248, cost: 218, margin: 30, pct: 12.1, qty: 26300 },
      { count: "2/60s Doubled", rate: 398, cost: 341, margin: 57, pct: 14.3, qty: 14800 },
    ],
  },
  {
    id: "credit-utilisation",
    name: "Credit Limit Utilisation",
    category: "Sales",
    columns: cols(["Customer", "name"], ["City", "city"], ["Credit Limit ₹", "creditLimit"], ["Outstanding ₹", "outstanding"], ["Utilisation %", "util"], ["Credit Days", "creditDays"], ["Overdue Days", "overdueDays"]),
    rows: () => customers.map((c) => ({ ...c, util: Math.round((c.outstanding / c.creditLimit) * 100) })),
  },
  {
    id: "payment-followup",
    name: "Payment Follow-up List",
    category: "Sales",
    columns: cols(["Customer", "customer"], ["Invoice", "inv"], ["Amount ₹", "amt"], ["Due Date", "due"], ["Overdue Days", "days"], ["Last Action", "action"], ["Next Step", "next"]),
    rows: () => [
      { customer: "Kansal Textiles", inv: "INV-8802", amt: 5400000, due: "2026-07-04", days: 12, action: "WhatsApp + Email 16 Jul", next: "Sales Manager call 18 Jul" },
      { customer: "Balaji Knits", inv: "INV-8760", amt: 1470000, due: "2026-06-15", days: 31, action: "Escalated to SM call", next: "Credit hold if unpaid by 20 Jul" },
      { customer: "Balaji Knits", inv: "INV-8788", amt: 3080000, due: "2026-07-10", days: 6, action: "Auto reminder T+7", next: "Firm reminder 23 Jul" },
    ],
  },

  // ============================================================ Purchase
  {
    id: "purchase-register",
    name: "Purchase Register",
    category: "Purchase",
    columns: cols(["PO", "id"], ["Vendor", "vendor"], ["Items", "items"], ["Amount ₹", "amount"], ["PO Date", "date"], ["Delivery", "delivery"], ["Status", "status"]),
    rows: () => purchaseOrders.map((p) => ({ ...p })),
  },
  {
    id: "vendor-payables-ageing",
    name: "Vendor Payables Ageing",
    category: "Purchase",
    columns: cols(["Vendor", "vendor"], ["Total ₹", "total"], ["0–30 d", "b1"], ["31–60 d", "b2"], ["> 60 d", "b3"], ["Credit Days", "days"]),
    rows: () => vendors.map((v) => ({ vendor: v.name, total: v.outstanding, b1: Math.round(v.outstanding * 0.6), b2: Math.round(v.outstanding * 0.3), b3: Math.round(v.outstanding * 0.1), days: 45 })),
  },
  {
    id: "grn-po-variance",
    name: "GRN vs PO Variance",
    category: "Purchase",
    columns: cols(["GRN", "grn"], ["PO", "po"], ["Item", "item"], ["PO Qty", "poQty"], ["Received", "rcvd"], ["Short/Excess", "varc"], ["QC", "qc"]),
    rows: () => [
      { grn: "GRN-3315", po: "PO-2213", item: "Reactive dyes assortment", poQty: 800, rcvd: 520, varc: -280, qc: "Passed" },
      { grn: "GRN-3312", po: "PO-2210", item: "Cotton Shankar-6 (bales)", poQty: 350, rcvd: 350, varc: 0, qc: "Passed" },
      { grn: "GRN-3308", po: "PO-2208", item: "Reactive Dye — Navy (kg)", poQty: 500, rcvd: 480, varc: -20, qc: "Passed" },
      { grn: "GRN-3305", po: "PO-2212", item: "Spindle bearings (nos)", poQty: 600, rcvd: 600, varc: 0, qc: "Passed" },
    ],
  },
  {
    id: "cotton-procurement",
    name: "Cotton Procurement & Rate Trend",
    category: "Purchase",
    columns: cols(["Month", "month"], ["Variety", "variety"], ["Bales", "bales"], ["Avg Rate ₹/candy", "rate"], ["Value ₹", "value"]),
    rows: () => [
      { month: "Mar 2026", variety: "Shankar-6", bales: 1450, rate: 61200, value: 31240000 },
      { month: "Apr 2026", variety: "Shankar-6", bales: 1280, rate: 61900, value: 27920000 },
      { month: "May 2026", variety: "Shankar-6 / MCU-5", bales: 1520, rate: 62400, value: 33430000 },
      { month: "Jun 2026", variety: "Shankar-6 / MCU-5", bales: 1380, rate: 63100, value: 30690000 },
      { month: "Jul 2026 (MTD)", variety: "Shankar-6", bales: 640, rate: 63800, value: 14380000 },
    ],
  },
  {
    id: "vendor-rating",
    name: "Vendor Rating Scorecard",
    category: "Purchase",
    columns: cols(["Vendor", "name"], ["Category", "category"], ["Rating", "rating"], ["GSTIN", "gstin"], ["Outstanding ₹", "outstanding"], ["Status", "status"]),
    rows: () => vendors.map((v) => ({ ...v })),
  },

  // ============================================================ Finance
  {
    id: "trial-balance",
    name: "Trial Balance",
    category: "Finance",
    columns: cols(["Account", "account"], ["Group", "group"], ["Opening ₹", "opening"], ["Debit ₹", "debit"], ["Credit ₹", "credit"], ["Closing ₹", "closing"]),
    rows: () => [
      { account: "Share Capital", group: "Equity", opening: -120000000, debit: 0, credit: 0, closing: -120000000 },
      { account: "Reserves & Surplus", group: "Equity", opening: -186400000, debit: 0, credit: 41310000, closing: -227710000 },
      { account: "Axis OD-1104", group: "Loans", opening: -9800000, debit: 41200000, credit: 43900000, closing: -12500000 },
      { account: "Plant & Machinery", group: "Fixed Assets", opening: 412600000, debit: 8400000, credit: 8560000, closing: 412440000 },
      { account: "Sundry Debtors", group: "Current Assets", opening: 29800000, debit: 486000000, credit: 483050000, closing: 32750000 },
      { account: "Sundry Creditors", group: "Current Liabilities", opening: -16900000, debit: 312400000, credit: 313900000, closing: -18400000 },
      { account: "Inventories", group: "Current Assets", opening: 78300000, debit: 292800000, credit: 286600000, closing: 84500000 },
      { account: "Cash & Bank", group: "Current Assets", opening: 18200000, debit: 512800000, credit: 509600000, closing: 21400000 },
      { account: "Sales — Yarn", group: "Income", opening: 0, debit: 0, credit: 486000000, closing: -486000000 },
      { account: "Raw Material Consumed", group: "Expenses", opening: 0, debit: 262440000, credit: 0, closing: 262440000 },
      { account: "Power & Fuel", group: "Expenses", opening: 0, debit: 43740000, credit: 0, closing: 43740000 },
      { account: "Employee Cost", group: "Expenses", opening: 0, debit: 77760000, credit: 0, closing: 77760000 },
    ],
  },
  {
    id: "profit-loss",
    name: "Profit & Loss (FYTD)",
    category: "Finance",
    columns: cols(["Particulars", "p"], ["Amount ₹", "amt"], ["% of Revenue", "pct"]),
    rows: () => [
      { p: "Revenue from operations", amt: 486000000, pct: 100.0 },
      { p: "Raw material consumed", amt: -262440000, pct: -54.0 },
      { p: "Power & fuel", amt: -43740000, pct: -9.0 },
      { p: "Employee benefit expense", amt: -77760000, pct: -16.0 },
      { p: "Other expenses", amt: -34020000, pct: -7.0 },
      { p: "EBITDA", amt: 68040000, pct: 14.0 },
      { p: "Depreciation", amt: -17010000, pct: -3.5 },
      { p: "Finance cost", amt: -9720000, pct: -2.0 },
      { p: "Profit before tax", amt: 41310000, pct: 8.5 },
    ],
  },
  {
    id: "balance-sheet",
    name: "Balance Sheet (Summary)",
    category: "Finance",
    columns: cols(["Particulars", "p"], ["As at 16 Jul 2026 ₹", "now"], ["As at 31 Mar 2026 ₹", "prev"]),
    rows: () => [
      { p: "Share capital", now: 120000000, prev: 120000000 },
      { p: "Reserves & surplus", now: 227710000, prev: 186400000 },
      { p: "Borrowings (OD + term)", now: 96500000, prev: 102300000 },
      { p: "Trade payables", now: 18400000, prev: 16900000 },
      { p: "TOTAL EQUITY & LIABILITIES", now: 462610000, prev: 425600000 },
      { p: "Net fixed assets", now: 323800000, prev: 329200000 },
      { p: "Inventories", now: 84500000, prev: 78300000 },
      { p: "Trade receivables", now: 32750000, prev: 29800000 },
      { p: "Cash & bank", now: 21560000, prev: -11700000 },
      { p: "TOTAL ASSETS", now: 462610000, prev: 425600000 },
    ],
  },
  {
    id: "cash-flow",
    name: "Cash Flow Statement",
    category: "Finance",
    columns: cols(["Particulars", "p"], ["FYTD ₹", "amt"]),
    rows: () => [
      { p: "Profit before tax", amt: 41310000 },
      { p: "Add: Depreciation & finance cost", amt: 26730000 },
      { p: "Working capital changes", amt: -8850000 },
      { p: "Cash from operations", amt: 59190000 },
      { p: "Capex (card wire, compressor overhaul)", amt: -8400000 },
      { p: "Cash from investing", amt: -8400000 },
      { p: "OD movement & interest paid", amt: -17530000 },
      { p: "Cash from financing", amt: -17530000 },
      { p: "Net increase in cash", amt: 33260000 },
    ],
  },
  {
    id: "day-book",
    name: "Day Book (Vouchers)",
    category: "Finance",
    columns: cols(["Date", "date"], ["Voucher", "voucher"], ["Type", "type"], ["Account", "account"], ["Narration", "narration"], ["Debit ₹", "debit"], ["Credit ₹", "credit"]),
    rows: () => ledgerEntries.map((l) => ({ ...l })),
  },
  {
    id: "tds-register",
    name: "TDS Register",
    category: "Finance",
    columns: cols(["Section", "section"], ["Deductee", "deductee"], ["PAN", "pan"], ["Payment ₹", "payment"], ["TDS ₹", "tds"], ["Deposited On", "deposited"], ["Challan", "challan"]),
    rows: () => [
      { section: "194Q", deductee: "Guntur Cotton Traders", pan: "AABCG1234F", payment: 9200000, tds: 9200, deposited: "2026-07-07", challan: "CIN-8841022" },
      { section: "194C", deductee: "Sri Murugan Transport", pan: "ABCFS8899Q", payment: 640000, tds: 12800, deposited: "2026-07-07", challan: "CIN-8841023" },
      { section: "194J", deductee: "KPMG (Audit fee adv.)", pan: "AAAFK4488L", payment: 500000, tds: 50000, deposited: "2026-07-07", challan: "CIN-8841024" },
      { section: "192", deductee: "Salaries (monthly)", pan: "—", payment: 38546000, tds: 1156380, deposited: "2026-07-07", challan: "CIN-8841025" },
    ],
  },
  {
    id: "bank-reconciliation",
    name: "Bank Reconciliation",
    category: "Finance",
    columns: cols(["Bank", "bank"], ["Balance as per Books ₹", "books"], ["Balance as per Bank ₹", "bank_bal"], ["Unpresented Cheques ₹", "unpresented"], ["Uncredited Deposits ₹", "uncredited"], ["Difference ₹", "diff"]),
    rows: () => [
      { bank: "HDFC CA-2291", books: 9800000, bank_bal: 10250000, unpresented: 620000, uncredited: 170000, diff: 0 },
      { bank: "ICICI CA-8804", books: 6400000, bank_bal: 6400000, unpresented: 0, uncredited: 0, diff: 0 },
      { bank: "SBI CA-5521", books: 4100000, bank_bal: 3980000, unpresented: 0, uncredited: 120000, diff: 0 },
      { bank: "Axis OD-1104", books: -12500000, bank_bal: -12440000, unpresented: 60000, uncredited: 0, diff: 0 },
    ],
  },
  {
    id: "cost-centre-pl",
    name: "Cost Centre P&L",
    category: "Finance",
    columns: cols(["Cost Centre", "cc"], ["Revenue ₹", "rev"], ["Direct Cost ₹", "cost"], ["Allocated Overhead ₹", "oh"], ["Contribution ₹", "contrib"], ["Margin %", "pct"]),
    rows: () => [
      { cc: "Unit 1 — Spinning (Combed)", rev: 296500000, cost: 231300000, oh: 26700000, contrib: 38500000, pct: 13.0 },
      { cc: "Unit 2 — Spinning (Carded)", rev: 121500000, cost: 97200000, oh: 12150000, contrib: 12150000, pct: 10.0 },
      { cc: "Unit 3 — Open End + Doubling", rev: 68000000, cost: 52400000, oh: 6800000, contrib: 8800000, pct: 12.9 },
    ],
  },
  {
    id: "budget-vs-actual",
    name: "Budget vs Actual",
    category: "Finance",
    columns: cols(["Head", "head"], ["Budget FYTD ₹", "budget"], ["Actual FYTD ₹", "actual"], ["Variance ₹", "varc"], ["Variance %", "pct"]),
    rows: () => [
      { head: "Revenue", budget: 468000000, actual: 486000000, varc: 18000000, pct: 3.8 },
      { head: "Raw material", budget: 253000000, actual: 262440000, varc: -9440000, pct: -3.7 },
      { head: "Power & fuel", budget: 46800000, actual: 43740000, varc: 3060000, pct: 6.5 },
      { head: "Employee cost", budget: 79600000, actual: 77760000, varc: 1840000, pct: 2.3 },
      { head: "Maintenance", budget: 9400000, actual: 10120000, varc: -720000, pct: -7.7 },
      { head: "Capex", budget: 12000000, actual: 8400000, varc: 3600000, pct: 30.0 },
    ],
  },

  // ============================================================ GST
  {
    id: "gstr1-b2b",
    name: "GSTR-1 — B2B Invoices",
    category: "GST",
    columns: cols(["GSTIN of Recipient", "gstin"], ["Receiver Name", "name"], ["Invoice No", "inv"], ["Invoice Date", "date"], ["Invoice Value ₹", "value"], ["Place of Supply", "pos"], ["Rate %", "rate"], ["Taxable Value ₹", "taxable"], ["IGST ₹", "igst"], ["CGST ₹", "cgst"], ["SGST ₹", "sgst"]),
    rows: () => [
      { gstin: "33AABCS4471Q1ZP", name: "Sri Ganga Fabrics", inv: "INV-8841", date: "10-07-2026", value: 1840000, pos: "33-Tamil Nadu", rate: 5, taxable: 1752380, igst: 0, cgst: 43810, sgst: 43810 },
      { gstin: "33AABCS4471Q1ZP", name: "Sri Ganga Fabrics", inv: "INV-8845", date: "16-07-2026", value: 2575440, pos: "33-Tamil Nadu", rate: 5, taxable: 2452800, igst: 0, cgst: 61320, sgst: 61320 },
      { gstin: "33AAACM8812K1ZH", name: "Meenakshi Mills", inv: "INV-8844", date: "16-07-2026", value: 1253700, pos: "33-Tamil Nadu", rate: 5, taxable: 1194000, igst: 0, cgst: 29850, sgst: 29850 },
      { gstin: "33AABFB6641R1ZC", name: "Balaji Knits", inv: "INV-8843", date: "15-07-2026", value: 1013040, pos: "33-Tamil Nadu", rate: 5, taxable: 964800, igst: 0, cgst: 24120, sgst: 24120 },
      { gstin: "03AAACK7719L1ZM", name: "Kansal Textiles", inv: "INV-8842", date: "14-07-2026", value: 1753500, pos: "03-Punjab", rate: 5, taxable: 1670000, igst: 83500, cgst: 0, sgst: 0 },
    ],
  },
  {
    id: "gstr1-hsn",
    name: "GSTR-1 — HSN Summary",
    category: "GST",
    columns: cols(["HSN", "hsn"], ["Description", "desc"], ["UQC", "uqc"], ["Total Qty", "qty"], ["Taxable Value ₹", "taxable"], ["IGST ₹", "igst"], ["CGST ₹", "cgst"], ["SGST ₹", "sgst"]),
    rows: () => [
      { hsn: "52051200", desc: "Cotton yarn >85%, combed, 14–43 Nm", uqc: "KGS", qty: 84600, taxable: 24710000, igst: 83500, cgst: 578930, sgst: 578930 },
      { hsn: "52052300", desc: "Cotton yarn >85%, carded, 43–52 Nm", uqc: "KGS", qty: 26300, taxable: 6522400, igst: 0, cgst: 163060, sgst: 163060 },
      { hsn: "52054700", desc: "Cotton yarn, multiple/folded", uqc: "KGS", qty: 14800, taxable: 5890400, igst: 0, cgst: 147260, sgst: 147260 },
      { hsn: "55092100", desc: "PSF blended yarn", uqc: "KGS", qty: 9200, taxable: 2097600, igst: 0, cgst: 125856, sgst: 125856 },
    ],
  },
  {
    id: "gstr3b-summary",
    name: "GSTR-3B — Summary",
    category: "GST",
    columns: cols(["Table", "table"], ["Description", "desc"], ["Taxable Value ₹", "taxable"], ["IGST ₹", "igst"], ["CGST ₹", "cgst"], ["SGST ₹", "sgst"]),
    rows: () => [
      { table: "3.1(a)", desc: "Outward taxable supplies", taxable: 39220400, igst: 83500, cgst: 1015106, sgst: 1015106 },
      { table: "3.1(b)", desc: "Zero-rated (export under LUT)", taxable: 3924000, igst: 0, cgst: 0, sgst: 0 },
      { table: "4(A)(5)", desc: "ITC — inputs (cotton, dyes, stores)", taxable: 28460000, igst: 322000, cgst: 611500, sgst: 611500 },
      { table: "4(A)(3)", desc: "ITC — capital goods", taxable: 840000, igst: 0, cgst: 75600, sgst: 75600 },
      { table: "5.1", desc: "Net tax payable (cash)", taxable: 0, igst: 0, cgst: 328006, sgst: 328006 },
    ],
  },
  {
    id: "gstr2b-itc-recon",
    name: "GSTR-2B — ITC Reconciliation",
    category: "GST",
    columns: cols(["Supplier GSTIN", "gstin"], ["Supplier", "name"], ["Invoice", "inv"], ["Invoice Value ₹", "value"], ["ITC as per 2B ₹", "itc2b"], ["ITC as per Books ₹", "books"], ["Difference ₹", "diff"], ["Status", "status"]),
    rows: () => [
      { gstin: "37AABCG1234F1Z5", name: "Guntur Cotton Traders", inv: "GCT/2026/1182", value: 9660000, itc2b: 460000, books: 460000, diff: 0, status: "Matched" },
      { gstin: "27AAACR5055K1Z7", name: "Reliance Polymers", inv: "RP/26-27/4471", value: 4256000, itc2b: 456000, books: 456000, diff: 0, status: "Matched" },
      { gstin: "24AAACC7745B1ZQ", name: "Colourtex Industries", inv: "CTX/1108", value: 2265600, itc2b: 345600, books: 345600, diff: 0, status: "Matched" },
      { gstin: "33AAACL0087M1ZK", name: "Lakshmi Card Clothing", inv: "LCC/886", value: 755200, itc2b: 0, books: 115200, diff: 115200, status: "Not in 2B — vendor yet to file" },
      { gstin: "33ABCFS8899Q1ZW", name: "Sri Murugan Transport", inv: "SMT/224", value: 366080, itc2b: 56080, books: 0, diff: -56080, status: "In 2B, not booked — RCM check" },
    ],
  },
  {
    id: "einvoice-register",
    name: "E-invoice (IRN) Register",
    category: "GST",
    columns: cols(["Invoice", "inv"], ["Date", "date"], ["Customer", "customer"], ["IRN", "irn"], ["Ack No", "ack"], ["Status", "status"]),
    rows: () => [
      { inv: "INV-8845", date: "16-07-2026", customer: "Sri Ganga Fabrics", irn: "a4f9…c221", ack: "132416789012", status: "Generated" },
      { inv: "INV-8844", date: "16-07-2026", customer: "Meenakshi Mills", irn: "b7e2…9a10", ack: "132416789044", status: "Generated" },
      { inv: "INV-8843", date: "15-07-2026", customer: "Balaji Knits", irn: "c1d8…4b77", ack: "132416788811", status: "Generated" },
      { inv: "INV-8842", date: "14-07-2026", customer: "Kansal Textiles", irn: "d9a1…e402", ack: "132416788790", status: "Generated" },
      { inv: "EXP-0221", date: "08-07-2026", customer: "Ravenna SpA", irn: "—", ack: "—", status: "Export — LUT, shipping bill filed" },
    ],
  },
  {
    id: "eway-register",
    name: "E-way Bill Register",
    category: "GST",
    columns: cols(["EWB No", "ewb"], ["Date", "date"], ["Invoice", "inv"], ["Vehicle", "vehicle"], ["From", "from"], ["To", "to"], ["Distance (km)", "km"], ["Valid Till", "valid"], ["Status", "status"]),
    rows: () => [
      { ewb: "331100428867", date: "16-07-2026", inv: "INV-8844", vehicle: "TN 39 CQ 4821", from: "Tiruppur", to: "Madurai", km: 154, valid: "17-07-2026", status: "Active" },
      { ewb: "331100429102", date: "16-07-2026", inv: "INV-8843", vehicle: "TN 39 BT 1174", from: "Tiruppur", to: "Tiruppur", km: 18, valid: "16-07-2026", status: "Active" },
      { ewb: "331100430011", date: "15-07-2026", inv: "EXP-0221", vehicle: "MSKU-77 (container)", from: "Tiruppur", to: "Tuticorin Port", km: 224, valid: "17-07-2026", status: "In transit" },
      { ewb: "331100428101", date: "14-07-2026", inv: "INV-8842", vehicle: "TN 39 AL 2210", from: "Tiruppur", to: "Ludhiana", km: 2480, valid: "27-07-2026", status: "In transit" },
    ],
  },

  // ============================================================ HR & Payroll
  {
    id: "attendance-muster",
    name: "Attendance Muster (Form 25)",
    category: "HR & Payroll",
    columns: cols(["Emp ID", "id"], ["Name", "name"], ["Designation", "designation"], ["Department", "department"], ["Shift", "shift"], ["Check-in", "checkIn"], ["Status", "attendance"]),
    rows: () => employees.map((e) => ({ ...e })),
  },
  {
    id: "overtime-register",
    name: "Overtime Register",
    category: "HR & Payroll",
    columns: cols(["Emp ID", "id"], ["Name", "name"], ["Department", "dept"], ["OT Hours (MTD)", "hrs"], ["OT Rate ₹/hr", "rate"], ["OT Amount ₹", "amt"]),
    rows: () => [
      { id: "EMP-0412", name: "R. Muthukumar", dept: "Ring Frame", hrs: 18, rate: 198, amt: 3564 },
      { id: "EMP-0234", name: "E. Manoj", dept: "Engineering", hrs: 26, rate: 342, amt: 8892 },
      { id: "EMP-0501", name: "M. Ibrahim", dept: "Stores", hrs: 8, rate: 206, amt: 1648 },
      { id: "EMP-0388", name: "V. Prakash", dept: "Preparatory", hrs: 12, rate: 287, amt: 3444 },
    ],
  },
  {
    id: "payroll-register",
    name: "Payroll Register (Jun 2026)",
    category: "HR & Payroll",
    columns: cols(["Emp ID", "id"], ["Name", "name"], ["Gross ₹", "gross"], ["PF ₹", "pf"], ["ESI ₹", "esi"], ["TDS ₹", "tds"], ["Net Pay ₹", "net"]),
    rows: () => employees.map((e) => {
      const pf = Math.round(e.monthlyGross * 0.07);
      const esi = Math.round(e.monthlyGross * 0.0175);
      const tds = e.monthlyGross > 40000 ? Math.round(e.monthlyGross * 0.03) : 0;
      return { id: e.id, name: e.name, gross: e.monthlyGross, pf, esi, tds, net: e.monthlyGross - pf - esi - tds };
    }),
  },
  {
    id: "pf-esi-contribution",
    name: "PF / ESI Contribution",
    category: "HR & Payroll",
    columns: cols(["Month", "month"], ["PF Wages ₹", "pfWages"], ["EPF (EE 12%) ₹", "epfEe"], ["EPF+EPS (ER) ₹", "epfEr"], ["ESI Wages ₹", "esiWages"], ["ESI (EE 0.75%) ₹", "esiEe"], ["ESI (ER 3.25%) ₹", "esiEr"], ["Filed", "filed"]),
    rows: () => [
      { month: "Apr 2026", pfWages: 21800000, epfEe: 2616000, epfEr: 2834000, esiWages: 19200000, esiEe: 144000, esiEr: 624000, filed: "12 May 2026" },
      { month: "May 2026", pfWages: 22100000, epfEe: 2652000, epfEr: 2873000, esiWages: 19500000, esiEe: 146250, esiEr: 633750, filed: "11 Jun 2026" },
      { month: "Jun 2026", pfWages: 22480000, epfEe: 2697600, epfEr: 2922400, esiWages: 19870000, esiEe: 149025, esiEr: 645775, filed: "12 Jul 2026" },
    ],
  },
  {
    id: "leave-balance",
    name: "Leave Balance",
    category: "HR & Payroll",
    columns: cols(["Emp ID", "id"], ["Name", "name"], ["EL Balance", "el"], ["CL Balance", "cl"], ["SL Balance", "sl"], ["LOP (MTD)", "lop"]),
    rows: () => employees.map((e, i) => ({ id: e.id, name: e.name, el: 12 - (i % 5), cl: 6 - (i % 3), sl: 5 - (i % 2), lop: e.attendance === "Absent" ? 1 : 0 })),
  },
  {
    id: "headcount-attrition",
    name: "Headcount & Attrition",
    category: "HR & Payroll",
    columns: cols(["Month", "month"], ["Opening", "open"], ["Joined", "joined"], ["Exited", "exited"], ["Closing", "close"], ["Attrition %", "attr"]),
    rows: () => [
      { month: "Mar 2026", open: 1288, joined: 14, exited: 9, close: 1293, attr: 0.7 },
      { month: "Apr 2026", open: 1293, joined: 11, exited: 7, close: 1297, attr: 0.5 },
      { month: "May 2026", open: 1297, joined: 9, exited: 5, close: 1301, attr: 0.4 },
      { month: "Jun 2026", open: 1301, joined: 8, exited: 5, close: 1304, attr: 0.4 },
      { month: "Jul 2026 (MTD)", open: 1304, joined: 12, exited: 4, close: 1312, attr: 0.3 },
    ],
  },

  // ============================================================ Machines & Energy
  {
    id: "machine-downtime",
    name: "Machine Downtime Analysis",
    category: "Machines & Energy",
    columns: cols(["WO", "id"], ["Machine", "machine"], ["Type", "type"], ["Issue", "issue"], ["Assignee", "assignee"], ["Cost ₹", "cost"], ["Downtime (hrs)", "downtimeHrs"], ["Status", "status"]),
    rows: () => workOrders.map((w) => ({ ...w })),
  },
  {
    id: "mtbf-mttr",
    name: "MTBF / MTTR by Machine",
    category: "Machines & Energy",
    columns: cols(["Code", "code"], ["Machine", "name"], ["MTBF (hrs)", "mtbfHrs"], ["MTTR (hrs)", "mttrHrs"], ["Health Score", "healthScore"], ["OEE %", "oee"], ["Status", "status"]),
    rows: () => machines.map((m) => ({ ...m })),
  },
  {
    id: "maintenance-cost",
    name: "Maintenance Cost by Asset",
    category: "Machines & Energy",
    columns: cols(["Machine", "machine"], ["Preventive ₹ (FYTD)", "prev"], ["Breakdown ₹ (FYTD)", "brk"], ["Spares ₹ (FYTD)", "spares"], ["Total ₹", "total"], ["% of Asset Value", "pct"]),
    rows: () => [
      { machine: "Ring Frames (42)", prev: 1240000, brk: 486000, spares: 921000, total: 2647000, pct: 1.4 },
      { machine: "Cards DK-903 (12)", prev: 680000, brk: 122000, spares: 840000, total: 1642000, pct: 2.1 },
      { machine: "Combers E-86 (8)", prev: 512000, brk: 88000, spares: 364000, total: 964000, pct: 1.6 },
      { machine: "Autoconers X6 (8)", prev: 448000, brk: 64000, spares: 296000, total: 808000, pct: 0.9 },
      { machine: "Utilities (compressors, humidification)", prev: 386000, brk: 214000, spares: 341000, total: 941000, pct: 2.8 },
    ],
  },
  {
    id: "ukg-power",
    name: "UKG — Power Units per Kg",
    category: "Machines & Energy",
    columns: cols(["Section / Count", "section"], ["kWh (Day)", "kwh"], ["Output (kg)", "kg"], ["UKG", "ukg"], ["Std UKG", "std"], ["Variance", "varc"], ["Cost ₹/kg", "cost"]),
    rows: () => [
      { section: "Blow Room + Carding", kwh: 6620, kg: 19750, ukg: 0.34, std: 0.33, varc: 0.01, cost: 2.51 },
      { section: "Comber + Draw + Simplex", kwh: 5890, kg: 17430, ukg: 0.34, std: 0.34, varc: 0.0, cost: 2.5 },
      { section: "Ring Frame — 20s/24s", kwh: 7480, kg: 6644, ukg: 1.13, std: 1.1, varc: 0.03, cost: 8.36 },
      { section: "Ring Frame — 30s/34s", kwh: 10130, kg: 7195, ukg: 1.41, std: 1.38, varc: 0.03, cost: 10.43 },
      { section: "Ring Frame — 40s", kwh: 6270, kg: 3321, ukg: 1.89, std: 1.85, varc: 0.04, cost: 13.99 },
      { section: "Autoconer + Packing", kwh: 3110, kg: 16590, ukg: 0.19, std: 0.19, varc: 0.0, cost: 1.41 },
      { section: "Humidification + Compressors + Lighting", kwh: 3300, kg: 16590, ukg: 0.2, std: 0.18, varc: 0.02, cost: 1.47 },
    ],
  },
  {
    id: "spindle-utilisation",
    name: "Spindle Utilisation",
    category: "Machines & Energy",
    columns: cols(["Unit", "unit"], ["Spindles Installed", "installed"], ["Spindles Worked", "worked"], ["Utilisation %", "util"], ["Idle Reason", "reason"]),
    rows: () => [
      { unit: "Unit 1 (Combed)", installed: 26400, worked: 26400, util: 100.0, reason: "—" },
      { unit: "Unit 2 (Carded)", installed: 14400, worked: 13200, util: 91.7, reason: "RF-14 breakdown (1,200 spindles)" },
      { unit: "Unit 3 (Doubling)", installed: 9600, worked: 9000, util: 93.8, reason: "Count changeover RF bank 3" },
    ],
  },
  {
    id: "water-consumption",
    name: "Water Consumption",
    category: "Machines & Energy",
    columns: cols(["Date", "date"], ["Process (kL)", "process"], ["Humidification (kL)", "humid"], ["Domestic (kL)", "dom"], ["Total (kL)", "total"], ["ETP Recycled (kL)", "recycled"]),
    rows: () => [
      { date: "12 Jul", process: 318, humid: 196, dom: 84, total: 598, recycled: 214 },
      { date: "13 Jul", process: 322, humid: 201, dom: 86, total: 609, recycled: 219 },
      { date: "14 Jul", process: 331, humid: 204, dom: 88, total: 623, recycled: 226 },
      { date: "15 Jul", process: 325, humid: 199, dom: 85, total: 609, recycled: 222 },
      { date: "16 Jul (till 10:00)", process: 168, humid: 102, dom: 41, total: 311, recycled: 116 },
    ],
  },
  {
    id: "amc-warranty",
    name: "AMC & Warranty Expiry",
    category: "Machines & Energy",
    columns: cols(["Code", "code"], ["Machine", "name"], ["Location", "location"], ["Next Service", "nextService"], ["AMC Expiry", "amcExpiry"], ["Status", "status"]),
    rows: () => machines.map((m) => ({ ...m })),
  },

  // ============================================================ Audit & Statutory
  {
    id: "fixed-asset-register",
    name: "Fixed Asset Register",
    category: "Audit & Statutory",
    columns: cols(["Asset", "asset"], ["Block", "block"], ["Purchase Date", "date"], ["Gross Cost ₹", "cost"], ["Additions FYTD ₹", "add"], ["Dep. Rate %", "rate"], ["Accum. Dep. ₹", "accDep"], ["WDV ₹", "wdv"]),
    rows: () => [
      { asset: "Land — Tiruppur (4.2 acres)", block: "Land", date: "2004-06-12", cost: 18600000, add: 0, rate: 0, accDep: 0, wdv: 18600000 },
      { asset: "Factory Buildings", block: "Building", date: "2006-03-28", cost: 84200000, add: 0, rate: 10, accDep: 61400000, wdv: 22800000 },
      { asset: "Ring Frames LR-9AX (42)", block: "Plant & Machinery", date: "2019-08-15", cost: 189000000, add: 0, rate: 15, accDep: 118200000, wdv: 70800000 },
      { asset: "Cards DK-903 (12)", block: "Plant & Machinery", date: "2018-02-10", cost: 78400000, add: 0, rate: 15, accDep: 55600000, wdv: 22800000 },
      { asset: "Autoconers X6 (8)", block: "Plant & Machinery", date: "2021-11-20", cost: 92600000, add: 0, rate: 15, accDep: 42100000, wdv: 50500000 },
      { asset: "Card wire clothing (renewal)", block: "Plant & Machinery", date: "2026-07-13", cost: 0, add: 640000, rate: 15, accDep: 0, wdv: 640000 },
      { asset: "Compressor C-2 overhaul (capitalised)", block: "Plant & Machinery", date: "2026-05-30", cost: 0, add: 7760000, rate: 15, accDep: 194000, wdv: 7566000 },
      { asset: "Solar rooftop 1.2 MW", block: "Plant & Machinery", date: "2023-09-01", cost: 48000000, add: 0, rate: 40, accDep: 36480000, wdv: 11520000 },
    ],
  },
  {
    id: "related-party",
    name: "Related Party Transactions",
    category: "Audit & Statutory",
    columns: cols(["Party", "party"], ["Relationship", "rel"], ["Nature", "nature"], ["FYTD Value ₹", "value"], ["Outstanding ₹", "out"], ["Arm's Length", "arm"]),
    rows: () => [
      { party: "Mehala Cotton Ginning LLP", rel: "Common directors", nature: "Purchase of ginned cotton", value: 38400000, out: 4200000, arm: "Yes — market rate benchmarked" },
      { party: "Carona Logistics Pvt Ltd", rel: "Subsidiary", nature: "Freight services", value: 6120000, out: 480000, arm: "Yes" },
      { party: "V. Kumar (MD)", rel: "KMP", nature: "Remuneration", value: 3600000, out: 0, arm: "Board approved" },
      { party: "Directors' relatives", rel: "Relatives of KMP", nature: "Rent — godown lease", value: 1440000, out: 0, arm: "Yes — registered lease" },
    ],
  },
  {
    id: "statutory-dues",
    name: "Statutory Dues (3CD Clause 26)",
    category: "Audit & Statutory",
    columns: cols(["Statute", "statute"], ["Nature", "nature"], ["Period", "period"], ["Amount ₹", "amt"], ["Due Date", "due"], ["Paid On", "paid"], ["Status", "status"]),
    rows: () => [
      { statute: "GST", nature: "GSTR-3B liability", period: "Jun 2026", amt: 4620000, due: "20-07-2026", paid: "—", status: "Within due date" },
      { statute: "Income Tax", nature: "TDS (all sections)", period: "Jun 2026", amt: 1156380, due: "07-07-2026", paid: "07-07-2026", status: "Paid" },
      { statute: "EPF Act", nature: "PF contribution", period: "Jun 2026", amt: 5620000, due: "15-07-2026", paid: "12-07-2026", status: "Paid" },
      { statute: "ESI Act", nature: "ESI contribution", period: "Jun 2026", amt: 794800, due: "15-07-2026", paid: "10-07-2026", status: "Paid" },
      { statute: "Income Tax", nature: "Advance tax Q1", period: "FY 26-27", amt: 3200000, due: "15-06-2026", paid: "14-06-2026", status: "Paid" },
      { statute: "Professional Tax", nature: "PT — TN", period: "H1 2026", amt: 312000, due: "30-09-2026", paid: "—", status: "Not yet due" },
    ],
  },
  {
    id: "audit-trail-export",
    name: "Audit Trail Export",
    category: "Audit & Statutory",
    columns: cols(["Timestamp", "time"], ["User", "user"], ["Action", "action"], ["Detail", "detail"], ["IP / Source", "ip"]),
    rows: () => [
      { time: "16 Jul 09:44", user: "admin@mehala.in", action: "APPROVE", detail: "PO-2214 approved (₹6.4L) — Lakshmi Card Clothing", ip: "10.2.1.14" },
      { time: "16 Jul 09:31", user: "stores.u1@mehala.in", action: "CREATE", detail: "GRN-3315 posted against PO-2213 (partial)", ip: "10.2.3.22" },
      { time: "16 Jul 08:52", user: "qa.lab@mehala.in", action: "UPDATE", detail: "Lot L-2287 moved to QC Hold — Uster CV% 14.6", ip: "10.2.4.09" },
      { time: "16 Jul 08:15", user: "hr@mehala.in", action: "EXPORT", detail: "Attendance muster (Jun) exported to Excel", ip: "10.2.1.31" },
      { time: "15 Jul 22:40", user: "md@mehala.in", action: "LOGIN", detail: "2FA login from new device (approved)", ip: "49.37.x.x" },
      { time: "15 Jul 18:22", user: "accounts@mehala.in", action: "CREATE", detail: "PMT-3388 vendor payment ₹19.0L — Reliance Polymers", ip: "10.2.1.19" },
    ],
  },
  {
    id: "debtors-confirmation",
    name: "Debtors Balance Confirmation",
    category: "Audit & Statutory",
    columns: cols(["Customer", "customer"], ["Balance as per Books ₹", "books"], ["Confirmation Sent", "sent"], ["Confirmed ₹", "confirmed"], ["Difference ₹", "diff"], ["Status", "status"]),
    rows: () => customers.map((c) => ({ customer: c.name, books: c.outstanding, sent: "05-07-2026", confirmed: c.outstanding, diff: 0, status: c.overdueDays > 0 ? "Confirmed — overdue flagged" : "Confirmed" })),
  },
  {
    id: "creditors-confirmation",
    name: "Creditors Balance Confirmation",
    category: "Audit & Statutory",
    columns: cols(["Vendor", "vendor"], ["Balance as per Books ₹", "books"], ["Confirmation Sent", "sent"], ["Confirmed ₹", "confirmed"], ["Difference ₹", "diff"], ["Status", "status"]),
    rows: () => vendors.map((v) => ({ vendor: v.name, books: v.outstanding, sent: "05-07-2026", confirmed: v.outstanding, diff: 0, status: "Confirmed" })),
  },
];

export const REPORT_CATEGORIES = [...new Set(REPORTS.map((r) => r.category))];

export function getReport(id: string): ReportDef | undefined {
  return REPORTS.find((r) => r.id === id);
}

export function reportsByCategory(category: string): ReportDef[] {
  return REPORTS.filter((r) => r.category === category);
}
