"use client";

import { useState } from "react";
import { Plus, Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

/**
 * A labelled <select> with an inline "add new" affordance. When the user adds
 * a value it is committed via onAdd and immediately selected.
 */
export function SelectWithAdd({
  label,
  value,
  onChange,
  options,
  onAdd,
  addLabel = "New",
  placeholder = "Add new…",
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
  onAdd: (v: string) => boolean;
  addLabel?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  const commit = () => {
    const v = draft.trim();
    if (!v) { setError("Enter a name."); return; }
    if (!onAdd(v)) { setError("Already exists."); return; }
    onChange(v);
    setDraft("");
    setAdding(false);
    setError("");
  };

  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <label className="block text-xs font-semibold text-muted-foreground">
          {label}{required && <span className="text-danger"> *</span>}
        </label>
        {!adding && (
          <button
            type="button"
            onClick={() => { setAdding(true); setError(""); }}
            className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:underline"
          >
            <Plus className="h-3 w-3" /> {addLabel}
          </button>
        )}
      </div>

      {adding ? (
        <div className="flex gap-1.5">
          <Input
            autoFocus
            placeholder={placeholder}
            value={draft}
            onChange={(e) => { setDraft(e.target.value); setError(""); }}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); commit(); } if (e.key === "Escape") setAdding(false); }}
          />
          <Button type="button" size="icon" className="h-9 w-9 shrink-0" onClick={commit} aria-label="Save"><Check className="h-4 w-4" /></Button>
          <Button type="button" size="icon" variant="outline" className="h-9 w-9 shrink-0" onClick={() => { setAdding(false); setError(""); }} aria-label="Cancel"><X className="h-4 w-4" /></Button>
        </div>
      ) : (
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {options.map((o) => (<option key={o} value={o}>{o}</option>))}
        </select>
      )}
      {error && <p className="mt-1 text-[11px] font-medium text-danger">{error}</p>}
    </div>
  );
}
