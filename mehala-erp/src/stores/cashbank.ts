"use client";

/**
 * Cash & Bank module (Vyapar-style). Tracks cash-in-hand, bank accounts,
 * deposits/withdrawals/transfers and a cheque register. Every transaction
 * posts a matching voucher into the Finance day book (interlink with the ERP
 * store) so the books stay in sync.
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useErp, nextId as erpNextId } from "./erp";

export type CbType = "Cash In" | "Cash Out" | "Deposit" | "Withdraw" | "Bank Transfer";

export interface CbAccount {
  id: string;
  name: string;
  kind: "Cash" | "Bank";
  accountNo?: string;
  opening: number;
}

export interface CbTxn {
  id: string;
  date: string;
  type: CbType;
  fromAccount: string;
  toAccount?: string;
  amount: number;
  party: string;
  mode: string;
  reference: string;
  note: string;
}

export interface Cheque {
  id: string;
  chequeNo: string;
  party: string;
  bank: string;
  amount: number;
  date: string;
  direction: "Received" | "Issued";
  status: "Pending" | "Cleared" | "Bounced";
}

const ACCOUNTS: CbAccount[] = [
  { id: "cash", name: "Cash in Hand", kind: "Cash", opening: 250000 },
  { id: "hdfc", name: "HDFC Bank", kind: "Bank", accountNo: "CA-2291", opening: 9800000 },
  { id: "icici", name: "ICICI Bank", kind: "Bank", accountNo: "CA-8804", opening: 6400000 },
  { id: "sbi", name: "SBI (Export)", kind: "Bank", accountNo: "CA-5521", opening: 4100000 },
  { id: "axis", name: "Axis Bank OD", kind: "Bank", accountNo: "OD-1104", opening: -12500000 },
];

const TXNS: CbTxn[] = [
  { id: "T1", date: "2026-07-16", type: "Cash In", fromAccount: "Cash in Hand", amount: 120000, party: "Local scrap sale — comber noil", mode: "Cash", reference: "CS-2211", note: "Waste cotton sold" },
  { id: "T2", date: "2026-07-16", type: "Deposit", fromAccount: "Cash in Hand", toAccount: "HDFC Bank", amount: 250000, party: "Self", mode: "Cash Deposit", reference: "DEP-0091", note: "Cash deposit to bank" },
  { id: "T3", date: "2026-07-15", type: "Bank Transfer", fromAccount: "HDFC Bank", toAccount: "ICICI Bank", amount: 2000000, party: "Internal", mode: "NEFT", reference: "TRF-8841", note: "Working capital rebalance" },
  { id: "T4", date: "2026-07-15", type: "Cash Out", fromAccount: "Cash in Hand", amount: 48000, party: "RF-14 spares (local)", mode: "Cash", reference: "EXP-0340", note: "Petty expense" },
  { id: "T5", date: "2026-07-14", type: "Withdraw", fromAccount: "HDFC Bank", toAccount: "Cash in Hand", amount: 150000, party: "Self", mode: "Cash Withdrawal", reference: "WDL-0044", note: "Petty cash refill" },
];

const CHEQUES: Cheque[] = [
  { id: "Q1", chequeNo: "002214", party: "Reliance Polymers", bank: "ICICI CA-8804", amount: 1900000, date: "2026-07-15", direction: "Issued", status: "Pending" },
  { id: "Q2", chequeNo: "551102", party: "Kansal Textiles", bank: "HDFC CA-2291", amount: 5400000, date: "2026-07-12", direction: "Received", status: "Pending" },
  { id: "Q3", chequeNo: "002210", party: "Sri Murugan Transport", bank: "HDFC CA-2291", amount: 310000, date: "2026-07-10", direction: "Issued", status: "Cleared" },
  { id: "Q4", chequeNo: "778401", party: "Balaji Knits", bank: "HDFC CA-2291", amount: 1470000, date: "2026-07-08", direction: "Received", status: "Bounced" },
];

interface CashBankState {
  accounts: CbAccount[];
  txns: CbTxn[];
  cheques: Cheque[];
  addTxn: (t: Omit<CbTxn, "id">) => void;
  setChequeStatus: (id: string, status: Cheque["status"]) => void;
  addCheque: (c: Omit<Cheque, "id">) => void;
  reset: () => void;
}

let seq = 6000;
const uid = (p: string) => `${p}${(seq++).toString(36)}`;

const seed = () => ({ accounts: [...ACCOUNTS], txns: [...TXNS], cheques: [...CHEQUES] });

export const useCashBank = create<CashBankState>()(
  persist(
    (set) => ({
      ...seed(),
      addTxn: (t) => {
        // Interlink: post to the Finance day book.
        const erp = useErp.getState();
        const isReceipt = t.type === "Cash In";
        const isPayment = t.type === "Cash Out";
        const prefix = isReceipt ? "RCP-" : isPayment ? "PMT-" : "CNT-";
        erp.addVoucher({
          date: t.date,
          voucher: erpNextId(prefix, erp.ledgerEntries.filter((l) => l.voucher.startsWith(prefix)).map((l) => ({ id: l.voucher }))),
          type: isReceipt ? "Receipt" : isPayment ? "Payment" : "Contra",
          account: t.toAccount ? `${t.fromAccount} → ${t.toAccount}` : t.fromAccount,
          narration: `${t.type} — ${t.party} (${t.reference})`,
          debit: isReceipt ? t.amount : isPayment ? 0 : t.amount,
          credit: isPayment ? t.amount : isReceipt ? 0 : t.amount,
        });
        set((s) => ({ txns: [{ ...t, id: uid("T") }, ...s.txns] }));
      },
      setChequeStatus: (id, status) =>
        set((s) => ({ cheques: s.cheques.map((c) => (c.id === id ? { ...c, status } : c)) })),
      addCheque: (c) => set((s) => ({ cheques: [{ ...c, id: uid("Q") }, ...s.cheques] })),
      reset: () => set(seed()),
    }),
    { name: "mehala-erp-cashbank-v1" }
  )
);

/** Running balance per account = opening + inflows − outflows. */
export function accountBalance(state: CashBankState, accountName: string): number {
  const acc = state.accounts.find((a) => a.name === accountName);
  let bal = acc?.opening ?? 0;
  for (const t of state.txns) {
    if (t.type === "Cash In" && t.fromAccount === accountName) bal += t.amount;
    if (t.type === "Cash Out" && t.fromAccount === accountName) bal -= t.amount;
    if ((t.type === "Deposit" || t.type === "Withdraw" || t.type === "Bank Transfer")) {
      if (t.fromAccount === accountName) bal -= t.amount;
      if (t.toAccount === accountName) bal += t.amount;
    }
  }
  return bal;
}
