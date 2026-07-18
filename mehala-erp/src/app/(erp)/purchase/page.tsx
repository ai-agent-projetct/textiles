"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { nextId, useErp } from "@/stores/erp";
import { formatDate, formatINR } from "@/lib/utils";
import { ShoppingCart, FileClock, PackageCheck, IndianRupee, Plus, PackagePlus } from "lucide-react";

const APPROVAL_FLOW = ["Request", "Store Verify", "Purchase Mgr", "Factory Mgr", "MD (> ₹50L)", "PO Issued"];

export default function PurchasePage() {
  const [grnOpen, setGrnOpen] = useState(false);
  const [newPrOpen, setNewPrOpen] = useState(false);
  const purchaseOrders = useErp((s) => s.purchaseOrders);
  const addPurchaseOrder = useErp((s) => s.addPurchaseOrder);
  const setPoStatus = useErp((s) => s.setPoStatus);
  const vendors = useErp((s) => s.vendors);
  const push = useToast((s) => s.push);

  const pending = purchaseOrders.filter((p) => p.status === "Pending Approval");
  const receivable = purchaseOrders.filter(
    (p) => p.status === "Approved" || p.status === "Partially Received"
  );
  const openValue = purchaseOrders
    .filter((p) => p.status !== "Received" && p.status !== "Rejected")
    .reduce((s, p) => s + p.amount, 0);

  return (
    <>
      <PageHeader
        title="Purchase"
        description="Purchase requests → approvals → PO → GRN → invoice → vendor payment"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setGrnOpen(true)}>
              <PackagePlus className="h-4 w-4" /> GRN entry
            </Button>
            <Button size="sm" onClick={() => setNewPrOpen(true)}>
              <Plus className="h-4 w-4" /> New purchase request
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Open PO Value" value={formatINR(openValue, true)} icon={ShoppingCart} sub={`${purchaseOrders.length} POs on file`} />
        <KpiCard label="Pending Approval" value={`${pending.length}`} icon={FileClock} sub={pending[0] ? `${pending[0].id} next in queue` : "queue clear"} tone="warning" />
        <KpiCard label="GRNs This Week" value="11" icon={PackageCheck} sub="2 with QC hold" tone="info" />
        <KpiCard label="Purchases MTD" value={formatINR(31200000, true)} icon={IndianRupee} sub="62% raw cotton" tone="success" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Purchase orders</CardTitle>
          <CardDescription>GST & TDS applied per vendor; three-way match (PO ↔ GRN ↔ invoice) before payment.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>PO</TH><TH>Vendor</TH><TH>Items</TH>
                <TH className="text-right">Amount</TH><TH>PO Date</TH><TH>Delivery</TH><TH>Status</TH><TH></TH>
              </TR>
            </THead>
            <TBody>
              {purchaseOrders.map((p) => (
                <TR key={p.id}>
                  <TD className="font-semibold text-primary">{p.id}</TD>
                  <TD className="font-medium">{p.vendor}</TD>
                  <TD className="max-w-[280px] truncate text-muted-foreground">{p.items}</TD>
                  <TD className="text-right font-semibold">{formatINR(p.amount, true)}</TD>
                  <TD>{formatDate(p.date)}</TD>
                  <TD>{formatDate(p.delivery)}</TD>
                  <TD><Badge tone={statusTone(p.status)}>{p.status}</Badge></TD>
                  <TD>
                    {p.status === "Pending Approval" && (
                      <div className="flex gap-1.5">
                        <Button
                          size="sm"
                          className="h-7 px-2.5 text-[11px]"
                          onClick={() => {
                            setPoStatus(p.id, "Approved");
                            push(`${p.id} approved`, `${p.vendor} · ${formatINR(p.amount, true)}. PO emailed to vendor; delivery expected ${formatDate(p.delivery)}.`);
                          }}
                        >
                          Approve
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 px-2.5 text-[11px] text-danger"
                          onClick={() => {
                            setPoStatus(p.id, "Rejected");
                            push(`${p.id} rejected`, "Requester notified with reason capture pending.", "warning");
                          }}
                        >
                          Reject
                        </Button>
                      </div>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Approval workflow</CardTitle>
          <CardDescription>Configured in Admin → Approval Workflows; amount-based routing.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            {APPROVAL_FLOW.map((step, i) => (
              <div key={step} className="flex items-center gap-2">
                <div className="rounded-md border bg-muted/50 px-3 py-2 text-xs font-medium">
                  <span className="mr-1.5 text-[10px] font-bold text-primary">{i + 1}</span>
                  {step}
                </div>
                {i < APPROVAL_FLOW.length - 1 && <span className="text-muted-foreground">→</span>}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* GRN entry */}
      {grnOpen && (
        <FormModal
          title="GRN entry"
          description="Goods receipt against an approved PO; QC sampling is triggered automatically."
          submitLabel="Post GRN"
          onClose={() => setGrnOpen(false)}
          fields={[
            { name: "po", label: "Purchase order", type: "select", options: receivable.map((p) => `${p.id} — ${p.vendor}`), required: true },
            { name: "receipt", label: "Receipt", type: "select", options: ["Full quantity received", "Partial receipt"], required: true },
            { name: "remarks", label: "Remarks", type: "textarea", placeholder: "Vehicle no, condition, shortages…" },
          ]}
          onSubmit={(v) => {
            if (receivable.length === 0) return "No approved POs awaiting receipt.";
            const id = v.po.split(" — ")[0];
            const full = v.receipt.startsWith("Full");
            setPoStatus(id, full ? "Received" : "Partially Received");
            push(
              `GRN posted against ${id}`,
              `${full ? "Full" : "Partial"} receipt recorded. QC sampling task created; stock will post to inventory on QC pass.`
            );
          }}
        />
      )}

      {/* New purchase request */}
      {newPrOpen && (
        <FormModal
          title="New purchase request"
          description="Routes through the approval workflow based on amount."
          submitLabel="Submit request"
          onClose={() => setNewPrOpen(false)}
          fields={[
            { name: "vendor", label: "Vendor", type: "select", options: vendors.filter((v) => v.status === "Active").map((v) => v.name), required: true },
            { name: "items", label: "Items", required: true, placeholder: "e.g. Ring travellers EL1 udr — 60 boxes" },
            { name: "amount", label: "Estimated amount (₹)", type: "number", required: true },
            { name: "delivery", label: "Needed by", type: "date", required: true, defaultValue: "2026-07-30" },
          ]}
          onSubmit={(v) => {
            const id = nextId("PO-", useErp.getState().purchaseOrders);
            addPurchaseOrder({
              id,
              vendor: v.vendor,
              items: v.items,
              amount: Number(v.amount),
              date: "2026-07-16",
              delivery: v.delivery,
              status: "Pending Approval",
            });
            const amt = Number(v.amount);
            push(
              `${id} created`,
              `${v.items} · ${formatINR(amt, true)}. Routed to ${amt > 5000000 ? "Purchase Mgr → Factory Mgr → MD" : "Purchase Mgr → Factory Mgr"} for approval.`
            );
          }}
        />
      )}
    </>
  );
}
