import type { ModuleId } from "@/lib/rbac";
import {
  Banknote,
  BarChart3,
  Boxes,
  ClipboardList,
  Droplets,
  Factory,
  FileCheck2,
  FileText,
  FileUp,
  FlaskConical,
  FolderOpen,
  Handshake,
  HandCoins,
  Headset,
  LayoutDashboard,
  Receipt,
  ReceiptText,
  Route,
  Truck,
  UserSearch,
  Wallet,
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
      { label: "Daily Tasks", href: "/tasks", icon: ClipboardList, module: "tasks" },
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
    title: "Client Details",
    items: [
      { label: "Client", href: "/clients", icon: UserSearch, module: "clients" },
      { label: "Sales Orders", href: "/sales", icon: Handshake, module: "sales" },
      { label: "Client Invoice", href: "/clients/invoices", icon: FileText, module: "clients" },
      { label: "Delivery Challan", href: "/clients/challans", icon: Truck, module: "clients" },
      { label: "Payment Received", href: "/clients/payments", icon: HandCoins, module: "clients" },
      { label: "Credit Notes", href: "/clients/credit-notes", icon: ReceiptText, module: "clients" },
    ],
  },
  {
    title: "Sales & Customers",
    items: [
      { label: "CRM", href: "/crm", icon: Users, module: "crm" },
      { label: "Service", href: "/service", icon: Headset, module: "service" },
    ],
  },
  {
    title: "Operations",
    items: [
      { label: "Maintenance", href: "/maintenance", icon: Wrench, module: "maintenance" },
      { label: "HRMS & Payroll", href: "/hrms", icon: Users, module: "hrms" },
      { label: "Finance", href: "/finance", icon: Banknote, module: "finance" },
      { label: "Cash & Bank", href: "/cash-bank", icon: Wallet, module: "cashbank" },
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
