"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useErp } from "@/stores/erp";
import { REPORTS } from "@/lib/reports-registry";
import { Badge } from "@/components/ui/badge";

interface Hit {
  label: string;
  sub: string;
  href: string;
  kind: string;
}

/** Global search across live ERP data — orders, lots, machines, employees,
 *  customers, vendors, leads and reports. Enter opens the top hit. */
export function GlobalSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const boxRef = useRef<HTMLDivElement>(null);
  const erp = useErp();

  const index = useMemo<Hit[]>(
    () => [
      ...erp.productionOrders.map((o) => ({ label: `${o.id} — ${o.product}`, sub: o.customer, href: "/production", kind: "Production" })),
      ...erp.salesOrders.map((o) => ({ label: `${o.id} — ${o.product}`, sub: o.customer, href: "/sales", kind: "Sales Order" })),
      ...erp.purchaseOrders.map((p) => ({ label: `${p.id} — ${p.items}`, sub: p.vendor, href: "/purchase", kind: "Purchase" })),
      ...erp.yarnLots.map((l) => ({ label: `${l.lot} — ${l.count}`, sub: `${l.location} · ${l.status}`, href: "/yarn", kind: "Yarn Lot" })),
      ...erp.machines.map((m) => ({ label: `${m.code} — ${m.name}`, sub: `${m.location} · ${m.status}`, href: "/maintenance", kind: "Machine" })),
      ...erp.employees.map((e) => ({ label: `${e.id} — ${e.name}`, sub: `${e.designation} · ${e.department}`, href: "/hrms", kind: "Employee" })),
      ...erp.vendors.map((v) => ({ label: v.name, sub: v.category, href: "/vendors", kind: "Vendor" })),
      ...erp.leads.map((l) => ({ label: `${l.id} — ${l.company}`, sub: l.requirement, href: "/crm", kind: "Lead" })),
      ...erp.dyeBatches.map((b) => ({ label: `${b.batch} — ${b.shade}`, sub: b.status, href: "/dyeing", kind: "Dye Batch" })),
      ...REPORTS.map((r) => ({ label: r.name, sub: r.category, href: "/reports", kind: "Report" })),
    ],
    [erp]
  );

  const hits = q.trim().length >= 2
    ? index.filter((h) =>
        `${h.label} ${h.sub} ${h.kind}`.toLowerCase().includes(q.toLowerCase())
      ).slice(0, 8)
    : [];

  const go = (h: Hit) => {
    setQ("");
    setOpen(false);
    router.push(h.href);
  };

  return (
    <div ref={boxRef} className="relative hidden max-w-md flex-1 md:block">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <input
        placeholder="Search orders, lots, machines, employees…  (type 2+ chars)"
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => { if (e.key === "Enter" && hits[0]) go(hits[0]); if (e.key === "Escape") setOpen(false); }}
        className="h-9 w-full rounded-md border border-input bg-card pl-9 pr-3 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      {open && hits.length > 0 && (
        <div className="absolute top-11 z-40 w-full rounded-lg border bg-card p-1.5 shadow-card-hover">
          {hits.map((h, i) => (
            <button
              key={`${h.kind}-${h.label}-${i}`}
              onMouseDown={() => go(h)}
              className="flex w-full items-center justify-between gap-3 rounded-md px-2.5 py-2 text-left hover:bg-muted"
            >
              <span className="min-w-0">
                <span className="block truncate text-xs font-semibold">{h.label}</span>
                <span className="block truncate text-[11px] text-muted-foreground">{h.sub}</span>
              </span>
              <Badge tone="muted">{h.kind}</Badge>
            </button>
          ))}
        </div>
      )}
      {open && q.trim().length >= 2 && hits.length === 0 && (
        <div className="absolute top-11 z-40 w-full rounded-lg border bg-card p-3 text-center text-xs text-muted-foreground shadow-card-hover">
          No matches for “{q}”
        </div>
      )}
    </div>
  );
}
