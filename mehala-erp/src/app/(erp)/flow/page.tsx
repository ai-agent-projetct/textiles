"use client";

import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent } from "@/components/ui/card";

interface Station {
  label: string;
  x: number;
  y: number;
  href: string;
  /** Label position relative to the station dot. */
  pos?: "above" | "below" | "left" | "right";
}

interface Line {
  name: string;
  color: string;
  path: [number, number][];
  stations: Station[];
}

const LINES: Line[] = [
  {
    name: "Service",
    color: "#eab308",
    path: [[330, 70], [790, 70]],
    stations: [
      { label: "Equipment\nCard", x: 330, y: 70, href: "/service", pos: "above" },
      { label: "Service\nCall", x: 480, y: 70, href: "/service", pos: "above" },
      { label: "Service\nContract", x: 630, y: 70, href: "/service", pos: "above" },
      { label: "Service\nBilling", x: 780, y: 70, href: "/service", pos: "above" },
    ],
  },
  {
    name: "CRM / SRM",
    color: "#22c55e",
    path: [[90, 70], [90, 330]],
    stations: [
      { label: "Business Partner\nMaster", x: 90, y: 70, href: "/masters", pos: "right" },
      { label: "Customer\n(Clients 360°)", x: 90, y: 150, href: "/clients", pos: "left" },
      { label: "Lead", x: 90, y: 210, href: "/crm", pos: "left" },
      { label: "Supplier", x: 90, y: 270, href: "/vendors", pos: "left" },
      { label: "Activities", x: 90, y: 330, href: "/crm", pos: "left" },
    ],
  },
  {
    name: "Sales",
    color: "#f97316",
    path: [[90, 150], [1010, 150]],
    stations: [
      { label: "Opportunity", x: 220, y: 150, href: "/crm", pos: "above" },
      { label: "Sales\nQuotation", x: 360, y: 150, href: "/docflow", pos: "above" },
      { label: "Sales\nOrder", x: 500, y: 150, href: "/docflow", pos: "above" },
      { label: "Delivery\nNote", x: 640, y: 150, href: "/docflow", pos: "above" },
      { label: "AR\nInvoice", x: 780, y: 150, href: "/docflow", pos: "above" },
      { label: "Incoming\nPayment", x: 915, y: 150, href: "/docflow", pos: "above" },
    ],
  },
  {
    name: "Purchasing",
    color: "#3b82f6",
    path: [[90, 270], [1010, 270]],
    stations: [
      { label: "Purchase\nRequest", x: 220, y: 270, href: "/docflow", pos: "above" },
      { label: "Purchase\nQuotation", x: 360, y: 270, href: "/docflow", pos: "above" },
      { label: "Purchase\nOrder", x: 500, y: 270, href: "/purchase", pos: "above" },
      { label: "Goods\nReceipt PO", x: 640, y: 270, href: "/purchase", pos: "above" },
      { label: "AP\nInvoice", x: 780, y: 270, href: "/docflow", pos: "above" },
      { label: "Outgoing\nPayment", x: 915, y: 270, href: "/docflow", pos: "above" },
    ],
  },
  {
    name: "Inventory",
    color: "#64748b",
    path: [[90, 390], [1010, 390]],
    stations: [
      { label: "Documents\n& Drawings", x: 90, y: 390, href: "/documents", pos: "left" },
      { label: "Item\nMaster", x: 220, y: 390, href: "/inventory", pos: "above" },
      { label: "Warehouse\nManagement", x: 360, y: 390, href: "/inventory", pos: "above" },
      { label: "Demand\nPlanning", x: 500, y: 390, href: "/production", pos: "above" },
      { label: "Cycle\nCount", x: 640, y: 390, href: "/inventory", pos: "above" },
      { label: "Inventory\nAudit", x: 780, y: 390, href: "/reports", pos: "above" },
      { label: "Stock\nValuation", x: 915, y: 390, href: "/reports", pos: "above" },
    ],
  },
  {
    name: "Production",
    color: "#7c3aed",
    path: [[220, 465], [1010, 465]],
    stations: [
      { label: "Bill of\nMaterials", x: 220, y: 465, href: "/production", pos: "below" },
      { label: "MRP\nRun", x: 360, y: 465, href: "/production", pos: "below" },
      { label: "Production\nOrder", x: 500, y: 465, href: "/production", pos: "below" },
      { label: "Issue to\nProduction", x: 640, y: 465, href: "/production", pos: "below" },
      { label: "Receipt from\nProduction", x: 780, y: 465, href: "/yarn", pos: "below" },
      { label: "Yarn Lots\n& Dispatch", x: 915, y: 465, href: "/yarn", pos: "below" },
    ],
  },
  {
    name: "Finance",
    color: "#ef4444",
    path: [[90, 560], [1010, 560]],
    stations: [
      { label: "Expenses", x: 90, y: 560, href: "/expenses", pos: "left" },
      { label: "Chart of\nAccounts", x: 220, y: 560, href: "/finance", pos: "below" },
      { label: "Journal\nEntries", x: 360, y: 560, href: "/finance", pos: "below" },
      { label: "GST\nReturns", x: 500, y: 560, href: "/gst", pos: "below" },
      { label: "AP / AR", x: 640, y: 560, href: "/finance", pos: "below" },
      { label: "Cash\nManagement", x: 780, y: 560, href: "/finance", pos: "below" },
      { label: "Bank\nReconciliation", x: 915, y: 560, href: "/finance", pos: "below" },
    ],
  },
  {
    name: "Reporting",
    color: "#c084fc",
    path: [[1010, 150], [1010, 620]],
    stations: [
      { label: "Report Center\n70 reports · Excel · Email", x: 1010, y: 620, href: "/reports", pos: "left" },
    ],
  },
];

/** Interchange dots where the Reporting spine crosses each stream. */
const INTERCHANGES: [number, number][] = [
  [1010, 150], [1010, 270], [1010, 390], [1010, 465], [1010, 560],
];

export default function FlowPage() {
  const router = useRouter();

  return (
    <>
      <PageHeader
        title="Business Flow"
        description="The end-to-end process map — every station is clickable and opens its module. Modelled on the SAP Business One process architecture."
      />

      <Card>
        <CardContent className="overflow-x-auto p-4">
          <svg viewBox="0 0 1180 660" className="min-w-[900px] text-foreground" role="img" aria-label="Mehala ERP business flow map">
            {/* lines */}
            {LINES.map((line) => (
              <polyline
                key={line.name}
                points={line.path.map(([x, y]) => `${x},${y}`).join(" ")}
                fill="none"
                stroke={line.color}
                strokeWidth={6}
                strokeLinecap="round"
                opacity={0.85}
              />
            ))}

            {/* reporting interchanges */}
            {INTERCHANGES.map(([x, y]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={5} fill="#c084fc" opacity={0.9} />
            ))}

            {/* stations */}
            {LINES.map((line) =>
              line.stations.map((s) => {
                const lines = s.label.split("\n");
                const pos = s.pos ?? "above";
                const anchor = pos === "left" ? "end" : pos === "right" ? "start" : "middle";
                const tx = pos === "left" ? s.x - 16 : pos === "right" ? s.x + 16 : s.x;
                const ty =
                  pos === "above"
                    ? s.y - 14 - (lines.length - 1) * 11
                    : pos === "below"
                      ? s.y + 22
                      : s.y - ((lines.length - 1) * 11) / 2 + 3;
                return (
                  <g
                    key={`${line.name}-${s.label}`}
                    className="cursor-pointer"
                    onClick={() => router.push(s.href)}
                  >
                    <circle
                      cx={s.x}
                      cy={s.y}
                      r={9}
                      fill="hsl(var(--card))"
                      stroke={line.color}
                      strokeWidth={3.5}
                      className="transition-all hover:stroke-[6px]"
                    />
                    <text
                      x={tx}
                      y={ty}
                      textAnchor={anchor}
                      fontSize={11}
                      fontWeight={600}
                      fill="currentColor"
                    >
                      {lines.map((l, i) => (
                        <tspan key={i} x={tx} dy={i === 0 ? 0 : 12}>
                          {l}
                        </tspan>
                      ))}
                    </text>
                  </g>
                );
              })
            )}

            {/* flow direction */}
            <g fill="currentColor" opacity={0.6}>
              <line x1={90} y1={635} x2={220} y2={635} stroke="currentColor" strokeWidth={1.5} />
              <polygon points="220,630 230,635 220,640" />
              <text x={95} y={627} fontSize={10}>Business flow direction</text>
            </g>
          </svg>
        </CardContent>
      </Card>

      {/* legend */}
      <div className="flex flex-wrap gap-2">
        {LINES.map((l) => (
          <span
            key={l.name}
            className="rounded-md px-3 py-1.5 text-xs font-bold text-white"
            style={{ backgroundColor: l.color }}
          >
            {l.name}
          </span>
        ))}
      </div>

      <p className="rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
        <span className="font-semibold">How to read it:</span> the green CRM spine feeds both revenue
        (orange: Quotation → Order → Delivery → AR Invoice → Payment) and supply (blue: Request →
        Quotation → PO → Goods Receipt → AP Invoice → Payment). Grey inventory and purple production
        carry material through Blow Room → Cone Packing, red finance posts every movement, and the
        violet reporting spine intersects every stream. Open <span className="font-semibold">Document
        Flow</span> to run the chains with Copy-To and relationship maps.
      </p>
    </>
  );
}
