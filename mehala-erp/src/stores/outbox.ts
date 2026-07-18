"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface SentEmail {
  id: string;
  to: string;
  subject: string;
  report: string;
  sentAt: string;
  via: "app" | "mail-client";
}

interface OutboxState {
  sent: SentEmail[];
  add: (email: Omit<SentEmail, "id" | "sentAt">) => void;
  clear: () => void;
}

export const useOutbox = create<OutboxState>()(
  persist(
    (set) => ({
      sent: [],
      add: (email) =>
        set((s) => ({
          sent: [
            {
              ...email,
              id: `EM-${Date.now().toString(36)}`,
              sentAt: new Date().toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              }),
            },
            ...s.sent,
          ].slice(0, 50),
        })),
      clear: () => set({ sent: [] }),
    }),
    { name: "mehala-erp-outbox" }
  )
);
