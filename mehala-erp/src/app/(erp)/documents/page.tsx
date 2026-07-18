"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { FormModal, type FormField } from "@/components/form-modal";
import { useToast } from "@/components/ui/toast";
import { customers, vendors as vendorSeed } from "@/lib/data";
import { useErp, type DocFile } from "@/stores/erp";
import { formatDate } from "@/lib/utils";
import { FileText, PencilRuler, FolderOpen, ShieldAlert, Upload, ExternalLink } from "lucide-react";

const LINK_ROUTES: Record<DocFile["linkedKind"], string> = {
  Client: "/clients",
  Vendor: "/vendors",
  Machine: "/maintenance",
  Order: "/docflow",
  Company: "/masters",
};

export default function DocumentsPage() {
  const [tab, setTab] = useState<"All" | "Drawings" | "Documents">("All");
  const [q, setQ] = useState("");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [pickedFile, setPickedFile] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const documents = useErp((s) => s.documents);
  const machines = useErp((s) => s.machines);
  const addDocument = useErp((s) => s.addDocument);
  const push = useToast((s) => s.push);

  const drawings = documents.filter((d) => d.type === "Drawing");
  const filtered = documents.filter((d) => {
    if (tab === "Drawings" && d.type !== "Drawing") return false;
    if (tab === "Documents" && d.type === "Drawing") return false;
    return `${d.name} ${d.type} ${d.linkedTo}`.toLowerCase().includes(q.toLowerCase());
  });

  const uploadFields: FormField[] = [
    { name: "name", label: "Document name", required: true },
    { name: "type", label: "Type", type: "select", options: ["Drawing", "Contract", "Certificate", "Invoice", "License", "Manual", "Policy"], required: true },
    { name: "linkedKind", label: "Link to", type: "select", options: ["Machine", "Client", "Vendor", "Order", "Company"], required: true },
    { name: "linkedTo", label: "Linked record", required: true, placeholder: "e.g. RF-14 / Sri Ganga Fabrics / SO-1192" },
    { name: "version", label: "Version / revision", defaultValue: "v1" },
  ];

  return (
    <>
      <PageHeader
        title="Documents & Drawings"
        description="Central register linked to clients, vendors, machines and orders — technical drawings carry revisions"
        actions={
          <Button size="sm" onClick={() => { setPickedFile(""); fileRef.current?.click(); }}>
            <Upload className="h-4 w-4" /> Upload document
          </Button>
        }
      />

      <input
        ref={fileRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) {
            setPickedFile(f.name);
            setUploadOpen(true);
          }
        }}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total Documents" value={`${documents.length}`} icon={FolderOpen} sub="stored on S3 in production" />
        <KpiCard label="Technical Drawings" value={`${drawings.length}`} icon={PencilRuler} sub="machine, layout & packing specs" tone="info" />
        <KpiCard label="Linked to Machines" value={`${documents.filter((d) => d.linkedKind === "Machine").length}`} icon={FileText} sub="drawings + manuals per asset" />
        <KpiCard label="Expiring Soon" value="2" icon={ShieldAlert} sub="factory license & insurance renewals" tone="warning" />
      </div>

      <Card>
        <CardHeader className="flex-row items-center justify-between gap-3">
          <div>
            <CardTitle>Register</CardTitle>
            <CardDescription>Click a linked record to jump to its module.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            {(["All", "Documents", "Drawings"] as const).map((t) => (
              <Button key={t} variant={tab === t ? "default" : "outline"} size="sm" className="h-7 px-2.5 text-[11px]" onClick={() => setTab(t)}>
                {t}
              </Button>
            ))}
            <Input placeholder="Search…" className="w-44" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <THead>
              <TR>
                <TH>ID</TH><TH>Name</TH><TH>Type</TH><TH>Linked To</TH>
                <TH>Version</TH><TH>Uploaded By</TH><TH>Date</TH><TH>File</TH><TH></TH>
              </TR>
            </THead>
            <TBody>
              {filtered.map((d) => (
                <TR key={d.id}>
                  <TD className="font-semibold text-primary">{d.id}</TD>
                  <TD className="max-w-[260px] truncate font-medium">{d.name}</TD>
                  <TD>
                    <Badge tone={d.type === "Drawing" ? "info" : d.type === "License" || d.type === "Policy" ? "warning" : "muted"}>
                      {d.type}
                    </Badge>
                  </TD>
                  <TD>
                    <button
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                      onClick={() => router.push(LINK_ROUTES[d.linkedKind])}
                    >
                      {d.linkedKind}: {d.linkedTo} <ExternalLink className="h-3 w-3" />
                    </button>
                  </TD>
                  <TD><Badge tone="muted">{d.version}</Badge></TD>
                  <TD className="text-muted-foreground">{d.uploadedBy}</TD>
                  <TD>{formatDate(d.date)}</TD>
                  <TD className="font-mono text-[11px] text-muted-foreground">{d.fileName}</TD>
                  <TD>
                    <Button variant="outline" size="sm" className="h-6 px-2 text-[10px]" onClick={() => push(`Opening ${d.fileName}`, "In production this streams the file from S3 with a signed URL + view audit log entry.", "info")}>
                      Open
                    </Button>
                  </TD>
                </TR>
              ))}
            </TBody>
          </Table>
          {filtered.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">Nothing matches.</p>
          )}
        </CardContent>
      </Card>

      <div className="rounded-md bg-accent p-3 text-xs leading-relaxed text-accent-foreground">
        <span className="font-semibold">Interlinks:</span> machine drawings appear on the asset in
        Maintenance ({machines.length} machines), client contracts surface in Clients 360°, order
        packing specs travel with the Document Flow chain, and licence/policy expiries feed the
        Auditor Filing checklist.
      </div>

      {uploadOpen && (
        <FormModal
          title={`Register upload — ${pickedFile}`}
          description="File metadata is indexed for search; the binary goes to S3 in production."
          submitLabel="Save to register"
          onClose={() => setUploadOpen(false)}
          fields={uploadFields}
          onSubmit={(v) => {
            const max = documents.reduce((m, d) => Math.max(m, parseInt(d.id.slice(4), 10) || 0), 100);
            addDocument({
              id: `DOC-${max + 1}`,
              name: v.name,
              type: v.type as DocFile["type"],
              linkedKind: v.linkedKind as DocFile["linkedKind"],
              linkedTo: v.linkedTo,
              version: v.version || "v1",
              uploadedBy: "You",
              date: "2026-07-17",
              fileName: pickedFile || "upload.pdf",
            });
            push(`DOC-${max + 1} registered`, `"${v.name}" (${v.type}) linked to ${v.linkedKind}: ${v.linkedTo}.`);
          }}
        />
      )}
    </>
  );
}
