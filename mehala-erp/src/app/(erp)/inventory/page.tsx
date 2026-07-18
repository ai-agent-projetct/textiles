"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { useErp } from "@/stores/erp";
import { formatINR, formatNumber } from "@/lib/utils";
import { Boxes, PackageX, AlertTriangle, Warehouse, QrCode, ClipboardList, ArrowRightLeft } from "lucide-react";

const WAREHOUSES = ["RM Godown A", "RM Godown B", "Chem Store", "Engg Store", "Pack Store", "Yarn WH-1", "Yarn WH-2"];

export default function InventoryPage() {
  const [query, setQuery] = useState("");
  const [scanOpen, setScanOpen] = useState(false);
  const [scanCode, setScanCode] = useState<string | null>(null);
  const [countOpen, setCountOpen] = useState(false);
  const [transferOpen, setTransferOpen] = useState(false);
  const inventory = useErp((s) => s.inventory);
  const updateItem = useErp((s) => s.updateItem);
  const push = useToast((s) => s.push);

  const totalValue = inventory.reduce((s, i) => s + i.value, 0);
  const low = inventory.filter((i) => i.status === "Low Stock").length;
  const out = inventory.filter((i) => i.status === "Out of Stock").length;
  const scanned = inventory.find((i) => i.code === scanCode);

  const filtered = inventory.filter(
    (i) =>
      i.name.toLowerCase().includes(query.toLowerCase()) ||
      i.code.toLowerCase().includes(query.toLowerCase()) ||
      i.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <>
      <PageHeader
        title="Inventory"
        description="Raw material · WIP · Finished goods · Spares across warehouses, godowns and racks"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => { setScanCode(null); setScanOpen(true); }}>
              <QrCode className="h-4 w-4" /> Scan item
            </Button>
            <Button variant="outline" size="sm" onClick={() => setCountOpen(true)}>
              <ClipboardList className="h-4 w-4" /> Cycle count
            </Button>
            <Button size="sm" onClick={() => setTransferOpen(true)}>
              <ArrowRightLeft className="h-4 w-4" /> Stock transfer
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Stock Value" value={formatINR(totalValue, true)} icon={Boxes} sub="FIFO valuation" />
        <KpiCard label="Low Stock Items" value={`${low}`} icon={AlertTriangle} sub="below reorder level" tone="warning" />
        <KpiCard label="Out of Stock" value={`${out}`} icon={PackageX} sub={out > 0 ? "Ring travellers EL1" : "—"} tone="danger" />
        <KpiCard label="Warehouses" value="7" icon={Warehouse} sub="3 units · 42 rack locations" tone="info" />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4">
          <div>
            <CardTitle>Stock register</CardTitle>
            <CardDescription>Batch-tracked with barcode/QR; FIFO issue policy. Click a code to scan it.</CardDescription>
          </div>
          <Input
            placeholder="Filter by item, code or category…"
            className="max-w-xs"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>Code</TH><TH>Item</TH><TH>Category</TH>
                <TH className="text-right">Qty</TH><TH>UoM</TH>
                <TH className="text-right">Value</TH><TH>Warehouse</TH>
                <TH className="text-right">Reorder Lvl</TH><TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((i) => (
                <TR key={i.code}>
                  <TD>
                    <button
                      className="font-mono text-xs text-primary hover:underline"
                      onClick={() => { setScanCode(i.code); setScanOpen(true); }}
                    >
                      {i.code}
                    </button>
                  </TD>
                  <TD className="font-medium">{i.name}</TD>
                  <TD><Badge tone="muted">{i.category}</Badge></TD>
                  <TD className="text-right font-semibold">{formatNumber(i.qty)}</TD>
                  <TD className="text-muted-foreground">{i.uom}</TD>
                  <TD className="text-right">{formatINR(i.value, true)}</TD>
                  <TD>{i.warehouse}</TD>
                  <TD className="text-right text-muted-foreground">{formatNumber(i.reorderLevel)}</TD>
                  <TD><Badge tone={statusTone(i.status)}>{i.status}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">No items match “{query}”.</p>
          )}
        </CardContent>
      </Card>

      {/* Scan item */}
      {scanOpen && (
        <Modal
          title="Item scanner"
          description="On the floor this fires from a barcode/QR scanner — here, pick an item."
          onClose={() => setScanOpen(false)}
          wide
        >
          <div className="mb-4 flex flex-wrap gap-1.5">
            {inventory.map((i) => (
              <button
                key={i.code}
                onClick={() => setScanCode(i.code)}
                className={`rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${scanCode === i.code ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted"}`}
              >
                {i.code}
              </button>
            ))}
          </div>
          {scanned ? (
            <div className="space-y-3">
              <div className="rounded-md border p-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold">{scanned.name}</p>
                  <Badge tone={statusTone(scanned.status)}>{scanned.status}</Badge>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  {scanned.code} · {scanned.category} · {formatNumber(scanned.qty)} {scanned.uom} · {formatINR(scanned.value, true)} · {scanned.warehouse}
                </p>
              </div>
              <div>
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Recent movements</p>
                <div className="space-y-1.5">
                  {[
                    { d: "16 Jul 08:31", t: "GRN-3315 receipt (+)", by: "M. Ibrahim" },
                    { d: "15 Jul 14:12", t: "Issue to production (−)", by: "Stores U1" },
                    { d: "14 Jul 09:40", t: "Issue to production (−)", by: "Stores U1" },
                  ].map((m) => (
                    <div key={m.d} className="flex items-center justify-between rounded-md bg-muted/60 px-3 py-2 text-xs">
                      <span className="font-medium">{m.t}</span>
                      <span className="text-muted-foreground">{m.d} · {m.by}</span>
                    </div>
                  ))}
                </div>
              </div>
              {scanned.qty <= scanned.reorderLevel && (
                <div className="flex items-center justify-between gap-3 rounded-md border border-warning/40 bg-warning/5 p-3">
                  <p className="text-xs">
                    Below reorder level ({formatNumber(scanned.reorderLevel)}) — raise a purchase request?
                  </p>
                  <Button size="sm" className="h-7 shrink-0 px-2.5 text-[11px]" onClick={() => push("Purchase request raised", `${scanned.name} — suggested qty ${formatNumber(Math.round((scanned.reorderLevel - scanned.qty) * 1.5))} ${scanned.uom}. Routed to Purchase Manager for approval.`)}>
                    Raise PR
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">Select an item code above.</p>
          )}
        </Modal>
      )}

      {/* Cycle count */}
      {countOpen && (
        <FormModal
          title="Cycle count"
          description="Physical count vs system quantity — variance posts an adjustment for approval."
          submitLabel="Record count"
          onClose={() => setCountOpen(false)}
          fields={[
            { name: "item", label: "Item", type: "select", options: inventory.map((i) => `${i.code} — ${i.name}`), required: true },
            { name: "counted", label: "Counted quantity", type: "number", required: true },
          ]}
          onSubmit={(v) => {
            const code = v.item.split(" — ")[0];
            const item = inventory.find((i) => i.code === code);
            if (!item) return "Item not found.";
            const counted = Number(v.counted);
            const variance = counted - item.qty;
            const rate = item.qty > 0 ? item.value / item.qty : 0;
            updateItem(code, {
              qty: counted,
              value: Math.round(counted * rate),
              status: counted === 0 ? "Out of Stock" : counted <= item.reorderLevel ? "Low Stock" : "In Stock",
            });
            push(
              `Count recorded — ${code}`,
              variance === 0
                ? "No variance. Stock confirmed."
                : `Variance ${variance > 0 ? "+" : ""}${formatNumber(variance)} ${item.uom}. Adjustment voucher sent for Store Manager approval.`,
              variance === 0 ? "success" : "warning"
            );
          }}
        />
      )}

      {/* Stock transfer */}
      {transferOpen && (
        <FormModal
          title="Stock transfer"
          description="Inter-warehouse movement with gate pass; posts both legs to the stock ledger."
          submitLabel="Transfer"
          onClose={() => setTransferOpen(false)}
          fields={[
            { name: "item", label: "Item", type: "select", options: inventory.filter((i) => i.qty > 0).map((i) => `${i.code} — ${i.name} (${i.warehouse})`), required: true },
            { name: "to", label: "Destination warehouse", type: "select", options: WAREHOUSES, required: true },
          ]}
          onSubmit={(v) => {
            const code = v.item.split(" — ")[0];
            const item = inventory.find((i) => i.code === code);
            if (!item) return "Item not found.";
            if (item.warehouse === v.to) return "Source and destination are the same warehouse.";
            updateItem(code, { warehouse: v.to });
            push(`${code} transferred`, `${item.name}: ${item.warehouse} → ${v.to}. Gate pass GP-${Date.now() % 10000} issued.`);
          }}
        />
      )}
    </>
  );
}
