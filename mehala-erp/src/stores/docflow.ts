"use client";

/**
 * SAP Business One-style document flow engine.
 *
 * Every transactional document links to its base and target documents,
 * forming the chain shown on the Business Flow map:
 *   Sales:    Quotation → Sales Order → Delivery Note → AR Invoice → Incoming Payment
 *   Purchase: Purchase Request → Purchase Quotation → Purchase Order →
 *             Goods Receipt PO → AP Invoice → Outgoing Payment
 * "Copy To" creates the successor with references both ways (SAP B1's
 * Copy To / Copy From), and the Relationship Map renders the whole chain.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

export type DocType =
  | "Sales Quotation"
  | "Sales Order"
  | "Delivery Note"
  | "AR Invoice"
  | "Incoming Payment"
  | "Purchase Request"
  | "Purchase Quotation"
  | "Purchase Order"
  | "Goods Receipt PO"
  | "AP Invoice"
  | "Outgoing Payment";

export const SALES_CHAIN: DocType[] = [
  "Sales Quotation",
  "Sales Order",
  "Delivery Note",
  "AR Invoice",
  "Incoming Payment",
];

export const PURCHASE_CHAIN: DocType[] = [
  "Purchase Request",
  "Purchase Quotation",
  "Purchase Order",
  "Goods Receipt PO",
  "AP Invoice",
  "Outgoing Payment",
];

export const DOC_PREFIX: Record<DocType, string> = {
  "Sales Quotation": "SQ-",
  "Sales Order": "SO-",
  "Delivery Note": "DN-",
  "AR Invoice": "ARI-",
  "Incoming Payment": "INP-",
  "Purchase Request": "PR-",
  "Purchase Quotation": "PQ-",
  "Purchase Order": "PO-",
  "Goods Receipt PO": "GRN-",
  "AP Invoice": "API-",
  "Outgoing Payment": "OUP-",
};

export function nextDocType(type: DocType): DocType | null {
  const chain = SALES_CHAIN.includes(type) ? SALES_CHAIN : PURCHASE_CHAIN;
  const i = chain.indexOf(type);
  return i >= 0 && i < chain.length - 1 ? chain[i + 1] : null;
}

export interface FlowDoc {
  id: string;
  type: DocType;
  partner: string;
  detail: string;
  amount: number;
  date: string;
  status: "Open" | "Closed";
  baseId?: string;
  targetIds: string[];
}

const SEED_DOCS: FlowDoc[] = [
  // Complete sales chain (closed) — Meenakshi Mills 2/60s
  { id: "SQ-1041", type: "Sales Quotation", partner: "Meenakshi Mills", detail: "2/60s Doubled — 12,000 kg @ ₹398", amount: 4776000, date: "02 Jun 2026", status: "Closed", targetIds: ["SO-1190"] },
  { id: "SO-1190", type: "Sales Order", partner: "Meenakshi Mills", detail: "2/60s Doubled — 12,000 kg", amount: 4776000, date: "05 Jun 2026", status: "Closed", baseId: "SQ-1041", targetIds: ["DN-0761"] },
  { id: "DN-0761", type: "Delivery Note", partner: "Meenakshi Mills", detail: "12,000 kg · TN 39 CQ 4821 · EWB-8867", amount: 4776000, date: "16 Jul 2026", status: "Closed", baseId: "SO-1190", targetIds: ["ARI-8844"] },
  { id: "ARI-8844", type: "AR Invoice", partner: "Meenakshi Mills", detail: "GST 5% · IRN b7e2…9a10", amount: 5014800, date: "16 Jul 2026", status: "Open", baseId: "DN-0761", targetIds: [] },

  // Sales chain in progress — Sri Ganga 30s
  { id: "SQ-1048", type: "Sales Quotation", partner: "Sri Ganga Fabrics", detail: "30s Combed — 42,000 kg @ ₹292", amount: 12264000, date: "18 Jun 2026", status: "Closed", targetIds: ["SO-1192"] },
  { id: "SO-1192", type: "Sales Order", partner: "Sri Ganga Fabrics", detail: "30s Combed — 42,000 kg (31.8T produced)", amount: 12264000, date: "22 Jun 2026", status: "Open", baseId: "SQ-1048", targetIds: [] },

  // Fresh quotation — TexNova trial
  { id: "SQ-1052", type: "Sales Quotation", partner: "TexNova GmbH", detail: "Organic 30s — export trial 5,000 kg", amount: 1710000, date: "14 Jul 2026", status: "Open", targetIds: [] },

  // Complete purchase chain through AP Invoice — SKF bearings
  { id: "PR-0688", type: "Purchase Request", partner: "Engineering (E. Manoj)", detail: "Spindle bearings — 600 nos for RF bank 2", amount: 486000, date: "05 Jul 2026", status: "Closed", targetIds: ["PQ-0412"] },
  { id: "PQ-0412", type: "Purchase Quotation", partner: "SKF Bearings India", detail: "3 quotes compared — SKF L1 lowest", amount: 486000, date: "07 Jul 2026", status: "Closed", baseId: "PR-0688", targetIds: ["PO-2212"] },
  { id: "PO-2212", type: "Purchase Order", partner: "SKF Bearings India", detail: "Spindle bearings — 600 nos", amount: 486000, date: "08 Jul 2026", status: "Closed", baseId: "PQ-0412", targetIds: ["GRN-3305"] },
  { id: "GRN-3305", type: "Goods Receipt PO", partner: "SKF Bearings India", detail: "600/600 received · QC passed", amount: 486000, date: "15 Jul 2026", status: "Closed", baseId: "PO-2212", targetIds: ["API-7781"] },
  { id: "API-7781", type: "AP Invoice", partner: "SKF Bearings India", detail: "Inv SKF/26/8841 · 3-way match ✓", amount: 486000, date: "15 Jul 2026", status: "Open", baseId: "GRN-3305", targetIds: [] },

  // Purchase chain in progress — cotton
  { id: "PR-0692", type: "Purchase Request", partner: "Stores (M. Ibrahim)", detail: "MCU-5 Cotton — 500 bales (18-day cover)", amount: 12000000, date: "16 Jul 2026", status: "Open", targetIds: [] },
];

interface DocflowState {
  docs: FlowDoc[];
  /** SAP B1 "Copy To": create the successor document from a base document. */
  copyTo: (baseId: string) => FlowDoc | null;
  setStatus: (id: string, status: FlowDoc["status"]) => void;
  reset: () => void;
}

export const useDocflow = create<DocflowState>()(
  persist(
    (set, get) => ({
      docs: SEED_DOCS,
      copyTo: (baseId) => {
        const docs = get().docs;
        const base = docs.find((d) => d.id === baseId);
        if (!base || base.status === "Closed") return null;
        const next = nextDocType(base.type);
        if (!next) return null;
        const prefix = DOC_PREFIX[next];
        const max = docs
          .filter((d) => d.id.startsWith(prefix))
          .reduce((m, d) => Math.max(m, parseInt(d.id.slice(prefix.length), 10) || 0), 1000);
        const isPayment = next === "Incoming Payment" || next === "Outgoing Payment";
        const doc: FlowDoc = {
          id: `${prefix}${max + 1}`,
          type: next,
          partner: base.partner,
          detail: isPayment
            ? `Settles ${base.id} in full`
            : `Copied from ${base.id} — ${base.detail}`,
          amount: base.amount,
          date: "17 Jul 2026",
          status: isPayment ? "Closed" : "Open",
          baseId: base.id,
          targetIds: [],
        };
        set({
          docs: [
            doc,
            ...docs.map((d) =>
              d.id === baseId
                ? { ...d, status: "Closed" as const, targetIds: [...d.targetIds, doc.id] }
                : d
            ),
          ],
        });
        return doc;
      },
      setStatus: (id, status) =>
        set((s) => ({ docs: s.docs.map((d) => (d.id === id ? { ...d, status } : d)) })),
      reset: () => set({ docs: SEED_DOCS }),
    }),
    { name: "mehala-erp-docflow-v1" }
  )
);

/** Walks base links up and target links down to build the full chain. */
export function relationshipChain(docs: FlowDoc[], id: string): FlowDoc[] {
  const byId = new Map(docs.map((d) => [d.id, d]));
  let root = byId.get(id);
  if (!root) return [];
  while (root.baseId && byId.get(root.baseId)) root = byId.get(root.baseId)!;
  const chain: FlowDoc[] = [];
  let cur: FlowDoc | undefined = root;
  while (cur) {
    chain.push(cur);
    cur = cur.targetIds.length > 0 ? byId.get(cur.targetIds[0]) : undefined;
  }
  return chain;
}
