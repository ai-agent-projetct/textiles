import type { ModuleId } from "@/lib/rbac";
import {
  Banknote,
  BarChart3,
  Boxes,
  Droplets,
  Factory,
  FileCheck2,
  FileUp,
  FlaskConical,
  FolderOpen,
  Handshake,
  Headset,
  LayoutDashboard,
  Receipt,
  ReceiptText,
  Route,
  UserSearch,
  Workflow,
  Settings2,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Store,
  Users,
  Wrench,
  Package,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  module: ModuleId;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard, module: "dashboard" },
      { label: "Business Flow", href: "/flow", icon: Route, module: "flow" },
      { label: "Document Flow", href: "/docflow", icon: Workflow, module: "docflow" },
    ],
  },
  {
    title: "Manufacturing",
    items: [
      { label: "Production", href: "/production", icon: Factory, module: "production" },
      { label: "Yarn Management", href: "/yarn", icon: Package, module: "yarn" },
      { label: "Dyeing", href: "/dyeing", icon: Droplets, module: "dyeing" },
      { label: "Quality Control", href: "/quality", icon: FlaskConical, module: "quality" },
    ],
  },
  {
    title: "Supply Chain",
    items: [
      { label: "Inventory", href: "/inventory", icon: Boxes, module: "inventory" },
      { label: "Purchase", href: "/purchase", icon: ShoppingCart, module: "purchase" },
      { label: "Vendors", href: "/vendors", icon: Store, module: "vendors" },
    ],
  },
  {
    title: "Sales & Customers",
    items: [
      { label: "Sales & Dispatch", href: "/sales", icon: Handshake, module: "sales" },
      { label: "CRM", href: "/crm", icon: Users, module: "crm" },
      { label: "Clients 360°", href: "/clients", icon: UserSearch, module: "clients" },
      { label: "Service", href: "/service", icon: Headset, module: "service" },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Maintenance", href: "/maintenance", icon: Wrench, module: "maintenance" },
      { label: "HRMS & Payroll", href: "/hrms", icon: Users, module: "hrms" },
      { label: "Finance", href: "/finance", icon: Banknote, module: "finance" },
      { label: "Expenses", href: "/expenses", icon: Receipt, module: "expenses" },
      { label: "Documents & Drawings", href: "/documents", icon: FolderOpen, module: "documents" },
    ],
  },
  {
    title: "Compliance",
    items: [
      { label: "GST Returns", href: "/gst", icon: ReceiptText, module: "gst" },
      { label: "Auditor Filing", href: "/audit", icon: FileCheck2, module: "audit" },
    ],
  },
  {
    title: "Intelligence",
    items: [
      { label: "Reports", href: "/reports", icon: BarChart3, module: "reports" },
      { label: "Import / Export", href: "/imports", icon: FileUp, module: "imports" },
      { label: "AI Assistant", href: "/ai", icon: Sparkles, module: "ai" },
    ],
  },
  {
    title: "System",
    items: [
      { label: "Masters", href: "/masters", icon: Settings2, module: "masters" },
      { label: "Administration", href: "/admin", icon: ShieldCheck, module: "admin" },
    ],
  },
];
