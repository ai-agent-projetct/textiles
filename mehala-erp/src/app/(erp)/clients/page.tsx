"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ClientSubnav } from "@/components/client-subnav";
import { ApexChart } from "@/components/charts/apex";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import {
  clientSummary, computeGst, useClients, type ClientProfile,
} from "@/stores/clients";
import { useErp } from "@/stores/erp";
import { useDocflow } from "@/stores/docflow";
import { formatDate, formatINR, formatNumber } from "@/lib/utils";
import {
  Plus, Pencil, ChevronDown, Mail, Phone, MapPin, FileText,
  HandCoins, ReceiptText, Truck,
} from "lucide-react";

type Tab = "Overview" | "Comments" | "Transactions";
type TxnType = "Invoice" | "Payment" | "Credit Note" | "Delivery Challan";

export default function ClientPage() {
  const [selectedId, setSelectedId] = useState("CUS-014");
  const [tab, setTab] = useState<Tab>("Overview");
  const [search, setSearch] = useState("");
  const [newClientOpen, setNewClientOpen] = useState(false);
  const [txnMenuOpen, setTxnMenuOpen] = useState(false);
  const [txnType, setTxnType] = useState<TxnType | null>(null);

  const clients = useClients();
  const push = useToast((s) => s.push);
  const salesOrders = useErp((s) => s.salesOrders);
  const flowDocs = useDocflow((s) => s.docs);

  const profiles = clients.profiles.filter((p) =>
    `${p.name} ${p.company} ${p.customerId}`.toLowerCase().includes(search.toLowerCase())
  );
  const client = clients.profiles.find((p) => p.id === selectedId) ?? clients.profiles[0];
  const summary = useMemo(() => clientSummary(clients, client.name), [clients, client.name]);

  const clientInvoices = clients.invoices.filter((i) => i.customer === client.name);
  const clientPayments = clients.payments.filter((p) => p.customer === client.name);
  const clientCredits = clients.creditNotes.filter((c) => c.customer === client.name);
  const clientChallans = clients.challans.filter((c) => c.customer === client.name);
  const clientOrders = salesOrders.filter((o) => o.customer === client.name);
  const clientFlow = flowDocs.filter((d) => d.partner === client.name);

  // Received-amount chart: monthly totals for FY 2026.
  const monthly = useMemo(() => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const data = new Array(12).fill(0);
    for (const p of clientPayments) {
      const m = new Date(p.date).getMonth();
      data[m] += p.amount;
    }
    return { months, data };
  }, [clientPayments]);

  // Activity timeline (payments + invoices interleaved, newest first).
  const activity = useMemo(() => {
    const events = [
      ...clientPayments.map((p) => ({ date: p.date, kind: "payment" as const, title: "Payment Received", detail: `${formatINR(p.amount)} via ${p.mode} against ${p.invoiceRef}` })),
      ...clientInvoices.map((i) => ({ date: i.date, kind: "invoice" as const, title: `Invoice ${i.status === "Paid" ? "Settled" : "Raised"}`, detail: `${i.invoiceNo} · ${formatINR(i.total)} · ${i.status}` })),
      ...clientChallans.map((c) => ({ date: c.date, kind: "challan" as const, title: "Delivery Challan", detail: `${c.challanNo} · ${c.description}` })),
    ];
    return events.sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);
  }, [clientPayments, clientInvoices, clientChallans]);

  return (
    <>
      <PageHeader
        title="Client Details"
        description="Client master with 360° financials — orders, invoices, challans, payments and credit notes, all interlinked"
      />
      <ClientSubnav />

      <div className="grid gap-4 xl:grid-cols-4">
        {/* Client list */}
        <Card className="flex flex-col p-0 xl:col-span-1">
          <div className="flex items-center justify-between gap-2 border-b p-3">
            <span className="text-xs font-bold">Active Clients ({clients.profiles.filter((p) => p.status === "Active").length})</span>
            <Button size="icon" className="h-7 w-7" onClick={() => setNewClientOpen(true)} aria-label="New client">
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          <div className="border-b p-2">
            <Input placeholder="Search clients…" value={search} onChange={(e) => setSearch(e.target.value)} className="h-8" />
          </div>
          <div className="max-h-[560px] overflow-y-auto p-1.5">
            {profiles.map((p) => {
              const s = clientSummary(clients, p.name);
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedId(p.id)}
                  className={`mb-1 w-full rounded-md border-l-2 p-2.5 text-left transition-colors ${
                    p.id === client.id ? "border-primary bg-primary/10" : "border-transparent hover:bg-muted"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className={`truncate text-xs font-bold ${p.id === client.id ? "text-primary" : ""}`}>{p.name}</p>
                    <Badge tone={p.status === "Active" ? "success" : "muted"}>{p.status}</Badge>
                  </div>
                  <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">
                    {s.outstanding > 0 ? formatINR(s.outstanding, true) : "₹0"} due
                  </p>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Detail panel */}
        <div className="space-y-4 xl:col-span-3">
          {/* Header actions */}
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="flex items-center gap-2">
                {(["Overview", "Comments", "Transactions"] as Tab[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => setTab(t)}
                    className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      tab === t ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => clients.setProfileStatus(client.id, client.status === "Active" ? "Inactive" : "Active")}
                >
                  <Pencil className="h-3.5 w-3.5" /> {client.status === "Active" ? "Mark inactive" : "Reactivate"}
                </Button>
                <div className="relative">
                  <Button size="sm" onClick={() => setTxnMenuOpen((v) => !v)}>
                    New Transaction <ChevronDown className="h-3.5 w-3.5" />
                  </Button>
                  {txnMenuOpen && (
                    <div className="absolute right-0 top-10 z-40 w-48 rounded-lg border bg-card p-1.5 shadow-card-hover">
                      {([
                        { t: "Invoice" as const, icon: FileText },
                        { t: "Payment" as const, icon: HandCoins },
                        { t: "Credit Note" as const, icon: ReceiptText },
                        { t: "Delivery Challan" as const, icon: Truck },
                      ]).map(({ t, icon: Icon }) => (
                        <button
                          key={t}
                          onClick={() => { setTxnType(t); setTxnMenuOpen(false); }}
                          className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-xs font-medium hover:bg-muted"
                        >
                          <Icon className="h-3.5 w-3.5 text-primary" /> {t}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {tab === "Overview" && (
            <>
              {/* Profile + receivables */}
              <div className="grid gap-4 lg:grid-cols-2">
                <Card>
                  <CardContent className="space-y-3 py-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/15 text-sm font-bold text-primary">
                        {client.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                      </div>
                      <div>
                        <h3 className="text-base font-bold">{client.salutation} {client.name}</h3>
                        <p className="text-[11px] text-muted-foreground">{client.company}</p>
                      </div>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <p className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-muted-foreground" /> {client.email}</p>
                      <p className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 text-muted-foreground" /> {client.workPhone} · {client.mobile}</p>
                      <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" /> {client.billingAddress}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 border-t pt-3 text-xs">
                      <Field label="PAN" value={client.pan} />
                      <Field label="GST" value={client.gst} />
                      <Field label="Vendor Code" value={client.vendorCode} />
                      <Field label="Customer ID" value={client.customerId} />
                      <Field label="Business License" value={client.businessLicense} />
                      <Field label="Account Type" value={client.accountType} />
                      <Field label="Payment Terms" value={client.paymentTerms} />
                      <Field label="Language" value={client.language} />
                    </div>
                    <div className="border-t pt-3">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Contact Persons</p>
                      {client.contacts.map((c) => (
                        <p key={c.name} className="text-xs"><span className="font-semibold">{c.name}</span> — {c.role} · {c.phone}</p>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <div className="space-y-4">
                  <Card>
                    <CardContent className="py-4">
                      <div className="flex items-center justify-between">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Receivables</p>
                        <Badge tone="muted">{client.currency}</Badge>
                      </div>
                      <p className="mt-1 text-2xl font-bold">{formatINR(summary.outstanding)}</p>
                      <p className="text-[11px] text-muted-foreground">Pay due: {client.paymentTerms}</p>
                      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                        <Stat label="Invoices" value={`${summary.invoiceCount}`} />
                        <Stat label="Billed" value={formatINR(summary.billed, true)} />
                        <Stat label="Paid" value={formatINR(summary.paid, true)} tone="success" />
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="py-4">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Received Amount — 2026</p>
                      <ApexChart
                        type="bar"
                        height={180}
                        series={[{ name: "Received", data: monthly.data }]}
                        options={{
                          xaxis: { categories: monthly.months },
                          plotOptions: { bar: { borderRadius: 3, columnWidth: "55%" } },
                          colors: ["#6366f1"],
                        }}
                      />
                    </CardContent>
                  </Card>
                </div>
              </div>

              {/* Activity timeline */}
              <Card>
                <CardContent className="py-4">
                  <p className="mb-3 text-xs font-bold">Recent Activity</p>
                  <div className="space-y-3">
                    {activity.map((e, i) => (
                      <div key={i} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <span className={`h-2.5 w-2.5 rounded-full ${e.kind === "payment" ? "bg-success" : e.kind === "invoice" ? "bg-primary" : "bg-warning"}`} />
                          {i < activity.length - 1 && <span className="my-0.5 w-px flex-1 bg-border" />}
                        </div>
                        <div className="pb-1">
                          <p className="text-xs font-semibold">{e.title}</p>
                          <p className="text-[11px] text-muted-foreground">{e.detail}</p>
                          <p className="text-[10px] text-muted-foreground">{formatDate(e.date)}</p>
                        </div>
                      </div>
                    ))}
                    {activity.length === 0 && <p className="py-4 text-center text-xs text-muted-foreground">No activity yet.</p>}
                  </div>
                </CardContent>
              </Card>
            </>
          )}

          {tab === "Comments" && (
            <Card>
              <CardContent className="py-4">
                <p className="mb-3 text-xs font-bold">Comments & Remarks</p>
                <div className="rounded-md border bg-muted/40 p-3 text-xs leading-relaxed">{client.remarks}</div>
                <div className="mt-3 space-y-2">
                  {clientCredits.map((c) => (
                    <div key={c.id} className="rounded-md border border-warning/40 bg-warning/5 p-2.5 text-xs">
                      <span className="font-semibold">{c.cnNo}</span> · {c.reason} · {formatINR(c.amount, true)}
                    </div>
                  ))}
                  {clientOrders.map((o) => (
                    <div key={o.id} className="rounded-md border p-2.5 text-xs">
                      <span className="font-semibold">{o.id}</span> — {o.product} · {formatNumber(o.qtyKg)} kg · {o.status}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {tab === "Transactions" && (
            <div className="space-y-4">
              <TxnBlock title="Sales Orders" href="/sales" empty={clientOrders.length === 0}>
                {clientOrders.map((o) => (
                  <TR key={o.id}>
                    <TD className="font-semibold text-primary">{o.id}</TD>
                    <TD>{o.product}</TD>
                    <TD className="text-right">{formatINR(o.amount, true)}</TD>
                    <TD><Badge tone={statusTone(o.status)}>{o.status}</Badge></TD>
                  </TR>
                ))}
              </TxnBlock>
              <TxnBlock title="Invoices" href="/clients/invoices" empty={clientInvoices.length === 0}>
                {clientInvoices.map((i) => (
                  <TR key={i.id}>
                    <TD className="font-semibold text-primary">{i.invoiceNo}</TD>
                    <TD>{i.orderNo} · due {formatDate(i.dueDate)}</TD>
                    <TD className="text-right">{formatINR(i.total, true)}</TD>
                    <TD><Badge tone={statusTone(i.status)}>{i.status}</Badge></TD>
                  </TR>
                ))}
              </TxnBlock>
              <TxnBlock title="Payments Received" href="/clients/payments" empty={clientPayments.length === 0}>
                {clientPayments.map((p) => (
                  <TR key={p.id}>
                    <TD className="font-semibold text-primary">{p.receiptNo}</TD>
                    <TD>{p.mode} · {p.invoiceRef}</TD>
                    <TD className="text-right text-success">{formatINR(p.amount, true)}</TD>
                    <TD><Badge tone="success">Received</Badge></TD>
                  </TR>
                ))}
              </TxnBlock>
              <TxnBlock title="Delivery Challans" href="/clients/challans" empty={clientChallans.length === 0}>
                {clientChallans.map((c) => (
                  <TR key={c.id}>
                    <TD className="font-semibold text-primary">{c.challanNo}</TD>
                    <TD>{c.description}</TD>
                    <TD className="text-right">{formatNumber(c.qtyKg)} kg</TD>
                    <TD><Badge tone={statusTone(c.status)}>{c.status}</Badge></TD>
                  </TR>
                ))}
              </TxnBlock>
            </div>
          )}
        </div>
      </div>

      {newClientOpen && <NewClientModal onClose={() => setNewClientOpen(false)} onCreated={(id) => setSelectedId(id)} />}
      {txnType && (
        <TxnModal
          type={txnType}
          client={client}
          onClose={() => setTxnType(null)}
        />
      )}
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: "success" }) {
  return (
    <div className="rounded-md bg-muted/50 p-2">
      <p className={`text-sm font-bold ${tone === "success" ? "text-success" : ""}`}>{value}</p>
      <p className="text-[10px] text-muted-foreground">{label}</p>
    </div>
  );
}

function TxnBlock({ title, href, empty, children }: { title: string; href: string; empty: boolean; children: React.ReactNode }) {
  return (
    <Card>
      <CardContent className="py-3">
        <div className="mb-2 flex items-center justify-between">
          <p className="text-xs font-bold">{title}</p>
          <Link href={href} className="text-[11px] font-semibold text-primary hover:underline">Open →</Link>
        </div>
        {empty ? (
          <p className="py-3 text-center text-xs text-muted-foreground">None on record.</p>
        ) : (
          <Table><TBody>{children}</TBody></Table>
        )}
      </CardContent>
    </Card>
  );
}

function NewClientModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const addProfile = useClients((s) => s.addProfile);
  const profiles = useClients((s) => s.profiles);
  const push = useToast((s) => s.push);
  return (
    <FormModal
      title="New Client"
      description="Full client master — same fields as the Client Details form."
      submitLabel="Save client"
      onClose={onClose}
      fields={[
        { name: "name", label: "Client / Company name", required: true },
        { name: "email", label: "Email address", required: true },
        { name: "mobile", label: "Mobile", required: true },
        { name: "pan", label: "PAN", placeholder: "AAAAA0000A" },
        { name: "gst", label: "GST Number", placeholder: "15-char GSTIN" },
        { name: "accountType", label: "Account type", type: "select", options: ["Domestic", "Export"] },
        { name: "paymentTerms", label: "Payment terms", type: "select", options: ["Due on Receipt", "Net 15", "Net 30", "Net 45", "Net 60", "Net 90"] },
        { name: "billingAddress", label: "Billing address", type: "textarea", required: true },
      ]}
      onSubmit={(v) => {
        if (v.gst && v.gst.trim().length !== 15) return "GST Number must be 15 characters.";
        const n = 100 + profiles.length;
        const id = `CUS-${String(n).padStart(3, "0")}`;
        const mode = v.accountType === "Export" ? "export" : v.gst.startsWith("33") || !v.gst ? "intra" : "inter";
        addProfile({
          id, salutation: "M/s", name: v.name, company: v.name,
          email: v.email, workPhone: "—", mobile: v.mobile,
          pan: v.pan || "—", gst: v.gst || "—", vendorCode: `MCT-${id}`, customerId: id,
          businessLicense: "—", accountType: v.accountType as ClientProfile["accountType"],
          paymentTerms: v.paymentTerms as ClientProfile["paymentTerms"], language: "Tamil", currency: "INR",
          billingAddress: v.billingAddress, shippingAddress: "Same as billing",
          contacts: [], remarks: "New client — onboarding in progress.", status: "Active",
          gstMode: mode as ClientProfile["gstMode"],
        });
        onCreated(id);
        push(`${v.name} created`, `${id} · ${v.accountType} · ${v.paymentTerms}. Available across Sales, Invoices and 360°.`);
      }}
    />
  );
}

function TxnModal({ type, client, onClose }: { type: TxnType; client: ClientProfile; onClose: () => void }) {
  const clients = useClients();
  const push = useToast((s) => s.push);
  const openInvoices = clients.invoices.filter((i) => i.customer === client.name && i.balanceDue > 0);

  if (type === "Invoice") {
    return (
      <FormModal
        title={`New Invoice — ${client.name}`}
        description="GST is computed from the client's state (CGST+SGST / IGST / export)."
        submitLabel="Raise invoice"
        onClose={onClose}
        fields={[
          { name: "orderNo", label: "Order / SO reference", required: true, placeholder: "SO-1192" },
          { name: "basic", label: "Basic amount (₹)", type: "number", required: true },
          { name: "dueDate", label: "Due date", type: "date", required: true, defaultValue: "2026-09-01" },
        ]}
        onSubmit={(v) => {
          const basic = Number(v.basic);
          const g = computeGst(basic, client.gstMode);
          const invoiceNo = `INV-${8845 + clients.invoices.length}`;
          clients.addInvoice({ date: "2026-07-17", invoiceNo, orderNo: v.orderNo, customer: client.name, status: "Pending", dueDate: v.dueDate, basic, cgst: g.cgst, sgst: g.sgst, igst: g.igst, total: g.total, balanceDue: g.total });
          push(`${invoiceNo} raised`, `${client.name} · basic ${formatINR(basic, true)} + GST = ${formatINR(g.total, true)}. IRN queued; balance due tracked.`);
        }}
      />
    );
  }
  if (type === "Payment") {
    return (
      <FormModal
        title={`Record Payment — ${client.name}`}
        description="Reduces the invoice balance and posts a receipt voucher to Finance."
        submitLabel="Record payment"
        onClose={onClose}
        fields={[
          { name: "invoiceRef", label: "Against invoice", type: "select", options: openInvoices.length ? openInvoices.map((i) => `${i.invoiceNo} (${formatINR(i.balanceDue, true)} due)`) : ["— no open invoices —"], required: true },
          { name: "amount", label: "Amount (₹)", type: "number", required: true },
          { name: "mode", label: "Mode", type: "select", options: ["NEFT", "RTGS", "UPI", "Cheque", "Cash"] },
          { name: "bank", label: "Deposit to", type: "select", options: ["HDFC CA-2291", "ICICI CA-8804", "SBI CA-5521"] },
          { name: "reference", label: "UTR / Cheque no", required: true },
        ]}
        onSubmit={(v) => {
          if (openInvoices.length === 0) return "No open invoices for this client.";
          const invoiceNo = v.invoiceRef.split(" ")[0];
          clients.recordPayment({ date: "2026-07-17", receiptNo: `RCP-${4472 + clients.payments.length}`, customer: client.name, invoiceRef: invoiceNo, mode: v.mode as "NEFT", reference: v.reference, amount: Number(v.amount), bank: v.bank });
          push(`Payment recorded — ${client.name}`, `${formatINR(Number(v.amount), true)} against ${invoiceNo}. Balance reduced; receipt voucher posted to the Day Book.`);
        }}
      />
    );
  }
  if (type === "Credit Note") {
    return (
      <FormModal
        title={`New Credit Note — ${client.name}`}
        submitLabel="Issue credit note"
        onClose={onClose}
        fields={[
          { name: "invoiceRef", label: "Against invoice", type: "select", options: openInvoices.length ? openInvoices.map((i) => i.invoiceNo) : ["—"], required: true },
          { name: "amount", label: "Amount (₹)", type: "number", required: true },
          { name: "reason", label: "Reason", required: true },
        ]}
        onSubmit={(v) => {
          clients.addCreditNote({ date: "2026-07-17", cnNo: `CN-${45 + clients.creditNotes.length}`, customer: client.name, invoiceRef: v.invoiceRef, reason: v.reason, amount: Number(v.amount), status: "Open" });
          push(`Credit note issued`, `${client.name} · ${formatINR(Number(v.amount), true)} against ${v.invoiceRef}. Balance due reduced.`);
        }}
      />
    );
  }
  return (
    <FormModal
      title={`New Delivery Challan — ${client.name}`}
      submitLabel="Create challan"
      onClose={onClose}
      fields={[
        { name: "soRef", label: "Sales order", required: true, placeholder: "SO-1192" },
        { name: "description", label: "Goods description", required: true },
        { name: "qty", label: "Quantity (kg)", type: "number", required: true },
        { name: "vehicle", label: "Vehicle no", required: true },
      ]}
      onSubmit={(v) => {
        clients.addChallan({ date: "2026-07-17", challanNo: `DC-${764 + clients.challans.length}`, customer: client.name, soRef: v.soRef, description: v.description, qtyKg: Number(v.qty), vehicle: v.vehicle, status: "Delivered" });
        push(`Challan created`, `${client.name} · ${v.description}. Convert to invoice from Delivery Challan tab.`);
      }}
    />
  );
}
