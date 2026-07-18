"use client";

import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { useEffect, useState } from "react";
import { Bell, LogOut, Menu, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GlobalSearch } from "@/components/global-search";
import { useAuth } from "@/stores/auth";
import { liveAlerts } from "@/lib/data";

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [showAlerts, setShowAlerts] = useState(false);
  const user = useAuth((s) => s.user);
  const logout = useAuth((s) => s.logout);
  const router = useRouter();

  useEffect(() => setMounted(true), []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md lg:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        onClick={onMenuClick}
        aria-label="Toggle menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      <GlobalSearch />

      <div className="ml-auto flex items-center gap-1.5">
        <span className="mr-1 hidden items-center gap-1.5 rounded-full bg-success/10 px-2.5 py-1 text-[11px] font-semibold text-success sm:inline-flex">
          <span className="h-1.5 w-1.5 animate-pulse-dot rounded-full bg-success" />
          Live · Unit 1–3
        </span>

        {mounted && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            {resolvedTheme === "dark" ? (
              <Sun className="h-[18px] w-[18px]" />
            ) : (
              <Moon className="h-[18px] w-[18px]" />
            )}
          </Button>
        )}

        <div className="relative">
          <Button
            variant="ghost"
            size="icon"
            aria-label="Notifications"
            onClick={() => setShowAlerts((v) => !v)}
          >
            <Bell className="h-[18px] w-[18px]" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger" />
          </Button>
          {showAlerts && (
            <div className="absolute right-0 top-11 w-80 rounded-lg border bg-card p-2 shadow-card-hover">
              <p className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">
                Live Alerts
              </p>
              <div className="max-h-80 space-y-1 overflow-y-auto">
                {liveAlerts.slice(0, 5).map((a) => (
                  <div key={a.id} className="rounded-md px-2 py-1.5 hover:bg-muted">
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        tone={
                          a.severity === "critical"
                            ? "danger"
                            : a.severity === "warning"
                              ? "warning"
                              : "info"
                        }
                      >
                        {a.module}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {a.time}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-snug">{a.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="ml-1 flex items-center gap-2.5 border-l pl-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary">
            {user?.name
              .split(" ")
              .map((p) => p[0])
              .slice(0, 2)
              .join("") ?? "?"}
          </div>
          <div className="hidden leading-tight sm:block">
            <p className="text-xs font-semibold">{user?.name}</p>
            <p className="text-[10px] text-muted-foreground">{user?.role}</p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Logout"
            onClick={() => {
              logout();
              router.push("/login");
            }}
          >
            <LogOut className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </header>
  );
}
