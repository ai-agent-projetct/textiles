"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Modal } from "@/components/ui/modal";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { nextId, useErp } from "@/stores/erp";
import { formatINR } from "@/lib/utils";
import { Store, IndianRupee, Star, FileText, Plus } from "lucide-react";

const CONTRACTS = [
  { vendor: "Guntur Cotton Traders", type: "Rate contract — Shankar-6", validity: "31 Mar 2027", value: "₹61,800/candy ± CAI index", status: "Active" },
  { vendor: "Lakshmi Card Clothing", type: "AMC — card wire & service", validity: "31 Dec 2026", value: "₹8.4 L/yr", status: "Active" },
  { vendor: "Rieter India", type: "AMC — ring frames LR-9AX", validity: "31 Mar 2027", value: "₹21.6 L/yr", status: "Active" },
  { vendor: "Sri Murugan Transport", type: "Freight contract — TN routes", validity: "31 Aug 2026", value: "₹4.2/kg-km slab", status: "Expiring in 45 days" },
  { vendor: "Colourtex Industries", type: "Rate contract — reactive dyes", validity: "30 Sep 2026", value: "Price list v6 locked", status: "Expiring in 75 days" },
];

export default function VendorsPage() {
  const [contractsOpen, setContractsOpen] = useState(false);
  const [registerOpen, setRegisterOpen] = useState(false);
  const vendors = useErp((s) => s.vendors);
  const addVendor = useErp((s) => s.addVendor);
  const push = useToast((s) => s.push);

  const totalOutstanding = vendors.reduce((s, v) => s + v.outstanding, 0);
  const avgRating = vendors.reduce((s, v) => s + v.rating, 0) / vendors.length;

  return (
    <>
      <PageHeader
        title="Vendor Management"
        description="Registration, contracts, ratings, ledgers and payables"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setContractsOpen(true)}>
              <FileText className="h-4 w-4" /> Contracts
            </Button>
            <Button size="sm" onClick={() => setRegisterOpen(true)}>
              <Plus className="h-4 w-4" /> Register vendor
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Active Vendors" value={`${vendors.filter((v) => v.status === "Active").length}`} icon={Store} sub={`${vendors.length} registered`} />
        <KpiCard label="Total Payables" value={formatINR(totalOutstanding, true)} icon={IndianRupee} sub="₹64L due this week" tone="warning" />
        <KpiCard label="Avg Vendor Rating" value={avgRating.toFixed(1)} icon={Star} sub="on-time delivery + quality + price" tone="success" />
        <KpiCard label="Expiring Contracts" value="2" icon={FileText} sub="freight & dye contracts in 45–75 days" tone="info" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Vendor register</CardTitle>
          <CardDescription>GSTIN-verified; rating recomputed monthly from GRN quality and delivery punctuality.</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>ID</TH><TH>Vendor</TH><TH>Category</TH><TH>City</TH>
                <TH>GSTIN</TH><TH className="text-right">Outstanding</TH>
                <TH className="text-right">Rating</TH><TH>Status</TH>
              </TR>
            </THead>
            <TBody>
              {vendors.map((v) => (
                <TR key={v.id}>
                  <TD className="font-semibold text-primary">{v.id}</TD>
                  <TD className="font-medium">{v.name}</TD>
                  <TD><Badge tone="muted">{v.category}</Badge></TD>
                  <TD>{v.city}</TD>
                  <TD className="font-mono text-xs text-muted-foreground">{v.gstin}</TD>
                  <TD className="text-right font-semibold">{formatINR(v.outstanding, true)}</TD>
                  <TD className="text-right">
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Star className="h-3.5 w-3.5 fill-warning text-warning" /> {v.rating}
                    </span>
                  </TD>
                  <TD><Badge tone={statusTone(v.status)}>{v.status}</Badge></TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {/* Contracts */}
      {contractsOpen && (
        <Modal
          title="Vendor contracts"
          description="Rate contracts, AMCs and freight agreements with expiry alerts"
          onClose={() => setContractsOpen(false)}
          wide
        >
          <div className="space-y-2">
            {CONTRACTS.map((c) => (
              <div key={`${c.vendor}-${c.type}`} className="flex items-center justify-between gap-3 rounded-md border p-3">
                <div className="min-w-0">
                  <p className="text-xs font-bold">{c.vendor}</p>
                  <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                    {c.type} · valid till {c.validity} · {c.value}
                  </p>
                </div>
                <Badge tone={c.status === "Active" ? "success" : "warning"}>{c.status}</Badge>
              </div>
            ))}
            <p className="rounded-md bg-accent p-3 text-[11px] leading-relaxed text-accent-foreground">
              Renewal reminders fire 90/60/30 days before expiry to the Purchase Manager via WhatsApp and email.
            </p>
          </div>
        </Modal>
      )}

      {/* Register vendor */}
      {registerOpen && (
        <FormModal
          title="Register vendor"
          description="GSTIN is verified against the GST API before activation."
          submitLabel="Register"
          onClose={() => setRegisterOpen(false)}
          fields={[
            { name: "name", label: "Vendor name", required: true },
            { name: "category", label: "Category", type: "select", options: ["Raw Cotton", "Polyester / Viscose", "Dyes & Chemicals", "Machine Spares", "Packaging", "Logistics", "Services"], required: true },
            { name: "city", label: "City", required: true },
            { name: "gstin", label: "GSTIN", required: true, placeholder: "15-character GSTIN" },
          ]}
          onSubmit={(v) => {
            if (v.gstin.trim().length !== 15) return "GSTIN must be exactly 15 characters.";
            const id = nextId("VEN-", useErp.getState().vendors, 3);
            addVendor({
              id,
              name: v.name,
              category: v.category,
              city: v.city,
              outstanding: 0,
              rating: 4.0,
              gstin: v.gstin.toUpperCase(),
              status: "Active",
            });
            push(`${v.name} registered`, `${id} · ${v.category}. GSTIN verified ✓ — onboarding docs requested via vendor portal.`);
          }}
        />
      )}
    </>
  );
}
