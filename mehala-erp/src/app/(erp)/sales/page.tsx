"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FormModal } from "@/components/form-modal";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";
import { SelectWithAdd } from "@/components/select-with-add";
import { useToast } from "@/components/ui/toast";
import { customers } from "@/lib/data";
import { nextId, useErp } from "@/stores/erp";
import { useProducts, composeProduct } from "@/stores/products";
import { formatDate, formatINR, formatNumber } from "@/lib/utils";
import { Handshake, Truck, IndianRupee, ReceiptText, Plus } from "lucide-react";

/** New sales order — separate Product + Count with add-new; returns error string or null. */
function NewSalesOrderModal({
  onClose,
  onCreate,
}: {
  onClose: () => void;
  onCreate: (product: string, customer: string, qty: number, rate: number, due: string) => string | null;
}) {
  const products = useProducts((s) => s.products);
  const counts = useProducts((s) => s.counts);
  const addProduct = useProducts((s) => s.addProduct);
  const addCount = useProducts((s) => s.addCount);

  const [product, setProduct] = useState(products[0]);
  const [count, setCount] = useState(counts[2] ?? counts[0]);
  const [customer, setCustomer] = useState(customers[0].name);
  const [qty, setQty] = useState("");
  const [rate, setRate] = useState("");
  const [due, setDue] = useState("2026-08-14");
  const [error, setError] = useState("");

  const submit = () => {
    if (!qty.trim() || isNaN(Number(qty)) || Number(qty) <= 0) return setError("Enter a valid quantity in kg.");
    if (!rate.trim() || isNaN(Number(rate)) || Number(rate) <= 0) return setError("Enter a valid rate ₹/kg.");
    const err = onCreate(composeProduct(count, product), customer, Number(qty), Number(rate), due);
    if (err) setError(err);
    else onClose();
  };

  return (
    <Modal title="New sales order" description="Product and Count are separate; add new ones with “＋ New”. Credit limit is checked on save." onClose={onClose}>
      <div className="space-y-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-muted-foreground">Customer</label>
          <select value={customer} onChange={(e) => setCustomer(e.target.value)} className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {customers.map((c) => (<option key={c.id} value={c.name}>{c.name}</option>))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <SelectWithAdd label="Product" value={product} onChange={setProduct} options={products} onAdd={addProduct} addLabel="New product" placeholder="e.g. Slub Yarn" required />
          <SelectWithAdd label="Count" value={count} onChange={setCount} options={counts} onAdd={addCount} addLabel="New count" placeholder="e.g. 50s" required />
        </div>
        <div className="rounded-md bg-muted/50 px-3 py-2 text-xs">
          Order product: <span className="font-semibold">{composeProduct(count, product)}</span>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">Qty (kg) <span className="text-danger">*</span></label>
            <Input value={qty} onChange={(e) => { setQty(e.target.value); setError(""); }} placeholder="25000" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">Rate ₹/kg <span className="text-danger">*</span></label>
            <Input value={rate} onChange={(e) => { setRate(e.target.value); setError(""); }} placeholder="292" />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-muted-foreground">Delivery <span className="text-danger">*</span></label>
            <Input type="date" value={due} onChange={(e) => setDue(e.target.value)} />
          </div>
        </div>
        {error && <p className="rounded-md bg-danger/10 px-3 py-2 text-xs font-medium text-danger">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={submit}>Create order</Button>
        </div>
      </div>
    </Modal>
  );
}

export default function SalesPage() {
  const [invoiceOpen, setInvoiceOpen] = useState(false);
  const [newSoOpen, setNewSoOpen] = useState(false);
  const salesOrders = useErp((s) => s.salesOrders);
  const invoices = useErp((s) => s.invoices);
  const addSalesOrder = useErp((s) => s.addSalesOrder);
  const addInvoice = useErp((s) => s.addInvoice);
  const push = useToast((s) => s.push);

  const orderBook = salesOrders
    .filter((o) => o.status !== "Delivered" && o.status !== "Dispatched")
    .reduce((s, o) => s + o.amount, 0);
  const invoiceable = salesOrders.filter(
    (o) => o.status === "Ready to Dispatch" || o.status === "In Production" || o.status === "Confirmed"
  );

  return (
    <>
      <PageHeader
        title="Sales & Dispatch"
        description="Sales orders, invoices, e-way bills, packing lists and vehicle tracking"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setInvoiceOpen(true)}>
              <ReceiptText className="h-4 w-4" /> Raise invoice
            </Button>
            <Button size="sm" onClick={() => setNewSoOpen(true)}>
              <Plus className="h-4 w-4" /> New sales order
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Order Book" value={formatINR(orderBook, true)} icon={Handshake} sub={`${salesOrders.length} orders on file`} />
        <KpiCard label="Sales Today" value={formatINR(6120000 + invoices.reduce((s, i) => s + i.amount, 0), true)} icon={IndianRupee} trend={{ value: "8.7%", up: true }} sub={`${5 + invoices.length} invoices`} tone="success" />
        <KpiCard label="Dispatches Today" value="4" icon={Truck} sub="2 e-way bills generated" tone="info" />
        <KpiCard label="Overdue Receivables" value={formatINR(6870000, true)} icon={ReceiptText} sub="2 customers past credit days" tone="danger" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Sales orders</CardTitle>
          <CardDescription>Linked to production orders; dispatch generates e-way bill, packing list and delivery challan.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>SO</TH><TH>Customer</TH><TH>Product</TH>
                <TH className="text-right">Qty (kg)</TH><TH className="text-right">Rate/kg</TH>
                <TH className="text-right">Amount</TH><TH>Due</TH><TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {salesOrders.map((o) => (
                <TR key={o.id}>
                  <TD className="font-semibold text-primary">{o.id}</TD>
                  <TD className="font-medium">{o.customer}</TD>
                  <TD>{o.product}</TD>
                  <TD className="text-right">{formatNumber(o.qtyKg)}</TD>
                  <TD className="text-right">₹{o.rate}</TD>
                  <TD className="text-right font-semibold">{formatINR(o.amount, true)}</TD>
                  <TD>{formatDate(o.dueDate)}</TD>
                  <TD><Badge tone={statusTone(o.status)}>{o.status}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Today&apos;s dispatch plan</CardTitle>
            <CardDescription>Gate-out with weighbridge & security check-in.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {[
              { veh: "TN 39 CQ 4821", so: "SO-1190", to: "Meenakshi Mills, Madurai", kg: 6000, eway: "EWB-3311 0042 8867", status: "Dispatched" },
              { veh: "TN 39 BT 1174", so: "SO-1188", to: "Balaji Knits, Tiruppur", kg: 9000, eway: "EWB-3311 0042 9102", status: "Loading" },
              { veh: "TN 66 AD 7719", so: "SO-1192 (part)", to: "Sri Ganga Fabrics, Tiruppur", kg: 8400, eway: "pending", status: "Scheduled" },
              { veh: "Container MSKU-77 (CHA)", so: "SO-1191 (adv)", to: "Ravenna SpA — Tuticorin port", kg: 12000, eway: "EWB-3311 0043 0011", status: "Scheduled" },
            ].map((d) => (
              <div key={d.veh} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{d.veh} · {d.so}</p>
                  <p className="truncate text-[11px] text-muted-foreground">{d.to} · {formatNumber(d.kg)} kg · {d.eway}</p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Badge tone={statusTone(d.status)}>{d.status}</Badge>
                  {d.eway === "pending" && (
                    <Button size="sm" className="h-6 px-2 text-[10px]" onClick={() => push("E-way bill generated", `${d.so} · EWB-3311 0043 1240, valid 24 hrs for ${d.to}.`)}>
                      Gen. EWB
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Recent invoices & reminders</CardTitle>
            <CardDescription>E-invoice IRN generated on save; reminder cadence runs automatically.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {invoices.map((inv) => (
              <div key={inv.id} className="flex items-center justify-between gap-3 rounded-md border border-success/30 bg-success/5 p-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold">{inv.id} · {inv.customer}</p>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {formatINR(inv.amount, true)} · IRN {inv.irn} · {inv.date}
                  </p>
                </div>
                <Badge tone="success">Generated</Badge>
              </div>
            ))}
            {[
              { c: "Kansal Textiles", inv: "INV-8802", amt: 5400000, days: 12, ch: "WhatsApp + Email sent today" },
              { c: "Balaji Knits", inv: "INV-8760", amt: 1470000, days: 31, ch: "Escalated to Sales Manager call" },
            ].map((r) => (
              <div key={r.inv} className="rounded-md border border-warning/40 bg-warning/5 p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold">{r.c} · {r.inv}</p>
                  <div className="flex items-center gap-1.5">
                    <Badge tone="danger">{r.days}d overdue</Badge>
                    <Button size="sm" variant="outline" className="h-6 px-2 text-[10px]" onClick={() => push(`Reminder sent to ${r.c}`, `${r.inv} (${formatINR(r.amt, true)}) — WhatsApp + email dispatched; follow-up task logged for the sales desk.`)}>
                      Remind now
                    </Button>
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">{formatINR(r.amt, true)} · {r.ch}</p>
              </div>
            ))}
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Cadence: T-3 (gentle) → T (due) → T+7 (firm) → T+15 (call task) → T+30 (credit hold recommendation).
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Raise invoice */}
      {invoiceOpen && (
        <FormModal
          title="Raise invoice"
          description="Generates the GST invoice and registers the IRN on the e-invoice portal."
          submitLabel="Generate invoice"
          onClose={() => setInvoiceOpen(false)}
          fields={[
            { name: "so", label: "Sales order", type: "select", options: invoiceable.map((o) => `${o.id} — ${o.customer} · ${o.product}`), required: true },
            { name: "qty", label: "Invoice quantity (kg)", type: "number", required: true, placeholder: "part or full quantity" },
          ]}
          onSubmit={(v) => {
            const soId = v.so.split(" — ")[0];
            const so = salesOrders.find((o) => o.id === soId);
            if (!so) return "Sales order not found.";
            const qty = Number(v.qty);
            if (qty <= 0 || qty > so.qtyKg) return `Quantity must be 1–${formatNumber(so.qtyKg)} kg for this order.`;
            const amount = Math.round(qty * so.rate * 1.05);
            const id = nextId("INV-", [...invoices, { id: "INV-8845" }]);
            const irn = Math.random().toString(16).slice(2, 6) + "…" + Math.random().toString(16).slice(2, 6);
            addInvoice({ id, customer: so.customer, so: soId, amount, date: "16 Jul 2026", irn, status: "Unpaid" });
            push(`${id} generated`, `${so.customer} · ${formatNumber(qty)} kg incl. 5% GST = ${formatINR(amount, true)}. IRN ${irn} registered on the e-invoice portal.`);
          }}
        />
      )}

      {/* New sales order */}
      {newSoOpen && (
        <NewSalesOrderModal
          onClose={() => setNewSoOpen(false)}
          onCreate={(product, customer, qty, rate, due) => {
            const cust = customers.find((c) => c.name === customer);
            const amount = qty * rate;
            if (cust && cust.outstanding + amount > cust.creditLimit)
              return `Credit limit exceeded: ${customer} has ${formatINR(cust.outstanding, true)} outstanding against a ${formatINR(cust.creditLimit, true)} limit. Order needs MD override.`;
            const id = nextId("SO-", useErp.getState().salesOrders);
            addSalesOrder({ id, customer, product, qtyKg: qty, rate, amount, dueDate: due, status: "Confirmed" });
            push(`${id} confirmed`, `${product} · ${formatNumber(qty)} kg @ ₹${rate}/kg = ${formatINR(amount, true)} for ${customer}. Credit check passed ✓`);
            return null;
          }}
        />
      )}
    </>
  );
}
