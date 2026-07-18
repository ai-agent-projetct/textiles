"use client";

import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, THead, TBody, TR, TH, TD } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { MODULE_ACCESS, ROLES, type ModuleId } from "@/lib/rbac";
import { effectiveAccess, useErp } from "@/stores/erp";
import { Check, Minus, RotateCcw } from "lucide-react";

const AUDIT_LOG = [
  { time: "16 Jul 09:44", user: "admin@mehala.in", action: "APPROVE", detail: "PO-2214 approved (₹6.4L) — Lakshmi Card Clothing", ip: "10.2.1.14" },
  { time: "16 Jul 09:31", user: "stores.u1@mehala.in", action: "CREATE", detail: "GRN-3315 posted against PO-2213 (partial)", ip: "10.2.3.22" },
  { time: "16 Jul 08:52", user: "qa.lab@mehala.in", action: "UPDATE", detail: "Lot L-2287 moved to QC Hold — Uster CV% 14.6", ip: "10.2.4.09" },
  { time: "16 Jul 08:15", user: "hr@mehala.in", action: "EXPORT", detail: "Attendance muster (Jun) exported to Excel", ip: "10.2.1.31" },
  { time: "16 Jul 07:58", user: "system", action: "ALERT", detail: "IoT: Compressor C-2 vibration threshold exceeded", ip: "plc-gw-02" },
  { time: "15 Jul 22:40", user: "md@mehala.in", action: "LOGIN", detail: "2FA login from new device (approved)", ip: "49.37.x.x" },
];

const INITIAL_SESSIONS = [
  { user: "V. Kumar (MD)", device: "Chrome · Windows", branch: "Tiruppur HQ", since: "07:02", status: "Active" },
  { user: "S. Priya (QA)", device: "Mobile App · Android", branch: "Unit 1", since: "06:12", status: "Active" },
  { user: "E. Manoj (Maint.)", device: "Mobile App · Android", branch: "Unit 2", since: "08:31", status: "Active" },
  { user: "Auditor — KPMG", device: "Edge · Windows", branch: "Remote (IP-restricted)", since: "09:15", status: "Read-only" },
];

const MODULES = Object.keys(MODULE_ACCESS) as ModuleId[];

export default function AdminPage() {
  const [sessions, setSessions] = useState(INITIAL_SESSIONS);
  const rbacOverrides = useErp((s) => s.rbacOverrides);
  const toggleRbac = useErp((s) => s.toggleRbac);
  const resetDemo = useErp((s) => s.resetDemo);
  const push = useToast((s) => s.push);

  const overrideCount = Object.keys(rbacOverrides).length;

  return (
    <>
      <PageHeader
        title="Administration"
        description="Roles & permissions, audit logs, sessions and security controls"
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              resetDemo();
              push("Demo data reset", "All collections restored to seed state — orders, batches, vouchers and RBAC overrides cleared.", "info");
            }}
          >
            <RotateCcw className="h-4 w-4" /> Reset demo data
          </Button>
        }
      />

      <Tabs defaultValue="rbac">
        <TabsList>
          <TabsTrigger value="rbac">Role Permissions</TabsTrigger>
          <TabsTrigger value="audit">Audit Log</TabsTrigger>
          <TabsTrigger value="sessions">Sessions & Security</TabsTrigger>
        </TabsList>

        <TabsContent value="rbac">
          <Card>
            <CardHeader>
              <CardTitle>Module access matrix — click any cell to toggle</CardTitle>
              <CardDescription>
                Live RBAC editing: changes apply to sidebars <em>immediately</em> — log in as that role to see it.
                {overrideCount > 0 && ` ${overrideCount} module${overrideCount > 1 ? "s" : ""} customised from defaults.`}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR>
                    <TH className="sticky left-0 bg-card">Role</TH>
                    {MODULES.map((m) => (
                      <TH key={m} className="text-center capitalize">{m}</TH>
                    ))}
                  </TR>
                </THead>
                <TBody>
                  {ROLES.map((role) => (
                    <TR key={role}>
                      <TD className="sticky left-0 bg-card font-medium">{role}</TD>
                      {MODULES.map((m) => {
                        const has = effectiveAccess(rbacOverrides, m).includes(role);
                        return (
                          <TD key={m} className="text-center">
                            <button
                              className="rounded p-1 transition-colors hover:bg-muted"
                              aria-label={`Toggle ${role} access to ${m}`}
                              onClick={() => {
                                toggleRbac(m, role);
                                push(
                                  `${role} ${has ? "removed from" : "granted"} ${m}`,
                                  "Applied instantly — active sessions with this role see the sidebar change on next navigation.",
                                  has ? "warning" : "success"
                                );
                              }}
                            >
                              {has ? (
                                <Check className="mx-auto h-4 w-4 text-success" />
                              ) : (
                                <Minus className="mx-auto h-3.5 w-3.5 text-muted-foreground/40" />
                              )}
                            </button>
                          </TD>
                        );
                      })}
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="audit">
          <Card>
            <CardHeader>
              <CardTitle>Audit trail</CardTitle>
              <CardDescription>Every create/update/approve/export is logged with user, IP and payload diff.</CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <THead>
                  <TR><TH>Time</TH><TH>User</TH><TH>Action</TH><TH>Detail</TH><TH>IP / Source</TH></TR>
                </THead>
                <TBody>
                  {AUDIT_LOG.map((a, i) => (
                    <TR key={i}>
                      <TD className="text-muted-foreground">{a.time}</TD>
                      <TD className="font-medium">{a.user}</TD>
                      <TD>
                        <Badge tone={a.action === "ALERT" ? "danger" : a.action === "APPROVE" ? "success" : "info"}>
                          {a.action}
                        </Badge>
                      </TD>
                      <TD className="max-w-[380px] truncate">{a.detail}</TD>
                      <TD className="font-mono text-xs text-muted-foreground">{a.ip}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Active sessions</CardTitle>
                <CardDescription>Force-logout revokes the refresh token immediately.</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <THead>
                    <TR><TH>User</TH><TH>Device</TH><TH>Branch</TH><TH>Since</TH><TH>Status</TH><TH></TH></TR>
                  </THead>
                  <TBody>
                    {sessions.map((s) => (
                      <TR key={s.user}>
                        <TD className="font-medium">{s.user}</TD>
                        <TD className="text-muted-foreground">{s.device}</TD>
                        <TD>{s.branch}</TD>
                        <TD>{s.since}</TD>
                        <TD><Badge tone={statusTone(s.status)}>{s.status}</Badge></TD>
                        <TD>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-6 px-2 text-[10px] text-danger"
                            onClick={() => {
                              setSessions((prev) => prev.filter((x) => x.user !== s.user));
                              push(`Session revoked — ${s.user}`, "Refresh token invalidated; device must re-authenticate with 2FA.", "warning");
                            }}
                          >
                            Force logout
                          </Button>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
                {sessions.length === 0 && (
                  <p className="py-4 text-center text-xs text-muted-foreground">No other active sessions.</p>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Security posture</CardTitle>
                <CardDescription>Enforced platform-wide; configured here.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {[
                  { label: "Two-factor authentication", value: "Enforced for all manager+ roles" },
                  { label: "Session timeout", value: "30 min idle · 12 h absolute" },
                  { label: "IP restrictions", value: "Auditor & vendor portals allow-listed" },
                  { label: "Encrypted backups", value: "Hourly WAL + nightly full → S3 (30d)" },
                  { label: "Disaster recovery", value: "Cross-region replica · RPO 15 min · RTO 1 h" },
                  { label: "API rate limiting", value: "Per-role quotas via gateway" },
                ].map((r) => (
                  <div key={r.label} className="flex items-center justify-between gap-3 rounded-md border p-3">
                    <span className="text-xs font-semibold">{r.label}</span>
                    <span className="text-right text-[11px] text-muted-foreground">{r.value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
