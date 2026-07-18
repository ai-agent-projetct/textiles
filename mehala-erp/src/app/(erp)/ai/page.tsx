"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toast";
import { aiInsights } from "@/lib/data";
import { nextId, useErp } from "@/stores/erp";
import { AlertTriangle, Bot, LineChart, Lightbulb, Send, ShieldAlert, Sparkles, User, Zap } from "lucide-react";

const KIND_META = {
  forecast: { icon: LineChart, tone: "info" as const, label: "Forecast" },
  anomaly: { icon: AlertTriangle, tone: "warning" as const, label: "Anomaly" },
  recommendation: { icon: Lightbulb, tone: "success" as const, label: "Recommendation" },
  risk: { icon: ShieldAlert, tone: "danger" as const, label: "Risk" },
};

/** Canned assistant responses keyed by topic — replaced by the Claude-powered
 *  assistant service in production (see docs/architecture.md → AI Services). */
function demoAnswer(q: string): string {
  const s = q.toLowerCase();
  if (s.includes("production"))
    return "Today's production is 18,450 kg (packed: 16,590 kg), 4.1% above yesterday. Comber is your week-4 bottleneck at 96% load — advancing PRD-0923 (OE route) frees 8T of combed capacity.";
  if (s.includes("outstanding") || s.includes("payment"))
    return "Total receivables are ₹3.27 Cr. Two accounts need attention: Kansal Textiles (₹1.12 Cr, 12 days overdue, 68% probability of further delay) and Balaji Knits (₹45.5 L, 31 days overdue — recommend credit hold until ₹15 L is collected).";
  if (s.includes("machine") || s.includes("breakdown"))
    return "RF-14 is down (spindle drive, WO-1873 in progress, ETA 2 hrs). Predictive model flags RF-09 with an 87%-confidence failure risk in 5 days — the same vibration signature RF-14 showed before failing. One preventive work order now avoids ~6.5 hrs of downtime.";
  if (s.includes("stock") || s.includes("cotton"))
    return "MCU-5 cotton is at 310 bales (18 days cover, below the 400-bale reorder level). Spot prices are trending +2.8% w/w — buying 500 bales this week saves an estimated ₹6.1 L versus month-end procurement.";
  return "I can answer questions about production, machines, stock, outstanding payments, quality and payroll from live ERP data. In production this assistant runs on the Claude API with tool access to the ERP's GraphQL layer.";
}

interface Msg {
  role: "user" | "assistant";
  text: string;
}

export default function AiPage() {
  const push = useToast((s) => s.push);
  const addWorkOrder = useErp((s) => s.addWorkOrder);
  const addPurchaseOrder = useErp((s) => s.addPurchaseOrder);

  const takeAction = (id: string) => {
    switch (id) {
      case "AI-88": {
        const wo = nextId("WO-", useErp.getState().workOrders);
        addWorkOrder({ id: wo, machine: "RF-09", type: "Preventive", issue: "AI-flagged: bearing inspection — vibration + temperature drift (87% conf.)", assignee: "E. Manoj", cost: 12000, status: "Open", downtimeHrs: 0 });
        push(`Work order ${wo} created`, "RF-09 preventive inspection scheduled within 5 days — visible in Maintenance → Work Orders.");
        break;
      }
      case "AI-86": {
        const po = nextId("PO-", useErp.getState().purchaseOrders);
        addPurchaseOrder({ id: po, vendor: "Guntur Cotton Traders", items: "MCU-5 Cotton — 500 bales (AI suggested buy)", amount: 12000000, date: "2026-07-16", delivery: "2026-07-24", status: "Pending Approval" });
        push(`${po} drafted`, "500 bales MCU-5 at current spot — est. saving ₹6.1 L vs month-end. Sent for approval (MD level).");
        break;
      }
      case "AI-87":
        push("Forecast pinned to production plan", "565 T July target loaded into capacity planning; comber bottleneck flagged for week 4.");
        break;
      case "AI-85":
        push("Energy audit task created", "Night-shift compressed-air leak survey assigned to Engineering for Unit 2, 02:00–05:00 window.", "warning");
        break;
      case "AI-84":
        push("Follow-up escalated", "Kansal Textiles moved to daily follow-up; credit review meeting added for Sales Manager.", "warning");
        break;
      case "AI-83":
        push("Allocation updated", "40s Combed moved to RF banks 21–28 from next doff — expected +3.1% output at same quality.");
        break;
    }
  };

  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      text: "Good morning! I'm the Mehala AI assistant. Ask me about today's production, machine health, stock cover, outstanding payments or quality trends.",
    },
  ]);
  const [input, setInput] = useState("");

  const send = () => {
    const q = input.trim();
    if (!q) return;
    setMessages((m) => [
      ...m,
      { role: "user", text: q },
      { role: "assistant", text: demoAnswer(q) },
    ]);
    setInput("");
  };

  return (
    <>
      <PageHeader
        title="AI Assistant & Insights"
        description="Forecasts, anomaly detection, failure prediction and a conversational assistant over ERP data"
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        {/* Insights feed */}
        <div className="space-y-3 xl:col-span-2">
          <div className="grid gap-3 sm:grid-cols-2">
            {aiInsights.map((ins) => {
              const meta = KIND_META[ins.kind];
              return (
                <Card key={ins.id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={meta.tone}>
                      <meta.icon className="h-3 w-3" /> {meta.label}
                    </Badge>
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {ins.module}
                    </span>
                  </div>
                  <p className="mt-2.5 text-sm font-semibold leading-snug">{ins.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{ins.detail}</p>
                  <div className="mt-3 flex items-center gap-2">
                    <Progress value={ins.confidence} className="h-1.5 flex-1" tone={ins.confidence >= 85 ? "success" : ins.confidence >= 70 ? "primary" : "warning"} />
                    <span className="text-[10px] font-bold text-muted-foreground">{ins.confidence}% conf.</span>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-2.5 h-7 w-full text-[11px]"
                    onClick={() => takeAction(ins.id)}
                  >
                    <Zap className="h-3.5 w-3.5" /> Take action
                  </Button>
                </Card>
              );
            })}
          </div>
        </div>

        {/* Chat */}
        <Card className="flex h-[600px] flex-col">
          <CardHeader className="border-b">
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> Ask Mehala AI
            </CardTitle>
            <CardDescription>Demo answers from today&apos;s data — try “production”, “machines”, “stock”, “payments”.</CardDescription>
          </CardHeader>
          <CardContent className="flex-1 space-y-3 overflow-y-auto py-4">
            {messages.map((m, i) => (
              <div key={i} className={`flex gap-2.5 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                    m.role === "user" ? "bg-secondary text-secondary-foreground" : "bg-primary/15 text-primary"
                  }`}
                >
                  {m.role === "user" ? <User className="h-3.5 w-3.5" /> : <Bot className="h-3.5 w-3.5" />}
                </div>
                <div
                  className={`max-w-[85%] rounded-lg px-3 py-2 text-xs leading-relaxed ${
                    m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
          </CardContent>
          <div className="flex gap-2 border-t p-3">
            <Input
              placeholder="Ask about production, stock, machines…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
            />
            <Button size="icon" onClick={send} aria-label="Send">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      </div>
    </>
  );
}
