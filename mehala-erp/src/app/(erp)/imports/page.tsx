"use client";

import { useRef, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { downloadExcel, parseExcelFile } from "@/lib/excel";
import { IMPORT_TEMPLATES, getTemplate, type ImportTemplate } from "@/lib/import-templates";
import { useImports } from "@/stores/imports";
import {
  AlertTriangle, ArrowDownToLine, ArrowUpFromLine, CheckCircle2,
  FileSpreadsheet, FileUp, Trash2, Upload, XCircle,
} from "lucide-react";

interface ValidatedRow {
  row: Record<string, string | number>;
  error: string | null;
}

export default function ImportsPage() {
  const [activeTemplate, setActiveTemplate] = useState<ImportTemplate | null>(null);
  const [fileName, setFileName] = useState("");
  const [validated, setValidated] = useState<ValidatedRow[]>([]);
  const [importedOk, setImportedOk] = useState(false);
  const [parseError, setParseError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const { staged, add, remove } = useImports();

  const downloadTemplate = (t: ImportTemplate) =>
    downloadExcel({
      filename: `${t.id}-template`,
      sheetName: t.name,
      columns: t.columns,
      rows: [t.sample],
      title: `${t.name} — Import Template (fill rows below, keep headers)`,
    });

  const exportCurrent = (t: ImportTemplate) =>
    downloadExcel({
      filename: `${t.id}-current-data`,
      sheetName: t.name,
      columns: t.columns,
      rows: t.currentData(),
      title: `${t.name} — Current ERP Data`,
    });

  const startUpload = (t: ImportTemplate) => {
    setActiveTemplate(t);
    setValidated([]);
    setImportedOk(false);
    setParseError("");
    fileRef.current?.click();
  };

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeTemplate) return;
    setFileName(file.name);
    setParseError("");
    try {
      const parsed = await parseExcelFile(file);
      if (parsed.rows.length === 0) {
        setParseError("No data rows found — keep the header row and add data beneath it.");
        setValidated([]);
        return;
      }
      const missing = activeTemplate.columns
        .map((c) => c.header)
        .filter((h) => !parsed.headers.includes(h));
      if (missing.length > 0) {
        setParseError(`Missing columns: ${missing.join(", ")}. Download the template for the expected headers.`);
        setValidated([]);
        return;
      }
      setValidated(parsed.rows.map((row) => ({ row, error: activeTemplate.validate(row) })));
    } catch {
      setParseError("Could not read this file — upload a valid .xlsx workbook.");
      setValidated([]);
    }
  };

  const confirmImport = () => {
    if (!activeTemplate) return;
    const good = validated.filter((v) => !v.error).map((v) => v.row);
    add({
      templateId: activeTemplate.id,
      templateName: activeTemplate.name,
      fileName,
      rows: good,
    });
    setImportedOk(true);
    setValidated([]);
  };

  const reExport = (id: string) => {
    const imp = staged.find((s) => s.id === id);
    const t = imp && getTemplate(imp.templateId);
    if (!imp || !t) return;
    downloadExcel({
      filename: `${t.id}-imported`,
      sheetName: t.name,
      columns: t.columns,
      rows: imp.rows,
      title: `${t.name} — Imported ${imp.importedAt} (${imp.fileName})`,
    });
  };

  const validCount = validated.filter((v) => !v.error).length;
  const errorCount = validated.length - validCount;

  return (
    <>
      <PageHeader
        title="Import / Export Center"
        description="Two-way Excel flow for masters and transactions — download templates or current data, fill offline, upload back with validation"
      />

      <input
        ref={fileRef}
        type="file"
        accept=".xlsx"
        className="hidden"
        onChange={handleFile}
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {IMPORT_TEMPLATES.map((t) => (
          <Card key={t.id} className="flex flex-col p-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="h-4 w-4 shrink-0 text-primary" />
              <p className="text-sm font-semibold">{t.name}</p>
            </div>
            <p className="mt-1.5 flex-1 text-[11px] leading-relaxed text-muted-foreground">
              {t.description}
            </p>
            <div className="mt-3 grid grid-cols-1 gap-1.5">
              <Button variant="outline" size="sm" className="h-7 justify-start text-[11px]" onClick={() => downloadTemplate(t)}>
                <ArrowDownToLine className="h-3.5 w-3.5" /> Blank template (.xlsx)
              </Button>
              <Button variant="outline" size="sm" className="h-7 justify-start text-[11px]" onClick={() => exportCurrent(t)}>
                <ArrowUpFromLine className="h-3.5 w-3.5" /> Export current data
              </Button>
              <Button size="sm" className="h-7 justify-start text-[11px]" onClick={() => startUpload(t)}>
                <Upload className="h-3.5 w-3.5" /> Upload filled file
              </Button>
            </div>
          </Card>
        ))}
      </div>

      {/* Validation / preview panel */}
      {activeTemplate && (parseError || validated.length > 0 || importedOk) && (
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileUp className="h-4 w-4 text-primary" />
                {activeTemplate.name} — {fileName}
              </CardTitle>
              <CardDescription>
                {importedOk
                  ? "Import complete"
                  : parseError
                    ? "Upload problem"
                    : `${validCount} valid · ${errorCount} with errors — only valid rows import`}
              </CardDescription>
            </div>
            {validated.length > 0 && (
              <Button size="sm" disabled={validCount === 0} onClick={confirmImport}>
                <CheckCircle2 className="h-4 w-4" /> Import {validCount} rows
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {parseError && (
              <div className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger/5 p-3 text-xs">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                <span>{parseError}</span>
              </div>
            )}
            {importedOk && (
              <div className="flex items-start gap-2 rounded-md border border-success/40 bg-success/5 p-3 text-xs">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                <span>
                  Rows imported and staged below. In production they post to the
                  backend with the same validation plus referential checks
                  (duplicate codes, unknown warehouses, GSTIN verification).
                </span>
              </div>
            )}
            {validated.length > 0 && (
              <Table>
                <THead>
                  <TR>
                    <TH>Row</TH>
                    {activeTemplate.columns.map((c) => (
                      <TH key={c.key}>{c.header}</TH>
                    ))}
                    <TH>Validation</TH>
                  </TR>
                </THead>
                <TBody>
                  {validated.slice(0, 15).map((v, i) => (
                    <TR key={i}>
                      <TD className="text-muted-foreground">{i + 2}</TD>
                      {activeTemplate.columns.map((c) => (
                        <TD key={c.key} className="text-xs">{String(v.row[c.key] ?? "")}</TD>
                      ))}
                      <TD>
                        {v.error ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-danger">
                            <XCircle className="h-3.5 w-3.5" /> {v.error}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-success">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Valid
                          </span>
                        )}
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* Staged imports */}
      <Card>
        <CardHeader>
          <CardTitle>Imported datasets</CardTitle>
          <CardDescription>
            Everything brought in via Excel — re-export any dataset to complete the round trip.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {staged.length === 0 ? (
            <p className="py-4 text-xs text-muted-foreground">
              Nothing imported yet. Download a template above, fill it in Excel, and upload it back.
            </p>
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>When</TH><TH>Template</TH><TH>File</TH>
                  <TH className="text-right">Rows</TH><TH></TH>
                </TR>
              </THead>
              <TBody>
                {staged.map((s) => (
                  <TR key={s.id}>
                    <TD className="text-muted-foreground">{s.importedAt}</TD>
                    <TD className="font-medium">{s.templateName}</TD>
                    <TD className="text-muted-foreground">{s.fileName}</TD>
                    <TD className="text-right"><Badge tone="success">{s.rows.length}</Badge></TD>
                    <TD>
                      <div className="flex justify-end gap-1.5">
                        <Button variant="outline" size="sm" className="h-7 px-2 text-[11px]" onClick={() => reExport(s.id)}>
                          <FileSpreadsheet className="h-3.5 w-3.5" /> Export
                        </Button>
                        <Button variant="ghost" size="sm" className="h-7 px-2 text-[11px] text-danger" onClick={() => remove(s.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </>
  );
}
