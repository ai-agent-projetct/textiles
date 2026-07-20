"use client";

/**
 * Client-side PDF generation (jspdf, loaded on demand). Produces real .pdf
 * downloads for documents/receipts and partner statements from the Document
 * Flow. In production these render server-side from templates, but the layout
 * matches so nothing changes for the user.
 */

import type { FlowDoc } from "@/stores/docflow";

const COMPANY = "Mehala Carona Textiles Pvt Ltd";
const ADDRESS = "12 Avinashi Road, Tiruppur 641602, Tamil Nadu · GSTIN 33AAACM1234P1ZV";

function inr(n: number): string {
  return "Rs " + new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 }).format(n);
}

async function getJsPdf() {
  const mod = await import("jspdf");
  return mod.jsPDF ?? (mod as unknown as { default: typeof import("jspdf").jsPDF }).default;
}

function isReceipt(type: FlowDoc["type"]) {
  return type === "Incoming Payment" || type === "Outgoing Payment";
}

/** A single document/receipt as a one-page PDF. */
export async function downloadDocPdf(doc: FlowDoc) {
  const JsPDF = await getJsPdf();
  const pdf = new JsPDF({ unit: "pt", format: "a4" });
  const W = pdf.internal.pageSize.getWidth();
  const M = 48;
  let y = 56;

  // Header
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(16);
  pdf.text(COMPANY, M, y);
  y += 16;
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8.5);
  pdf.setTextColor(110);
  pdf.text(ADDRESS, M, y);
  pdf.setTextColor(20);

  // Document title band
  y += 28;
  const title = isReceipt(doc.type) ? `${doc.type} — RECEIPT` : doc.type.toUpperCase();
  pdf.setFillColor(79, 70, 229);
  pdf.rect(M, y - 14, W - M * 2, 24, "F");
  pdf.setTextColor(255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(11);
  pdf.text(title, M + 10, y + 2);
  pdf.setTextColor(20);

  // Meta rows
  y += 40;
  const row = (label: string, value: string) => {
    pdf.setFont("helvetica", "bold"); pdf.setFontSize(9.5);
    pdf.text(label, M, y);
    pdf.setFont("helvetica", "normal");
    pdf.text(value, M + 150, y);
    y += 20;
  };
  row("Document No", doc.id);
  row("Business Partner", doc.partner);
  row("Date", doc.date);
  row("Status", doc.status);
  row("Amount", inr(doc.amount));
  if (doc.baseId) row("Copied From", doc.baseId);
  if (doc.targetIds.length) row("Linked To", doc.targetIds.join(", "));

  // Detail box
  y += 6;
  pdf.setDrawColor(220);
  pdf.setFillColor(247, 247, 250);
  pdf.roundedRect(M, y, W - M * 2, 54, 4, 4, "FD");
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(8.5); pdf.setTextColor(110);
  pdf.text("PARTICULARS", M + 10, y + 16);
  pdf.setTextColor(20); pdf.setFont("helvetica", "normal"); pdf.setFontSize(10);
  pdf.text(pdf.splitTextToSize(doc.detail, W - M * 2 - 20), M + 10, y + 34);
  y += 80;

  // Amount highlight for receipts
  if (isReceipt(doc.type)) {
    pdf.setFillColor(22, 163, 74);
    pdf.roundedRect(M, y, W - M * 2, 34, 4, 4, "F");
    pdf.setTextColor(255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(11);
    pdf.text(doc.type === "Incoming Payment" ? "AMOUNT RECEIVED" : "AMOUNT PAID", M + 10, y + 22);
    pdf.text(inr(doc.amount), W - M - 10, y + 22, { align: "right" });
    pdf.setTextColor(20);
    y += 54;
  }

  // Footer
  pdf.setDrawColor(220); pdf.line(M, 780, W - M, 780);
  pdf.setFontSize(8); pdf.setTextColor(120);
  pdf.text(`Computer-generated ${doc.type} · ${COMPANY} · ${new Date().toLocaleString("en-IN")}`, M, 796);

  pdf.save(`${doc.id}-${doc.partner.replace(/[^\w]+/g, "-")}.pdf`);
}

/** A partner statement listing every document in their history. */
export async function downloadPartnerStatementPdf(partner: string, docs: FlowDoc[]) {
  const JsPDF = await getJsPdf();
  const pdf = new JsPDF({ unit: "pt", format: "a4" });
  const W = pdf.internal.pageSize.getWidth();
  const M = 40;
  let y = 54;

  pdf.setFont("helvetica", "bold"); pdf.setFontSize(15);
  pdf.text(COMPANY, M, y); y += 15;
  pdf.setFont("helvetica", "normal"); pdf.setFontSize(8.5); pdf.setTextColor(110);
  pdf.text(ADDRESS, M, y); pdf.setTextColor(20); y += 26;

  pdf.setFillColor(79, 70, 229); pdf.rect(M, y - 14, W - M * 2, 24, "F");
  pdf.setTextColor(255); pdf.setFont("helvetica", "bold"); pdf.setFontSize(11);
  pdf.text(`PARTNER STATEMENT — ${partner.toUpperCase()}`, M + 10, y + 2);
  pdf.setTextColor(20); y += 40;

  // Table header
  const cols = [M, M + 78, M + 200, M + 330, M + 415, M + 480];
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(8.5); pdf.setTextColor(90);
  ["Document", "Type", "Detail", "Date", "Amount", "Status"].forEach((h, i) =>
    pdf.text(h, cols[i], y)
  );
  pdf.setTextColor(20); pdf.setDrawColor(210); pdf.line(M, y + 4, W - M, y + 4);
  y += 18;

  pdf.setFont("helvetica", "normal"); pdf.setFontSize(8.5);
  let total = 0;
  for (const d of docs) {
    if (y > 760) { pdf.addPage(); y = 54; }
    pdf.text(d.id, cols[0], y);
    pdf.text(pdf.splitTextToSize(d.type, 118), cols[1], y);
    pdf.text(pdf.splitTextToSize(d.detail, 125), cols[2], y);
    pdf.text(d.date, cols[3], y);
    pdf.text(inr(d.amount), cols[4], y);
    pdf.text(d.status, cols[5], y);
    total += d.amount;
    y += 22;
  }

  pdf.setDrawColor(210); pdf.line(M, y - 6, W - M, y - 6);
  pdf.setFont("helvetica", "bold"); pdf.setFontSize(9.5);
  pdf.text(`${docs.length} documents`, M, y + 8);
  pdf.text(`Total value ${inr(total)}`, cols[4], y + 8);

  pdf.setFontSize(8); pdf.setTextColor(120);
  pdf.text(`Generated ${new Date().toLocaleString("en-IN")} · ${COMPANY}`, M, 812);

  pdf.save(`statement-${partner.replace(/[^\w]+/g, "-")}.pdf`);
}
