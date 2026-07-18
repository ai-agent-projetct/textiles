"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { ClientSubnav } from "@/components/client-subnav";
import { Card, CardContent } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FormModal } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { downloadExcel } from "@/lib/excel";
import { useClients } from "@/stores/clients";
import { formatDate, formatNumber } from "@/lib/utils";
import { Truck, PackageCheck, FileText, Clock, Plus, FileSpreadsheet, ArrowRight } from "lucide-react";

export default function ChallansPage() {
  const [newOpen, setNewOpen] = useState(false);
  const clients = useClients();
  const push = useToast((s) => s.push);

  const challans = clients.challans;
  const delivered = challans.filter((c) => c.status === "Delivered").length;
  const invoiced = challans.filter((c) => c.status === "Invoiced").length;
  const totalKg = challans.reduce((s, c) => s + c.qtyKg, 0);

  return (
    <>
      <PageHeader
        title="Delivery Challan"
        description="Goods dispatched against sales orders — convert a delivered challan into a GST invoice in one click"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => downloadExcel({ filename: "delivery-challans", sheetName: "Challans", title: "Delivery Challans", columns: [{ header: "Date", key: "date" }, { header: "Challan No", key: "challanNo" }, { header: "Customer", key: "customer", width: 22 }, { header: "SO Ref", key: "soRef" }, { header: "Description", key: "description", width: 34 }, { header: "Qty (kg)", key: "qtyKg" }, { header: "Vehicle", key: "vehicle" }, { header: "Status", key: "status" }], rows: challans.map((c) => ({ ...c })) })}>
              <FileSpreadsheet className="h-4 w-4" /> Export
            </Button>
            <Button size="sm" onClick={() => setNewOpen(true)}><Plus className="h-4 w-4" /> New</Button>
          </>
        }
      />
      <ClientSubnav />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Challans" value={`${challans.length}`} icon={Truck} sub={`${formatNumber(totalKg)} kg dispatched`} />
        <KpiCard label="Delivered (uninvoiced)" value={`${delivered}`} icon={PackageCheck} sub="ready to invoice" tone="warning" />
        <KpiCard label="Invoiced" value={`${invoiced}`} icon={FileText} sub="billed to client" tone="success" />
        <KpiCard label="Pending Delivery" value={`${challans.filter((c) => c.status === "Pending").length}`} icon={Clock} sub="in transit / staging" tone="info" />
      </div>

      <Card>
        <CardContent className="py-3">
          <p className="mb-3 text-sm font-bold">All Delivery Challans</p>
          <Table>
            <THead>
              <TR>
                <TH>Date</TH><TH>Challan No</TH><TH>Customer</TH><TH>SO Ref</TH>
                <TH>Description</TH><TH className="text-right">Qty</TH><TH>Vehicle</TH><TH>Status</TH><TH></TH>
              </TR>
            </THead>
            <TBody>
              {challans.map((c) => (
                <TR key={c.id}>
                  <TD className="text-muted-foreground">{formatDate(c.date)}</TD>
                  <TD className="font-semibold text-primary">{c.challanNo}</TD>
                  <TD className="font-medium">{c.customer}</TD>
                  <TD className="text-muted-foreground">{c.soRef}</TD>
                  <TD>{c.description}</TD>
                  <TD className="text-right">{formatNumber(c.qtyKg)} kg</TD>
                  <TD className="font-mono text-[11px] text-muted-foreground">{c.vehicle}</TD>
                  <TD><Badge tone={statusTone(c.status)}>{c.status}</Badge></TD>
                  <TD>
                    {c.status === "Delivered" && (
                      <Button
                        size="sm"
                        className="h-7 px-2 text-[11px]"
                        onClick={() => {
                          clients.invoiceChallan(c.id);
                          push(`${c.challanNo} invoiced`, `GST invoice raised for ${c.customer} · ${formatNumber(c.qtyKg)} kg. See Client Invoice tab.`);
                        }}
                      >
                        Convert to invoice <ArrowRight className="h-3 w-3" />
                      </Button>
                    )}
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      {newOpen && (
        <FormModal
          title="New Delivery Challan"
          submitLabel="Create challan"
          onClose={() => setNewOpen(false)}
          fields={[
            { name: "customer", label: "Customer", type: "select", options: clients.profiles.map((p) => p.name), required: true },
            { name: "soRef", label: "Sales order", required: true, placeholder: "SO-1192" },
            { name: "description", label: "Goods description", required: true },
            { name: "qty", label: "Quantity (kg)", type: "number", required: true },
            { name: "vehicle", label: "Vehicle no", required: true, placeholder: "TN 39 XX 0000" },
          ]}
          onSubmit={(v) => {
            clients.addChallan({ date: "2026-07-17", challanNo: `DC-${764 + clients.challans.length}`, customer: v.customer, soRef: v.soRef, description: v.description, qtyKg: Number(v.qty), vehicle: v.vehicle, status: "Delivered" });
            push(`Challan created`, `${v.customer} · ${v.description}. E-way bill queued; convert to invoice when ready.`);
          }}
        />
      )}
    </>
  );
}
