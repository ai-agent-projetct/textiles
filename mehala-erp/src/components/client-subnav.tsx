"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  UserSearch, FileText, Truck, HandCoins, ReceiptText, ShoppingCart,
} from "lucide-react";

const TABS = [
  { label: "Client", href: "/clients", icon: UserSearch },
  { label: "Sales Orders", href: "/sales", icon: ShoppingCart },
  { label: "Client Invoice", href: "/clients/invoices", icon: FileText },
  { label: "Delivery Challan", href: "/clients/challans", icon: Truck },
  { label: "Payment Received", href: "/clients/payments", icon: HandCoins },
  { label: "Credit Notes", href: "/clients/credit-notes", icon: ReceiptText },
];

export function ClientSubnav() {
  const pathname = usePathname();
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border bg-card p-1">
      {TABS.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <t.icon className="h-3.5 w-3.5" />
            {t.label}
          </Link>
        );
      })}
    </div>
  );
}
