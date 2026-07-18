"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { useAuth } from "@/stores/auth";
import { effectiveAccess, useErp } from "@/stores/erp";
import { NAV_GROUPS } from "./nav-config";
import { Layers } from "lucide-react";

export function Sidebar({ open }: { open: boolean }) {
  const pathname = usePathname();
  const user = useAuth((s) => s.user);
  const rbacOverrides = useErp((s) => s.rbacOverrides);

  // Longest matching href wins, so /clients doesn't stay active on /clients/invoices.
  const activeHref = NAV_GROUPS.flatMap((g) => g.items)
    .map((i) => i.href)
    .filter((h) => pathname === h || pathname.startsWith(h + "/"))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <aside
      className={cn(
        "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r bg-card transition-transform duration-200 lg:translate-x-0",
        open ? "translate-x-0" : "-translate-x-full"
      )}
    >
      <div className="flex h-16 items-center gap-3 border-b px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
          <Layers className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-bold tracking-tight">Mehala ERP</p>
          <p className="text-[10px] font-medium uppercase tracking-widest text-muted-foreground">
            Carona Textiles
          </p>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => {
          const visible = group.items.filter(
            (item) =>
              user && effectiveAccess(rbacOverrides, item.module).includes(user.role)
          );
          if (visible.length === 0) return null;
          return (
            <div key={group.title}>
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-muted-foreground/70">
                {group.title}
              </p>
              <div className="space-y-0.5">
                {visible.map((item) => {
                  const active = item.href === activeHref;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={cn(
                        "flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-medium transition-colors",
                        active
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground"
                      )}
                    >
                      <item.icon className="h-4 w-4 shrink-0" />
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t p-4">
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Unit 1 · Tiruppur HQ
          <br />
          FY 2026–27 · v0.1.0
        </p>
      </div>
    </aside>
  );
}
