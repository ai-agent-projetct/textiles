"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface StagedImport {
  id: string;
  templateId: string;
  templateName: string;
  fileName: string;
  rows: Record<string, string | number>[];
  importedAt: string;
}

interface ImportsState {
  staged: StagedImport[];
  add: (imp: Omit<StagedImport, "id" | "importedAt">) => void;
  remove: (id: string) => void;
}

export const useImports = create<ImportsState>()(
  persist(
    (set) => ({
      staged: [],
      add: (imp) =>
        set((s) => ({
          staged: [
            {
              ...imp,
              id: `IMP-${Date.now().toString(36)}`,
              importedAt: new Date().toLocaleString("en-IN", {
                day: "2-digit",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
              }),
            },
            ...s.staged,
          ].slice(0, 20),
        })),
      remove: (id) =>
        set((s) => ({ staged: s.staged.filter((x) => x.id !== id) })),
    }),
    { name: "mehala-erp-imports" }
  )
);
