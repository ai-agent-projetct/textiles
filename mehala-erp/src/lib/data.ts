/**
 * Demo data layer for Mehala ERP.
 *
 * Every screen reads from this module so the whole UI can later be pointed at
 * the NestJS GraphQL/REST backend by swapping these exports for API hooks
 * (React Query is already wired in the providers).
 */

// ---------------------------------------------------------------- Dashboard

export const dashboardKpis = {
  todayProductionKg: 18450,
  todayDispatchKg: 15200,
  machineRunningPct: 91.4,
  machineBreakdowns: 3,
  stockValue: 84500000,
  outstandingReceivable: 32750000,
  outstandingPayable: 18400000,
  salesToday: 6120000,
  profitToday: 918000,
  employeesPresent: 1184,
  employeesTotal: 1312,
  pendingApprovals: 14,
  pendingPurchaseOrders: 9,
  pendingQualityChecks: 6,
  pendingMachineService: 5,
  powerConsumptionKwh: 42800,
  waterConsumptionKl: 610,
  factoryOee: 78.6,
  productionEfficiency: 92.3,
  payrollStatus: "Processed till Jun 2026",
};

export const productionTrend = {
  categories: ["Jul 09", "Jul 10", "Jul 11", "Jul 12", "Jul 13", "Jul 14", "Jul 15", "Jul 16"],
  production: [17200, 17850, 16400, 18100, 17650, 18900, 18300, 18450],
  dispatch: [15800, 16200, 15100, 16800, 15900, 17400, 16700, 15200],
};

export const yarnCountMix = {
  labels: ["20s Combed", "30s Combed", "40s Combed", "24s Carded", "34s Carded", "2/60s Doubled"],
  series: [24, 28, 18, 12, 11, 7],
};

export const machineUtilisation = {
  categories: ["Blow Room", "Carding", "Draw Frame", "Comber", "Simplex", "Ring Frame", "Auto Coner"],
  utilisation: [94, 92, 89, 86, 90, 93, 88],
};

export const powerTrend = {
  categories: ["00", "02", "04", "06", "08", "10", "12", "14", "16", "18", "20", "22"],
  kwh: [1650, 1580, 1540, 1690, 1820, 1910, 1875, 1930, 1890, 1860, 1790, 1710],
};

export interface LiveAlert {
  id: string;
  severity: "critical" | "warning" | "info";
  message: string;
  time: string;
  module: string;
}

export const liveAlerts: LiveAlert[] = [
  { id: "AL-1042", severity: "critical", message: "Ring Frame RF-14 breakdown — spindle drive failure (Unit 2)", time: "09:42", module: "Maintenance" },
  { id: "AL-1041", severity: "warning", message: "Cotton MCU-5 stock below reorder level (18 days cover)", time: "09:10", module: "Inventory" },
  { id: "AL-1040", severity: "warning", message: "Uster CV% above tolerance on Lot L-2287 (30s Combed)", time: "08:55", module: "Quality" },
  { id: "AL-1039", severity: "info", message: "PO-2214 (Card wire clothing) approved by Purchase Manager", time: "08:31", module: "Purchase" },
  { id: "AL-1038", severity: "critical", message: "Compressor C-2 vibration alert — service scheduled today", time: "07:58", module: "Maintenance" },
  { id: "AL-1037", severity: "info", message: "Invoice INV-8841 ₹18.4L payment received — Sri Ganga Fabrics", time: "07:20", module: "Finance" },
];

export interface Approval {
  id: string;
  type: string;
  ref: string;
  requestedBy: string;
  amount?: number;
  age: string;
}

export const pendingApprovalsList: Approval[] = [
  { id: "AP-301", type: "Purchase Order", ref: "PO-2216 — Shankar-6 Cotton 400 bales", requestedBy: "Purchase Dept", amount: 9200000, age: "2h" },
  { id: "AP-302", type: "Leave", ref: "EL 3 days — R. Muthukumar (Ring Frame)", requestedBy: "HR", age: "4h" },
  { id: "AP-303", type: "Payment", ref: "Vendor payment — Lakshmi Card Clothing", requestedBy: "Accounts", amount: 640000, age: "1d" },
  { id: "AP-304", type: "Sales Discount", ref: "SO-1189 — 2% CD for Kansal Textiles", requestedBy: "Sales Desk", amount: 84000, age: "1d" },
  { id: "AP-305", type: "Stock Transfer", ref: "40s Combed 12T — Unit 1 → Unit 3", requestedBy: "Stores", age: "2d" },
];

// ---------------------------------------------------------------- Production

export interface ProductionStage {
  stage: string;
  machine: string;
  inputKg: number;
  outputKg: number;
  wasteKg: number;
  wastePct: number;
  operator: string;
  supervisor: string;
  shift: "A" | "B" | "C";
  efficiencyPct: number;
  status: "Running" | "Idle" | "Breakdown" | "Maintenance";
}

export const productionStages: ProductionStage[] = [
  { stage: "Blow Room", machine: "BR Line-1 (Trützschler)", inputKg: 21500, outputKg: 20880, wasteKg: 620, wastePct: 2.9, operator: "S. Kannan", supervisor: "V. Prakash", shift: "A", efficiencyPct: 95, status: "Running" },
  { stage: "Carding", machine: "DK-903 ×12", inputKg: 20880, outputKg: 19750, wasteKg: 1130, wastePct: 5.4, operator: "M. Selvam", supervisor: "V. Prakash", shift: "A", efficiencyPct: 93, status: "Running" },
  { stage: "Draw Frame", machine: "RSB-D45 ×6", inputKg: 19750, outputKg: 19640, wasteKg: 110, wastePct: 0.6, operator: "P. Dinesh", supervisor: "V. Prakash", shift: "A", efficiencyPct: 96, status: "Running" },
  { stage: "Comber", machine: "E-86 ×8", inputKg: 12400, outputKg: 10350, wasteKg: 2050, wastePct: 16.5, operator: "K. Ramesh", supervisor: "T. Ilango", shift: "A", efficiencyPct: 91, status: "Running" },
  { stage: "Simplex", machine: "LF-4200 ×10", inputKg: 17550, outputKg: 17430, wasteKg: 120, wastePct: 0.7, operator: "G. Arun", supervisor: "T. Ilango", shift: "A", efficiencyPct: 92, status: "Running" },
  { stage: "Ring Frame", machine: "LR-9AX ×42 (50,400 spindles)", inputKg: 17430, outputKg: 16900, wasteKg: 530, wastePct: 3.0, operator: "Batch crew", supervisor: "T. Ilango", shift: "A", efficiencyPct: 94, status: "Running" },
  { stage: "Open End", machine: "R-66 ×4", inputKg: 3200, outputKg: 3090, wasteKg: 110, wastePct: 3.4, operator: "J. Vimal", supervisor: "R. Sathish", shift: "A", efficiencyPct: 89, status: "Running" },
  { stage: "Auto Coner", machine: "Autoconer X6 ×8", inputKg: 16900, outputKg: 16650, wasteKg: 250, wastePct: 1.5, operator: "D. Naveen", supervisor: "R. Sathish", shift: "A", efficiencyPct: 90, status: "Running" },
  { stage: "Cone Packing", machine: "Pack Line-2", inputKg: 16650, outputKg: 16590, wasteKg: 60, wastePct: 0.4, operator: "Pack crew", supervisor: "R. Sathish", shift: "A", efficiencyPct: 97, status: "Running" },
];

export interface ProductionOrder {
  id: string;
  product: string;
  customer: string;
  qtyKg: number;
  producedKg: number;
  dueDate: string;
  status: "In Progress" | "Scheduled" | "Completed" | "On Hold";
  priority: "High" | "Normal" | "Low";
}

export const productionOrders: ProductionOrder[] = [
  { id: "PRD-0921", product: "30s Combed Hosiery Yarn", customer: "Sri Ganga Fabrics", qtyKg: 42000, producedKg: 31800, dueDate: "2026-07-22", status: "In Progress", priority: "High" },
  { id: "PRD-0922", product: "40s Combed Weaving Yarn", customer: "Kansal Textiles", qtyKg: 25000, producedKg: 9400, dueDate: "2026-07-28", status: "In Progress", priority: "Normal" },
  { id: "PRD-0923", product: "20s Carded OE Yarn", customer: "Export — Ravenna SpA", qtyKg: 60000, producedKg: 0, dueDate: "2026-08-10", status: "Scheduled", priority: "Normal" },
  { id: "PRD-0919", product: "2/60s Doubled Yarn", customer: "Meenakshi Mills", qtyKg: 12000, producedKg: 12000, dueDate: "2026-07-12", status: "Completed", priority: "Normal" },
  { id: "PRD-0920", product: "34s Carded Hosiery", customer: "Balaji Knits", qtyKg: 18000, producedKg: 6200, dueDate: "2026-07-25", status: "On Hold", priority: "Low" },
];

// ---------------------------------------------------------------- Yarn

export interface YarnLot {
  lot: string;
  count: string;
  blend: string;
  shade: string;
  weightKg: number;
  cones: number;
  batch: string;
  location: string;
  status: "In Stock" | "Reserved" | "Dispatched" | "QC Hold";
}

export const yarnLots: YarnLot[] = [
  { lot: "L-2291", count: "30s Combed", blend: "100% Cotton", shade: "Raw White", weightKg: 8400, cones: 4442, batch: "B-0716-A", location: "YW-1 / R-12", status: "In Stock" },
  { lot: "L-2290", count: "40s Combed", blend: "100% Cotton", shade: "Raw White", weightKg: 5150, cones: 2725, batch: "B-0715-C", location: "YW-1 / R-08", status: "Reserved" },
  { lot: "L-2289", count: "24s Carded", blend: "Cotton 60 / Poly 40", shade: "Mélange Grey", weightKg: 6800, cones: 3596, batch: "B-0715-A", location: "YW-2 / R-03", status: "In Stock" },
  { lot: "L-2288", count: "20s OE", blend: "100% Cotton", shade: "Raw White", weightKg: 9600, cones: 5078, batch: "B-0714-B", location: "YW-2 / R-15", status: "Dispatched" },
  { lot: "L-2287", count: "30s Combed", blend: "100% Cotton", shade: "Raw White", weightKg: 7300, cones: 3860, batch: "B-0714-A", location: "QC Bay", status: "QC Hold" },
  { lot: "L-2286", count: "2/60s Doubled", blend: "100% Cotton", shade: "Bleached White", weightKg: 3900, cones: 2064, batch: "B-0713-B", location: "YW-1 / R-21", status: "In Stock" },
];

// ---------------------------------------------------------------- Dyeing

export interface DyeBatch {
  batch: string;
  shade: string;
  recipe: string;
  fabricKg: number;
  waterKl: number;
  steamT: number;
  chemicalCost: number;
  status: "In Process" | "Shade Matching" | "Approved" | "Reprocessing";
  labResult: string;
}

export const dyeBatches: DyeBatch[] = [
  { batch: "DY-0781", shade: "Navy 19-3933", recipe: "RCP-114 v3", fabricKg: 1200, waterKl: 9.6, steamT: 2.1, chemicalCost: 86000, status: "In Process", labResult: "—" },
  { batch: "DY-0780", shade: "Scarlet 18-1662", recipe: "RCP-097 v2", fabricKg: 950, waterKl: 7.8, steamT: 1.7, chemicalCost: 71000, status: "Shade Matching", labResult: "ΔE 0.9 (pass)" },
  { batch: "DY-0779", shade: "Bottle Green 19-5420", recipe: "RCP-201 v1", fabricKg: 1400, waterKl: 11.4, steamT: 2.4, chemicalCost: 99000, status: "Approved", labResult: "ΔE 0.6 (pass)" },
  { batch: "DY-0778", shade: "Charcoal 19-3906", recipe: "RCP-076 v5", fabricKg: 800, waterKl: 6.9, steamT: 1.5, chemicalCost: 54000, status: "Reprocessing", labResult: "ΔE 2.3 (fail)" },
];

// ---------------------------------------------------------------- Quality

export interface QualityCheck {
  id: string;
  type: "Incoming" | "In Process" | "Final" | "Lab";
  item: string;
  parameter: string;
  result: string;
  standard: string;
  inspector: string;
  status: "Passed" | "Failed" | "Pending";
}

export const qualityChecks: QualityCheck[] = [
  { id: "QC-5521", type: "Lab", item: "Lot L-2291 (30s Combed)", parameter: "Uster CV%", result: "12.8", standard: "≤ 13.5", inspector: "A. Devi", status: "Passed" },
  { id: "QC-5520", type: "Lab", item: "Lot L-2287 (30s Combed)", parameter: "Uster CV%", result: "14.6", standard: "≤ 13.5", inspector: "A. Devi", status: "Failed" },
  { id: "QC-5519", type: "Final", item: "PRD-0919 (2/60s Doubled)", parameter: "Strength (RKM)", result: "21.4", standard: "≥ 19.0", inspector: "S. Priya", status: "Passed" },
  { id: "QC-5518", type: "Incoming", item: "Cotton — Shankar-6 (GRN-3312)", parameter: "Moisture %", result: "7.9", standard: "≤ 8.5", inspector: "R. Kumar", status: "Passed" },
  { id: "QC-5517", type: "In Process", item: "Carding sliver — DK-903 #7", parameter: "Neps / g", result: "—", standard: "≤ 120", inspector: "S. Priya", status: "Pending" },
  { id: "QC-5516", type: "Incoming", item: "Reactive Dye — Navy (GRN-3308)", parameter: "Shade match ΔE", result: "0.7", standard: "≤ 1.0", inspector: "A. Devi", status: "Passed" },
];

export interface Complaint {
  id: string;
  customer: string;
  issue: string;
  lot: string;
  date: string;
  status: "Open" | "CAPA In Progress" | "Closed";
}

export const complaints: Complaint[] = [
  { id: "CMP-118", customer: "Balaji Knits", issue: "Higher imperfections in 34s Carded lot", lot: "L-2270", date: "2026-07-08", status: "CAPA In Progress" },
  { id: "CMP-117", customer: "Kansal Textiles", issue: "Cone weight variation > 2%", lot: "L-2262", date: "2026-06-28", status: "Closed" },
  { id: "CMP-119", customer: "Ravenna SpA", issue: "Packing — carton moisture damage", lot: "L-2281", date: "2026-07-14", status: "Open" },
];

// ---------------------------------------------------------------- Inventory

export interface InventoryItem {
  code: string;
  name: string;
  category: string;
  qty: number;
  uom: string;
  value: number;
  warehouse: string;
  reorderLevel: number;
  status: "In Stock" | "Low Stock" | "Out of Stock";
}

export const inventory: InventoryItem[] = [
  { code: "RM-COT-001", name: "Cotton — Shankar-6", category: "Raw Material", qty: 1240, uom: "Bales", value: 28520000, warehouse: "RM Godown A", reorderLevel: 800, status: "In Stock" },
  { code: "RM-COT-002", name: "Cotton — MCU-5", category: "Raw Material", qty: 310, uom: "Bales", value: 7440000, warehouse: "RM Godown A", reorderLevel: 400, status: "Low Stock" },
  { code: "RM-POL-001", name: "Polyester Staple 1.2D", category: "Raw Material", qty: 96, uom: "MT", value: 9120000, warehouse: "RM Godown B", reorderLevel: 60, status: "In Stock" },
  { code: "RM-VIS-001", name: "Viscose Staple 1.5D", category: "Raw Material", qty: 22, uom: "MT", value: 3080000, warehouse: "RM Godown B", reorderLevel: 25, status: "Low Stock" },
  { code: "CH-DYE-014", name: "Reactive Dye — Navy", category: "Dyes & Chemicals", qty: 480, uom: "Kg", value: 1152000, warehouse: "Chem Store", reorderLevel: 200, status: "In Stock" },
  { code: "SP-RNG-208", name: "Ring Traveller EL1 udr", category: "Spare Parts", qty: 0, uom: "Box", value: 0, warehouse: "Engg Store", reorderLevel: 40, status: "Out of Stock" },
  { code: "PK-CTN-002", name: "Export Carton 60×40", category: "Packaging", qty: 8600, uom: "Nos", value: 619200, warehouse: "Pack Store", reorderLevel: 5000, status: "In Stock" },
  { code: "FG-30C-STD", name: "30s Combed FG Cones", category: "Finished Goods", qty: 42600, uom: "Kg", value: 12354000, warehouse: "Yarn WH-1", reorderLevel: 0, status: "In Stock" },
  { code: "LUB-SPN-004", name: "Spindle Oil VG-22", category: "Lubricants", qty: 620, uom: "Ltr", value: 148800, warehouse: "Engg Store", reorderLevel: 300, status: "In Stock" },
];

// ---------------------------------------------------------------- Purchase

export interface PurchaseOrder {
  id: string;
  vendor: string;
  items: string;
  amount: number;
  date: string;
  delivery: string;
  status: "Pending Approval" | "Approved" | "Partially Received" | "Received" | "Rejected";
}

export const purchaseOrders: PurchaseOrder[] = [
  { id: "PO-2216", vendor: "Guntur Cotton Traders", items: "Shankar-6 Cotton — 400 bales", amount: 9200000, date: "2026-07-15", delivery: "2026-07-24", status: "Pending Approval" },
  { id: "PO-2215", vendor: "Reliance Polymers", items: "PSF 1.2D — 40 MT", amount: 3800000, date: "2026-07-14", delivery: "2026-07-21", status: "Approved" },
  { id: "PO-2214", vendor: "Lakshmi Card Clothing", items: "Card wire clothing — 12 sets", amount: 640000, date: "2026-07-13", delivery: "2026-07-20", status: "Approved" },
  { id: "PO-2213", vendor: "Colourtex Industries", items: "Reactive dyes assortment — 800 kg", amount: 1920000, date: "2026-07-10", delivery: "2026-07-18", status: "Partially Received" },
  { id: "PO-2212", vendor: "SKF Bearings India", items: "Spindle bearings — 600 nos", amount: 486000, date: "2026-07-08", delivery: "2026-07-15", status: "Received" },
];

// ---------------------------------------------------------------- Sales / CRM

export interface SalesOrder {
  id: string;
  customer: string;
  product: string;
  qtyKg: number;
  rate: number;
  amount: number;
  dueDate: string;
  status: "Confirmed" | "In Production" | "Ready to Dispatch" | "Dispatched" | "Delivered";
}

export const salesOrders: SalesOrder[] = [
  { id: "SO-1192", customer: "Sri Ganga Fabrics", product: "30s Combed Hosiery", qtyKg: 42000, rate: 292, amount: 12264000, dueDate: "2026-07-22", status: "In Production" },
  { id: "SO-1191", customer: "Ravenna SpA (Export)", product: "20s OE Yarn", qtyKg: 60000, rate: 218, amount: 13080000, dueDate: "2026-08-10", status: "Confirmed" },
  { id: "SO-1190", customer: "Meenakshi Mills", product: "2/60s Doubled", qtyKg: 12000, rate: 398, amount: 4776000, dueDate: "2026-07-12", status: "Dispatched" },
  { id: "SO-1189", customer: "Kansal Textiles", product: "40s Combed Weaving", qtyKg: 25000, rate: 334, amount: 8350000, dueDate: "2026-07-28", status: "In Production" },
  { id: "SO-1188", customer: "Balaji Knits", product: "34s Carded Hosiery", qtyKg: 18000, rate: 268, amount: 4824000, dueDate: "2026-07-25", status: "Ready to Dispatch" },
];

export interface Customer {
  id: string;
  name: string;
  city: string;
  creditLimit: number;
  outstanding: number;
  creditDays: number;
  overdueDays: number;
  rating: number;
}

export const customers: Customer[] = [
  { id: "CUS-014", name: "Sri Ganga Fabrics", city: "Tiruppur", creditLimit: 20000000, outstanding: 8400000, creditDays: 45, overdueDays: 0, rating: 4.8 },
  { id: "CUS-022", name: "Kansal Textiles", city: "Ludhiana", creditLimit: 15000000, outstanding: 11200000, creditDays: 60, overdueDays: 12, rating: 4.1 },
  { id: "CUS-031", name: "Ravenna SpA", city: "Milan, IT", creditLimit: 30000000, outstanding: 6500000, creditDays: 90, overdueDays: 0, rating: 4.9 },
  { id: "CUS-009", name: "Meenakshi Mills", city: "Madurai", creditLimit: 10000000, outstanding: 2100000, creditDays: 30, overdueDays: 0, rating: 4.6 },
  { id: "CUS-027", name: "Balaji Knits", city: "Tiruppur", creditLimit: 8000000, outstanding: 4550000, creditDays: 45, overdueDays: 31, rating: 3.7 },
];

export interface Lead {
  id: string;
  company: string;
  contact: string;
  requirement: string;
  value: number;
  stage: "New" | "Qualified" | "Quotation" | "Negotiation" | "Won" | "Lost";
  owner: string;
}

export const leads: Lead[] = [
  { id: "LD-208", company: "Anand Weaving Mills", contact: "P. Anand", requirement: "40s Combed — 20T/month", value: 6680000, stage: "Negotiation", owner: "K. Srinivas" },
  { id: "LD-207", company: "TexNova GmbH", contact: "H. Weber", requirement: "Organic 30s — export trial 5T", value: 1710000, stage: "Quotation", owner: "K. Srinivas" },
  { id: "LD-206", company: "Priya Garments", contact: "S. Priyanka", requirement: "Mélange 24s — 8T", value: 2280000, stage: "Qualified", owner: "M. Farhan" },
  { id: "LD-205", company: "Coimbatore Knit Co", contact: "R. Vel", requirement: "34s Carded — 12T", value: 3216000, stage: "New", owner: "M. Farhan" },
  { id: "LD-204", company: "Dhaka Knitwear Ltd", contact: "A. Rahman", requirement: "20s OE — 30T/month", value: 6540000, stage: "Won", owner: "K. Srinivas" },
];

// ---------------------------------------------------------------- Vendors

export interface Vendor {
  id: string;
  name: string;
  category: string;
  city: string;
  outstanding: number;
  rating: number;
  gstin: string;
  status: "Active" | "On Hold" | "Blacklisted";
}

export const vendors: Vendor[] = [
  { id: "VEN-041", name: "Guntur Cotton Traders", category: "Raw Cotton", city: "Guntur", outstanding: 12400000, rating: 4.6, gstin: "37AABCG1234F1Z5", status: "Active" },
  { id: "VEN-018", name: "Reliance Polymers", category: "Polyester / Viscose", city: "Mumbai", outstanding: 3800000, rating: 4.8, gstin: "27AAACR5055K1Z7", status: "Active" },
  { id: "VEN-056", name: "Colourtex Industries", category: "Dyes & Chemicals", city: "Surat", outstanding: 1250000, rating: 4.3, gstin: "24AAACC7745B1ZQ", status: "Active" },
  { id: "VEN-062", name: "Lakshmi Card Clothing", category: "Machine Spares", city: "Coimbatore", outstanding: 640000, rating: 4.7, gstin: "33AAACL0087M1ZK", status: "Active" },
  { id: "VEN-071", name: "Sri Murugan Transport", category: "Logistics", city: "Tiruppur", outstanding: 310000, rating: 3.9, gstin: "33ABCFS8899Q1ZW", status: "On Hold" },
];

// ---------------------------------------------------------------- Maintenance

export interface Machine {
  code: string;
  name: string;
  type: string;
  location: string;
  status: "Running" | "Idle" | "Breakdown" | "Maintenance";
  healthScore: number;
  oee: number;
  mtbfHrs: number;
  mttrHrs: number;
  nextService: string;
  amcExpiry: string;
}

export const machines: Machine[] = [
  { code: "RF-14", name: "Ring Frame LR-9AX #14", type: "Ring Frame", location: "Unit 2 / Bay 3", status: "Breakdown", healthScore: 41, oee: 0, mtbfHrs: 610, mttrHrs: 5.2, nextService: "2026-07-16", amcExpiry: "2027-03-31" },
  { code: "CD-07", name: "Card DK-903 #7", type: "Carding", location: "Unit 1 / Bay 1", status: "Running", healthScore: 87, oee: 82, mtbfHrs: 940, mttrHrs: 3.1, nextService: "2026-08-02", amcExpiry: "2026-12-31" },
  { code: "AC-03", name: "Autoconer X6 #3", type: "Auto Coner", location: "Unit 1 / Bay 4", status: "Running", healthScore: 91, oee: 85, mtbfHrs: 1120, mttrHrs: 2.4, nextService: "2026-07-29", amcExpiry: "2027-06-30" },
  { code: "CB-05", name: "Comber E-86 #5", type: "Comber", location: "Unit 1 / Bay 2", status: "Maintenance", healthScore: 68, oee: 0, mtbfHrs: 760, mttrHrs: 4.0, nextService: "2026-07-16", amcExpiry: "2026-11-30" },
  { code: "OE-02", name: "Open End R-66 #2", type: "Open End", location: "Unit 3 / Bay 1", status: "Running", healthScore: 78, oee: 79, mtbfHrs: 830, mttrHrs: 3.6, nextService: "2026-08-11", amcExpiry: "2027-01-31" },
  { code: "CMP-2", name: "Air Compressor C-2", type: "Utilities", location: "Utility Block", status: "Running", healthScore: 55, oee: 74, mtbfHrs: 520, mttrHrs: 6.1, nextService: "2026-07-16", amcExpiry: "2026-09-30" },
];

export interface WorkOrder {
  id: string;
  machine: string;
  type: "Preventive" | "Breakdown" | "Calibration" | "Oil Change";
  issue: string;
  assignee: string;
  cost: number;
  status: "Open" | "In Progress" | "Completed";
  downtimeHrs: number;
}

export const workOrders: WorkOrder[] = [
  { id: "WO-1873", machine: "RF-14", type: "Breakdown", issue: "Spindle drive failure — belt & bearing replacement", assignee: "E. Manoj", cost: 48000, status: "In Progress", downtimeHrs: 4.5 },
  { id: "WO-1872", machine: "CMP-2", type: "Preventive", issue: "Vibration alert — bearing inspection & alignment", assignee: "E. Manoj", cost: 12000, status: "Open", downtimeHrs: 0 },
  { id: "WO-1871", machine: "CB-05", type: "Preventive", issue: "Quarterly service — nipper gauge & top comb", assignee: "S. Ravi", cost: 26000, status: "In Progress", downtimeHrs: 6 },
  { id: "WO-1870", machine: "CD-07", type: "Oil Change", issue: "Gearbox oil change (VG-220)", assignee: "S. Ravi", cost: 6400, status: "Completed", downtimeHrs: 1.5 },
  { id: "WO-1869", machine: "AC-03", type: "Calibration", issue: "Splicer & tension sensor calibration", assignee: "E. Manoj", cost: 9800, status: "Completed", downtimeHrs: 2 },
];

// ---------------------------------------------------------------- HRMS

export interface Employee {
  id: string;
  name: string;
  designation: string;
  department: string;
  shift: "A" | "B" | "C" | "General";
  attendance: "Present" | "Absent" | "Leave" | "Half Day";
  checkIn: string;
  monthlyGross: number;
}

export const employees: Employee[] = [
  { id: "EMP-0412", name: "R. Muthukumar", designation: "Senior Operator", department: "Ring Frame", shift: "A", attendance: "Present", checkIn: "05:52", monthlyGross: 26500 },
  { id: "EMP-0388", name: "V. Prakash", designation: "Supervisor", department: "Preparatory", shift: "A", attendance: "Present", checkIn: "05:45", monthlyGross: 38200 },
  { id: "EMP-0521", name: "A. Devi", designation: "Lab Analyst", department: "Quality", shift: "General", attendance: "Present", checkIn: "08:58", monthlyGross: 31000 },
  { id: "EMP-0234", name: "E. Manoj", designation: "Maintenance Engineer", department: "Engineering", shift: "General", attendance: "Present", checkIn: "08:31", monthlyGross: 45600 },
  { id: "EMP-0467", name: "S. Kavitha", designation: "Winding Operator", department: "Auto Coner", shift: "B", attendance: "Leave", checkIn: "—", monthlyGross: 24800 },
  { id: "EMP-0501", name: "M. Ibrahim", designation: "Store Keeper", department: "Stores", shift: "General", attendance: "Present", checkIn: "09:02", monthlyGross: 27400 },
  { id: "EMP-0299", name: "P. Lakshmi", designation: "Packing Operator", department: "Packing", shift: "A", attendance: "Absent", checkIn: "—", monthlyGross: 22100 },
];

export const attendanceSummary = {
  present: 1184,
  absent: 54,
  leave: 61,
  halfDay: 13,
  total: 1312,
  shiftA: 428,
  shiftB: 402,
  shiftC: 311,
  general: 43,
};

export const payrollSummary = {
  month: "June 2026",
  grossTotal: 38546000,
  pf: 2698220,
  esi: 674555,
  tds: 1156380,
  netPaid: 34016845,
  employeesPaid: 1298,
  status: "Disbursed via HDFC on 01 Jul 2026",
};

// ---------------------------------------------------------------- Finance

export interface LedgerEntry {
  date: string;
  voucher: string;
  type: "Receipt" | "Payment" | "Journal" | "Contra";
  account: string;
  narration: string;
  debit: number;
  credit: number;
}

export const ledgerEntries: LedgerEntry[] = [
  { date: "2026-07-16", voucher: "RCP-4471", type: "Receipt", account: "HDFC CA-2291", narration: "Payment recd — Sri Ganga Fabrics (INV-8841)", debit: 1840000, credit: 0 },
  { date: "2026-07-15", voucher: "PMT-3388", type: "Payment", account: "ICICI CA-8804", narration: "Vendor payment — Reliance Polymers (PO-2215 adv)", debit: 0, credit: 1900000 },
  { date: "2026-07-15", voucher: "JRN-1204", type: "Journal", account: "Depreciation", narration: "Monthly depreciation — Plant & Machinery", debit: 2140000, credit: 2140000 },
  { date: "2026-07-14", voucher: "PMT-3387", type: "Payment", account: "HDFC CA-2291", narration: "TNEB power bill — Jun 2026", debit: 0, credit: 3865000 },
  { date: "2026-07-14", voucher: "CNT-0221", type: "Contra", account: "Cash → HDFC", narration: "Cash deposit", debit: 250000, credit: 250000 },
  { date: "2026-07-13", voucher: "RCP-4470", type: "Receipt", account: "SBI CA-5521", narration: "Export advance — Ravenna SpA (SO-1191)", debit: 3924000, credit: 0 },
];

export const financeSnapshot = {
  cashAndBank: 21400000,
  receivables: 32750000,
  payables: 18400000,
  gstPayableJul: 4620000,
  tdsPayableJul: 1156000,
  revenueFyTd: 486000000,
  ebitdaFyTd: 68040000,
  netProfitFyTd: 41310000,
};

export const revenueVsExpense = {
  categories: ["Feb", "Mar", "Apr", "May", "Jun", "Jul (MTD)"],
  revenue: [148, 162, 151, 158, 171, 92],
  expense: [126, 135, 129, 133, 141, 78],
};

export const bankAccounts = [
  { bank: "HDFC Bank", account: "CA-2291", balance: 9800000, type: "Current" },
  { bank: "ICICI Bank", account: "CA-8804", balance: 6400000, type: "Current" },
  { bank: "SBI", account: "CA-5521", balance: 4100000, type: "Current / Export" },
  { bank: "Axis Bank", account: "OD-1104", balance: -12500000, type: "OD (limit ₹4 Cr)" },
];

// ---------------------------------------------------------------- AI

export interface AiInsight {
  id: string;
  kind: "forecast" | "anomaly" | "recommendation" | "risk";
  title: string;
  detail: string;
  confidence: number;
  module: string;
}

export const aiInsights: AiInsight[] = [
  { id: "AI-88", kind: "risk", title: "Ring Frame RF-09 failure risk rising", detail: "Vibration + temperature drift pattern matches 3 prior spindle-drive failures. Recommend bearing inspection within 5 days. Estimated avoidable downtime: 6.5 hrs.", confidence: 87, module: "Maintenance" },
  { id: "AI-87", kind: "forecast", title: "July production forecast: 565 T (+4.2%)", detail: "Based on current order book, machine availability and 8-day trailing efficiency. Bottleneck: Comber capacity at 96% utilisation in week 4.", confidence: 91, module: "Production" },
  { id: "AI-86", kind: "recommendation", title: "Buy MCU-5 cotton before 24 Jul", detail: "Stock covers 18 days; CAI spot prices trending +2.8% w/w. Buying 500 bales now vs. month-end saves an estimated ₹6.1 L.", confidence: 78, module: "Purchase" },
  { id: "AI-85", kind: "anomaly", title: "Power draw anomaly in Unit 2 night shift", detail: "kWh per kg output is 9% above baseline between 02:00–05:00 for 4 consecutive nights. Possible compressed-air leakage or idle running.", confidence: 82, module: "Energy" },
  { id: "AI-84", kind: "forecast", title: "Kansal Textiles payment-delay risk", detail: "Payment pattern model predicts 68% probability of exceeding credit days by 10+ days on current outstanding of ₹1.12 Cr. Suggest proactive follow-up.", confidence: 68, module: "Finance" },
  { id: "AI-83", kind: "recommendation", title: "Shift 40s Combed to RF bank 21–28", detail: "Spindle-speed vs. breakage optimisation suggests moving 40s Combed to newer frames raises output ~3.1% with same quality.", confidence: 74, module: "Production" },
];
