"use client";

/**
 * Client Details store — mirrors the Trionova "Client Details" module
 * (Client master, Sales Orders, Client Invoice, Delivery Challan, Payment
 * Received, Credit Notes) adapted for Mehala's textile business.
 *
 * Interlinks with the main ERP store: recording a payment posts a receipt
 * voucher into the Finance day book, and a delivery challan can be copied
 * into a client invoice (SAP-style). Every record carries the customer name
 * so the whole 360° view assembles from one place.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useErp, nextId as erpNextId } from "./erp";

export type PayTerm = "Due on Receipt" | "Net 15" | "Net 30" | "Net 45" | "Net 60" | "Net 90";

export interface ContactPerson {
  name: string;
  role: string;
  phone: string;
  email: string;
}

export interface ClientProfile {
  id: string;
  salutation: string;
  name: string;
  company: string;
  email: string;
  workPhone: string;
  mobile: string;
  pan: string;
  gst: string;
  vendorCode: string;
  customerId: string;
  businessLicense: string;
  accountType: "Domestic" | "Export";
  paymentTerms: PayTerm;
  language: string;
  currency: string;
  billingAddress: string;
  shippingAddress: string;
  contacts: ContactPerson[];
  remarks: string;
  status: "Active" | "Inactive";
  /** intra-state (CGST+SGST), inter-state (IGST) or export (0). */
  gstMode: "intra" | "inter" | "export";
}

export interface ClientInvoice {
  id: string;
  date: string;
  invoiceNo: string;
  orderNo: string;
  customer: string;
  status: "Pending" | "Paid" | "Overdue";
  dueDate: string;
  basic: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
  balanceDue: number;
}

export interface DeliveryChallan {
  id: string;
  date: string;
  challanNo: string;
  customer: string;
  soRef: string;
  description: string;
  qtyKg: number;
  vehicle: string;
  status: "Pending" | "Delivered" | "Invoiced";
}

export interface PaymentReceived {
  id: string;
  date: string;
  receiptNo: string;
  customer: string;
  invoiceRef: string;
  mode: "NEFT" | "RTGS" | "UPI" | "Cheque" | "Cash";
  reference: string;
  amount: number;
  bank: string;
}

export interface CreditNote {
  id: string;
  date: string;
  cnNo: string;
  customer: string;
  invoiceRef: string;
  reason: string;
  amount: number;
  status: "Open" | "Adjusted";
}

// GST helper — yarn is 5% (2.5+2.5 intra / 5 IGST inter / 0 export).
export function computeGst(basic: number, mode: ClientProfile["gstMode"]) {
  if (mode === "export") return { cgst: 0, sgst: 0, igst: 0, total: basic };
  if (mode === "inter") {
    const igst = Math.round(basic * 0.05);
    return { cgst: 0, sgst: 0, igst, total: basic + igst };
  }
  const cgst = Math.round(basic * 0.025);
  const sgst = Math.round(basic * 0.025);
  return { cgst, sgst, igst: 0, total: basic + cgst + sgst };
}

const PROFILES: ClientProfile[] = [
  {
    id: "CUS-014", salutation: "M/s", name: "Sri Ganga Fabrics", company: "Sri Ganga Fabrics Pvt Ltd",
    email: "accounts@srigangafabrics.in", workPhone: "0421-2234567", mobile: "+91 98430 11234",
    pan: "AABCS4471Q", gst: "33AABCS4471Q1ZP", vendorCode: "MCT-C-014", customerId: "CUS-014",
    businessLicense: "TN/TUP/2019/4471", accountType: "Domestic", paymentTerms: "Net 45", language: "Tamil",
    currency: "INR", billingAddress: "12 Kumaran Rd, Tiruppur 641604, Tamil Nadu",
    shippingAddress: "Knitting Unit, SIDCO Industrial Estate, Tiruppur 641603",
    contacts: [{ name: "R. Gopal", role: "Purchase Head", phone: "+91 98430 11234", email: "gopal@srigangafabrics.in" }],
    remarks: "Long-standing hosiery buyer. Prefers 30s/40s combed. Joint QC on bulk lots.",
    status: "Active", gstMode: "intra",
  },
  {
    id: "CUS-022", salutation: "M/s", name: "Kansal Textiles", company: "Kansal Textiles Ltd",
    email: "payments@kansaltextiles.com", workPhone: "0161-2445588", mobile: "+91 98140 55221",
    pan: "AAACK7719L", gst: "03AAACK7719L1ZM", vendorCode: "MCT-C-022", customerId: "CUS-022",
    businessLicense: "PB/LDH/2016/7719", accountType: "Domestic", paymentTerms: "Net 60", language: "Hindi",
    currency: "INR", billingAddress: "88 Industrial Area A, Ludhiana 141003, Punjab",
    shippingAddress: "Weaving Div, Focal Point Phase 5, Ludhiana 141010",
    contacts: [{ name: "H. Kansal", role: "Director", phone: "+91 98140 55221", email: "hk@kansaltextiles.com" }],
    remarks: "Inter-state (IGST). Payment discipline needs watching — currently 12 days over terms.",
    status: "Active", gstMode: "inter",
  },
  {
    id: "CUS-031", salutation: "M/s", name: "Ravenna SpA", company: "Ravenna Tessuti SpA",
    email: "import@ravenna-spa.it", workPhone: "+39 02 5544 1122", mobile: "+39 335 118 2210",
    pan: "—", gst: "—", vendorCode: "MCT-C-031", customerId: "CUS-031",
    businessLicense: "IT-MI-2018-5521", accountType: "Export", paymentTerms: "Net 90", language: "English",
    currency: "EUR / INR", billingAddress: "Via del Tessile 14, 20121 Milano, Italy",
    shippingAddress: "Port of Genoa — consignee via CHA, Tuticorin export",
    contacts: [{ name: "H. Weber", role: "Sourcing Manager", phone: "+39 335 118 2210", email: "weber@ravenna-spa.it" }],
    remarks: "Export under LUT (0 GST). Organic 30s programme. Documentation via CHA.",
    status: "Active", gstMode: "export",
  },
  {
    id: "CUS-009", salutation: "M/s", name: "Meenakshi Mills", company: "Meenakshi Spinning Mills",
    email: "finance@meenakshimills.in", workPhone: "0452-2678900", mobile: "+91 94430 77812",
    pan: "AAACM8812K", gst: "33AAACM8812K1ZH", vendorCode: "MCT-C-009", customerId: "CUS-009",
    businessLicense: "TN/MDU/2011/8812", accountType: "Domestic", paymentTerms: "Net 30", language: "Tamil",
    currency: "INR", billingAddress: "45 Mill Rd, Madurai 625016, Tamil Nadu",
    shippingAddress: "Doubling Unit, Kappalur SIPCOT, Madurai 625008",
    contacts: [{ name: "S. Meenakshi", role: "MD", phone: "+91 94430 77812", email: "md@meenakshimills.in" }],
    remarks: "Doubling job-work + 2/60s buyer. Reliable payer, best rating.",
    status: "Active", gstMode: "intra",
  },
  {
    id: "CUS-027", salutation: "M/s", name: "Balaji Knits", company: "Balaji Knits",
    email: "accounts@balajiknits.in", workPhone: "0421-2299001", mobile: "+91 90470 33221",
    pan: "AABFB6641R", gst: "33AABFB6641R1ZC", vendorCode: "MCT-C-027", customerId: "CUS-027",
    businessLicense: "TN/TUP/2020/6641", accountType: "Domestic", paymentTerms: "Net 45", language: "Tamil",
    currency: "INR", billingAddress: "7 Perumal Koil St, Tiruppur 641601, Tamil Nadu",
    shippingAddress: "Same as billing",
    contacts: [{ name: "B. Anand", role: "Proprietor", phone: "+91 90470 33221", email: "anand@balajiknits.in" }],
    remarks: "34s carded buyer. 31 days overdue on INV-8760 — credit hold recommended.",
    status: "Active", gstMode: "intra",
  },
];

const INVOICES: ClientInvoice[] = [
  { id: "I1", date: "2026-07-10", invoiceNo: "INV-8841", orderNo: "SO-1190", customer: "Sri Ganga Fabrics", status: "Paid", dueDate: "2026-08-24", basic: 1752380, cgst: 43810, sgst: 43810, igst: 0, total: 1840000, balanceDue: 0 },
  { id: "I2", date: "2026-07-16", invoiceNo: "INV-8845", orderNo: "SO-1192", customer: "Sri Ganga Fabrics", status: "Pending", dueDate: "2026-08-30", basic: 6285714, cgst: 157143, sgst: 157143, igst: 0, total: 6600000, balanceDue: 6600000 },
  { id: "I3", date: "2026-06-05", invoiceNo: "INV-8802", orderNo: "SO-1180", customer: "Kansal Textiles", status: "Overdue", dueDate: "2026-07-04", basic: 5142857, cgst: 0, sgst: 0, igst: 257143, total: 5400000, balanceDue: 5400000 },
  { id: "I4", date: "2026-07-10", invoiceNo: "INV-8838", orderNo: "SO-1189", customer: "Kansal Textiles", status: "Pending", dueDate: "2026-09-08", basic: 5523810, cgst: 0, sgst: 0, igst: 276190, total: 5800000, balanceDue: 5800000 },
  { id: "I5", date: "2026-07-08", invoiceNo: "EXP-0221", orderNo: "SO-1191", customer: "Ravenna SpA", status: "Pending", dueDate: "2026-10-06", basic: 6500000, cgst: 0, sgst: 0, igst: 0, total: 6500000, balanceDue: 6500000 },
  { id: "I6", date: "2026-07-16", invoiceNo: "INV-8844", orderNo: "SO-1190", customer: "Meenakshi Mills", status: "Pending", dueDate: "2026-08-15", basic: 2000000, cgst: 50000, sgst: 50000, igst: 0, total: 2100000, balanceDue: 2100000 },
  { id: "I7", date: "2026-06-15", invoiceNo: "INV-8760", orderNo: "SO-1170", customer: "Balaji Knits", status: "Overdue", dueDate: "2026-06-15", basic: 1400000, cgst: 35000, sgst: 35000, igst: 0, total: 1470000, balanceDue: 1470000 },
  { id: "I8", date: "2026-07-10", invoiceNo: "INV-8788", orderNo: "SO-1188", customer: "Balaji Knits", status: "Pending", dueDate: "2026-08-24", basic: 2933333, cgst: 73333, sgst: 73333, igst: 0, total: 3080000, balanceDue: 3080000 },
];

const CHALLANS: DeliveryChallan[] = [
  { id: "D1", date: "2026-07-16", challanNo: "DC-0761", customer: "Meenakshi Mills", soRef: "SO-1190", description: "2/60s Doubled — 12,000 kg", qtyKg: 12000, vehicle: "TN 39 CQ 4821", status: "Invoiced" },
  { id: "D2", date: "2026-07-16", challanNo: "DC-0762", customer: "Balaji Knits", soRef: "SO-1188", description: "34s Carded Hosiery — 9,000 kg", qtyKg: 9000, vehicle: "TN 39 BT 1174", status: "Delivered" },
  { id: "D3", date: "2026-07-16", challanNo: "DC-0763", customer: "Sri Ganga Fabrics", soRef: "SO-1192", description: "30s Combed — 8,400 kg (part)", qtyKg: 8400, vehicle: "TN 66 AD 7719", status: "Pending" },
  { id: "D4", date: "2026-07-15", challanNo: "DC-0760", customer: "Ravenna SpA", soRef: "SO-1191", description: "20s OE — 12,000 kg (export adv)", qtyKg: 12000, vehicle: "Container MSKU-77", status: "Delivered" },
];

const PAYMENTS: PaymentReceived[] = [
  { id: "P1", date: "2026-07-16", receiptNo: "RCP-4471", customer: "Sri Ganga Fabrics", invoiceRef: "INV-8841", mode: "NEFT", reference: "HD8841022", amount: 1840000, bank: "HDFC CA-2291" },
  { id: "P2", date: "2026-07-13", receiptNo: "RCP-4470", customer: "Ravenna SpA", invoiceRef: "EXP-0221 (adv)", mode: "RTGS", reference: "SB5521904", amount: 3924000, bank: "SBI CA-5521" },
];

const CREDIT_NOTES: CreditNote[] = [
  { id: "C1", date: "2026-07-05", cnNo: "CN-0044", customer: "Balaji Knits", invoiceRef: "INV-8760", reason: "Cone weight variation adjustment (complaint CMP-117)", amount: 42000, status: "Open" },
  { id: "C2", date: "2026-06-28", cnNo: "CN-0043", customer: "Kansal Textiles", invoiceRef: "INV-8802", reason: "Agreed rate difference — 0.5%", amount: 25714, status: "Adjusted" },
];

let seq = 9000;
const uid = (p: string) => `${p}${(seq++).toString(36)}`;

interface ClientsState {
  profiles: ClientProfile[];
  invoices: ClientInvoice[];
  challans: DeliveryChallan[];
  payments: PaymentReceived[];
  creditNotes: CreditNote[];

  addProfile: (p: ClientProfile) => void;
  setProfileStatus: (id: string, status: ClientProfile["status"]) => void;
  addInvoice: (inv: Omit<ClientInvoice, "id">) => void;
  addChallan: (c: Omit<DeliveryChallan, "id">) => void;
  invoiceChallan: (challanId: string) => void;
  recordPayment: (p: Omit<PaymentReceived, "id">) => void;
  addCreditNote: (c: Omit<CreditNote, "id">) => void;
  reset: () => void;
}

const seed = () => ({
  profiles: [...PROFILES],
  invoices: [...INVOICES],
  challans: [...CHALLANS],
  payments: [...PAYMENTS],
  creditNotes: [...CREDIT_NOTES],
});

export const useClients = create<ClientsState>()(
  persist(
    (set) => ({
      ...seed(),

      addProfile: (p) => set((s) => ({ profiles: [p, ...s.profiles] })),
      setProfileStatus: (id, status) =>
        set((s) => ({ profiles: s.profiles.map((p) => (p.id === id ? { ...p, status } : p)) })),

      addInvoice: (inv) => set((s) => ({ invoices: [{ ...inv, id: uid("I") }, ...s.invoices] })),

      addChallan: (c) => set((s) => ({ challans: [{ ...c, id: uid("D") }, ...s.challans] })),

      invoiceChallan: (challanId) =>
        set((s) => {
          const ch = s.challans.find((c) => c.id === challanId);
          if (!ch || ch.status === "Invoiced") return s;
          const profile = s.profiles.find((p) => p.name === ch.customer);
          const basic = ch.qtyKg * 292; // indicative rate/kg
          const g = computeGst(basic, profile?.gstMode ?? "intra");
          const invoiceNo = `INV-${8845 + s.invoices.length}`;
          const inv: ClientInvoice = {
            id: uid("I"), date: "2026-07-17", invoiceNo, orderNo: ch.soRef, customer: ch.customer,
            status: "Pending", dueDate: "2026-09-01", basic, cgst: g.cgst, sgst: g.sgst, igst: g.igst,
            total: g.total, balanceDue: g.total,
          };
          return {
            invoices: [inv, ...s.invoices],
            challans: s.challans.map((c) => (c.id === challanId ? { ...c, status: "Invoiced" as const } : c)),
          };
        }),

      recordPayment: (p) => {
        // Interlink: post a receipt voucher into the Finance day book.
        const erp = useErp.getState();
        erp.addVoucher({
          date: p.date,
          voucher: erpNextId("RCP-", erp.ledgerEntries.filter((l) => l.voucher.startsWith("RCP-")).map((l) => ({ id: l.voucher }))),
          type: "Receipt",
          account: p.bank,
          narration: `Payment recd — ${p.customer} (${p.invoiceRef}) via ${p.mode} ${p.reference}`,
          debit: p.amount,
          credit: 0,
        });
        set((s) => {
          const payment: PaymentReceived = { ...p, id: uid("P") };
          const invoices = s.invoices.map((inv) => {
            if (inv.invoiceNo !== p.invoiceRef) return inv;
            const balanceDue = Math.max(0, inv.balanceDue - p.amount);
            return { ...inv, balanceDue, status: balanceDue === 0 ? ("Paid" as const) : inv.status };
          });
          return { payments: [payment, ...s.payments], invoices };
        });
      },

      addCreditNote: (c) =>
        set((s) => {
          const cn: CreditNote = { ...c, id: uid("C") };
          const invoices = s.invoices.map((inv) =>
            inv.invoiceNo === c.invoiceRef
              ? { ...inv, balanceDue: Math.max(0, inv.balanceDue - c.amount) }
              : inv
          );
          return { creditNotes: [cn, ...s.creditNotes], invoices };
        }),

      reset: () => set(seed()),
    }),
    { name: "mehala-erp-clients-v1" }
  )
);

/** Aggregate billing figures per client for the master list & dashboard. */
export function clientSummary(state: ClientsState, customer: string) {
  const invs = state.invoices.filter((i) => i.customer === customer);
  const billed = invs.reduce((s, i) => s + i.total, 0);
  const outstanding = invs.reduce((s, i) => s + i.balanceDue, 0);
  const paid = billed - outstanding;
  const overdue = invs.filter((i) => i.status === "Overdue").length;
  const lastInvoice = invs.map((i) => i.date).sort().at(-1) ?? "—";
  return { invoiceCount: invs.length, billed, paid, outstanding, overdue, lastInvoice };
}
