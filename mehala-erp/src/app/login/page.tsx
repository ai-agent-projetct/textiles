"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Layers, Lock, ScanFace, Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ROLES, type Role } from "@/lib/rbac";
import { useAuth } from "@/stores/auth";

/**
 * Demo authentication: pick a role and sign in. Production replaces this with
 * JWT + OAuth + 2FA + face/biometric login against the NestJS auth service
 * (see docs/architecture.md → Authentication).
 */
export default function LoginPage() {
  const [name, setName] = useState("Vinoth Kumar");
  const [role, setRole] = useState<Role>("Managing Director");
  const login = useAuth((s) => s.login);
  const router = useRouter();

  const handleLogin = () => {
    login({
      name: name.trim() || "Demo User",
      email: "vinothaigen@gmail.com",
      role,
      branch: "Tiruppur HQ — Unit 1",
    });
    router.push("/dashboard");
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0b0d1a] p-4">
      {/* ambient background */}
      <div className="pointer-events-none absolute -left-40 -top-40 h-[480px] w-[480px] rounded-full bg-indigo-600/25 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -right-40 h-[480px] w-[480px] rounded-full bg-teal-500/20 blur-[120px]" />

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-xl md:grid-cols-2">
        {/* Brand panel */}
        <div className="hidden flex-col justify-between border-r border-white/10 p-10 md:flex">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500 text-white shadow-lg">
              <Layers className="h-5 w-5" />
            </div>
            <div className="leading-tight text-white">
              <p className="font-bold tracking-tight">Mehala ERP</p>
              <p className="text-[10px] uppercase tracking-widest text-white/50">
                Carona Textiles Pvt Ltd
              </p>
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-bold leading-tight text-white">
              Cotton to Yarn.
              <br />
              <span className="text-indigo-300">One system.</span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/60">
              Production, quality, inventory, maintenance, HRMS, finance and AI
              insights for every unit and branch — in real time.
            </p>
          </div>
          <p className="text-[11px] text-white/40">
            ISO 9001 · 50,400 spindles · 3 units · Tiruppur, Tamil Nadu
          </p>
        </div>

        {/* Login form */}
        <div className="bg-card p-8 sm:p-10">
          <h2 className="text-xl font-bold tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Demo workspace — choose a role to explore its RBAC view.
          </p>

          <div className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                Full name
              </label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                Role
              </label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as Role)}
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-muted-foreground">
                Password
              </label>
              <Input type="password" defaultValue="demo-password" />
            </div>

            <Button className="w-full" size="lg" onClick={handleLogin}>
              <Lock className="h-4 w-4" /> Sign in to workspace
            </Button>

            <div className="flex items-center gap-3 py-1">
              <div className="h-px flex-1 bg-border" />
              <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                or
              </span>
              <div className="h-px flex-1 bg-border" />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={handleLogin}>
                <ScanFace className="h-4 w-4" /> Face login
              </Button>
              <Button variant="outline" onClick={handleLogin}>
                <Fingerprint className="h-4 w-4" /> Biometric
              </Button>
            </div>

            <p className="pt-2 text-center text-[11px] leading-relaxed text-muted-foreground">
              2FA, OAuth SSO and device trust are enforced in production.
            </p>
            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              HR team? <a href="/hr/login" className="font-semibold text-primary hover:underline">Open the HRMS Portal →</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
