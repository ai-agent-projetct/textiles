/**
 * Import/Export templates: master and transaction data that can flow BOTH
 * ways as Excel — download the current data (or a blank template), fill it
 * outside the ERP, and upload it back with per-row validation.
 */

import type { ExcelColumn } from "./excel";
import { customers, employees, inventory, vendors, yarnLots } from "./data";

export interface ImportTemplate {
  id: string;
  name: string;
  description: string;
  columns: ExcelColumn[];
  /** One example row shipped in the downloadable template. */
  sample: Record<string, unknown>;
  /** Current ERP data for the two-way export. */
  currentData: () => Record<string, unknown>[];
  /** Returns an error message for a bad row, or null when valid. */
  validate: (row: Record<string, string | number>) => string | null;
}

const req = (row: Record<string, string | number>, fields: string[]): string | null => {
  for (const f of fields) {
    if (row[f] === undefined || row[f] === "") return `Missing "${f}"`;
  }
  return null;
};

const num = (row: Record<string, string | number>, fields: string[]): string | null => {
  for (const f of fields) {
    if (row[f] !== undefined && row[f] !== "" && isNaN(Number(row[f])))
      return `"${f}" must be a number (got "${row[f]}")`;
  }
  return null;
};

export const IMPORT_TEMPLATES: ImportTemplate[] = [
  {
    id: "items",
    name: "Item Master",
    description: "Raw materials, spares, chemicals, packaging and FG items with reorder levels.",
    columns: [
      { header: "Item Code", key: "Item Code", width: 14 },
      { header: "Item Name", key: "Item Name", width: 30 },
      { header: "Category", key: "Category", width: 16 },
      { header: "UoM", key: "UoM", width: 8 },
      { header: "HSN", key: "HSN", width: 10 },
      { header: "Reorder Level", key: "Reorder Level", width: 14 },
      { header: "Warehouse", key: "Warehouse", width: 16 },
    ],
    sample: { "Item Code": "RM-COT-003", "Item Name": "Cotton — DCH-32", Category: "Raw Material", UoM: "Bales", HSN: "5201", "Reorder Level": 200, Warehouse: "RM Godown A" },
    currentData: () => inventory.map((i) => ({ "Item Code": i.code, "Item Name": i.name, Category: i.category, UoM: i.uom, HSN: "5205", "Reorder Level": i.reorderLevel, Warehouse: i.warehouse })),
    validate: (r) => req(r, ["Item Code", "Item Name", "Category", "UoM"]) ?? num(r, ["Reorder Level"]),
  },
  {
    id: "customers",
    name: "Customer Master",
    description: "Customers with GSTIN, credit limits and credit days.",
    columns: [
      { header: "Customer Name", key: "Customer Name", width: 26 },
      { header: "City", key: "City", width: 14 },
      { header: "GSTIN", key: "GSTIN", width: 18 },
      { header: "Credit Limit", key: "Credit Limit", width: 14 },
      { header: "Credit Days", key: "Credit Days", width: 12 },
    ],
    sample: { "Customer Name": "New Buyer Textiles", City: "Salem", GSTIN: "33AABCN1122M1Z4", "Credit Limit": 5000000, "Credit Days": 30 },
    currentData: () => customers.map((c) => ({ "Customer Name": c.name, City: c.city, GSTIN: "33XXXXX0000X1ZX", "Credit Limit": c.creditLimit, "Credit Days": c.creditDays })),
    validate: (r) => {
      const e = req(r, ["Customer Name", "City"]) ?? num(r, ["Credit Limit", "Credit Days"]);
      if (e) return e;
      const g = String(r["GSTIN"] ?? "");
      if (g && g.length !== 15) return `GSTIN must be 15 characters (got ${g.length})`;
      return null;
    },
  },
  {
    id: "vendors",
    name: "Vendor Master",
    description: "Vendors with category, GSTIN and credit terms.",
    columns: [
      { header: "Vendor Name", key: "Vendor Name", width: 26 },
      { header: "Category", key: "Category", width: 18 },
      { header: "City", key: "City", width: 14 },
      { header: "GSTIN", key: "GSTIN", width: 18 },
      { header: "Credit Days", key: "Credit Days", width: 12 },
    ],
    sample: { "Vendor Name": "New Cotton Agency", Category: "Raw Cotton", City: "Rajkot", GSTIN: "24AABCN9911K1Z2", "Credit Days": 15 },
    currentData: () => vendors.map((v) => ({ "Vendor Name": v.name, Category: v.category, City: v.city, GSTIN: v.gstin, "Credit Days": 45 })),
    validate: (r) => {
      const e = req(r, ["Vendor Name", "Category", "City"]) ?? num(r, ["Credit Days"]);
      if (e) return e;
      const g = String(r["GSTIN"] ?? "");
      if (g && g.length !== 15) return `GSTIN must be 15 characters (got ${g.length})`;
      return null;
    },
  },
  {
    id: "employees",
    name: "Employee Master",
    description: "Employees with designation, department, shift and gross salary.",
    columns: [
      { header: "Emp ID", key: "Emp ID", width: 12 },
      { header: "Name", key: "Name", width: 22 },
      { header: "Designation", key: "Designation", width: 20 },
      { header: "Department", key: "Department", width: 16 },
      { header: "Shift", key: "Shift", width: 8 },
      { header: "Monthly Gross", key: "Monthly Gross", width: 14 },
    ],
    sample: { "Emp ID": "EMP-0999", Name: "New Joinee", Designation: "Operator", Department: "Ring Frame", Shift: "B", "Monthly Gross": 21500 },
    currentData: () => employees.map((e) => ({ "Emp ID": e.id, Name: e.name, Designation: e.designation, Department: e.department, Shift: e.shift, "Monthly Gross": e.monthlyGross })),
    validate: (r) => {
      const e = req(r, ["Emp ID", "Name", "Designation", "Department"]) ?? num(r, ["Monthly Gross"]);
      if (e) return e;
      const s = String(r["Shift"] ?? "");
      if (s && !["A", "B", "C", "General"].includes(s)) return `Shift must be A/B/C/General (got "${s}")`;
      return null;
    },
  },
  {
    id: "opening-stock",
    name: "Opening Stock",
    description: "Opening quantities and values by item and warehouse (period migration / stock take).",
    columns: [
      { header: "Item Code", key: "Item Code", width: 14 },
      { header: "Warehouse", key: "Warehouse", width: 16 },
      { header: "Batch", key: "Batch", width: 12 },
      { header: "Qty", key: "Qty", width: 10 },
      { header: "Rate", key: "Rate", width: 10 },
    ],
    sample: { "Item Code": "RM-COT-001", Warehouse: "RM Godown A", Batch: "B-0716-A", Qty: 1240, Rate: 23000 },
    currentData: () => inventory.map((i) => ({ "Item Code": i.code, Warehouse: i.warehouse, Batch: "—", Qty: i.qty, Rate: i.qty ? Math.round(i.value / i.qty) : 0 })),
    validate: (r) => req(r, ["Item Code", "Warehouse"]) ?? num(r, ["Qty", "Rate"]),
  },
  {
    id: "attendance",
    name: "Attendance (Manual/Device Dump)",
    description: "Bulk attendance from standalone biometric devices or manual registers.",
    columns: [
      { header: "Emp ID", key: "Emp ID", width: 12 },
      { header: "Date", key: "Date", width: 12 },
      { header: "Check In", key: "Check In", width: 10 },
      { header: "Check Out", key: "Check Out", width: 10 },
      { header: "Shift", key: "Shift", width: 8 },
    ],
    sample: { "Emp ID": "EMP-0412", Date: "2026-07-16", "Check In": "05:52", "Check Out": "14:05", Shift: "A" },
    currentData: () => employees.filter((e) => e.checkIn !== "—").map((e) => ({ "Emp ID": e.id, Date: "2026-07-16", "Check In": e.checkIn, "Check Out": "", Shift: e.shift })),
    validate: (r) => req(r, ["Emp ID", "Date", "Check In"]),
  },
  {
    id: "yarn-lots",
    name: "Yarn Lots (Stock Take)",
    description: "Physical yarn lot verification — count, weight, cones and rack location.",
    columns: [
      { header: "Lot", key: "Lot", width: 10 },
      { header: "Count", key: "Count", width: 14 },
      { header: "Weight Kg", key: "Weight Kg", width: 12 },
      { header: "Cones", key: "Cones", width: 10 },
      { header: "Location", key: "Location", width: 14 },
    ],
    sample: { Lot: "L-2292", Count: "30s Combed", "Weight Kg": 8200, Cones: 4335, Location: "YW-1 / R-14" },
    currentData: () => yarnLots.map((l) => ({ Lot: l.lot, Count: l.count, "Weight Kg": l.weightKg, Cones: l.cones, Location: l.location })),
    validate: (r) => req(r, ["Lot", "Count"]) ?? num(r, ["Weight Kg", "Cones"]),
  },
  {
    id: "coa-opening",
    name: "Ledger Opening Balances",
    description: "Chart-of-accounts opening balances for go-live / new financial year.",
    columns: [
      { header: "Account Code", key: "Account Code", width: 14 },
      { header: "Account Name", key: "Account Name", width: 26 },
      { header: "Group", key: "Group", width: 18 },
      { header: "Debit", key: "Debit", width: 14 },
      { header: "Credit", key: "Credit", width: 14 },
    ],
    sample: { "Account Code": "1101", "Account Name": "Sundry Debtors", Group: "Current Assets", Debit: 32750000, Credit: 0 },
    currentData: () => [
      { "Account Code": "3001", "Account Name": "Share Capital", Group: "Equity", Debit: 0, Credit: 120000000 },
      { "Account Code": "1101", "Account Name": "Sundry Debtors", Group: "Current Assets", Debit: 32750000, Credit: 0 },
      { "Account Code": "2101", "Account Name": "Sundry Creditors", Group: "Current Liabilities", Debit: 0, Credit: 18400000 },
      { "Account Code": "1201", "Account Name": "Inventories", Group: "Current Assets", Debit: 84500000, Credit: 0 },
    ],
    validate: (r) => req(r, ["Account Code", "Account Name", "Group"]) ?? num(r, ["Debit", "Credit"]),
  },
];

export function getTemplate(id: string): ImportTemplate | undefined {
  return IMPORT_TEMPLATES.find((t) => t.id === id);
}
