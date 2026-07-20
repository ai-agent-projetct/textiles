"use client";

/**
 * Product master — yarn products and counts kept separate (a production/sales
 * order = Product + Count, e.g. "Combed Hosiery Yarn" + "30s"). New products
 * and counts added here appear immediately in every product/count dropdown
 * (Production, Sales, Masters).
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

const SEED_PRODUCTS = [
  "Combed Hosiery Yarn",
  "Combed Weaving Yarn",
  "Carded Hosiery Yarn",
  "Carded Mélange Yarn",
  "Open End (OE) Yarn",
  "Doubled Yarn",
];

const SEED_COUNTS = ["20s", "24s", "30s", "34s", "40s", "60s", "2/60s"];

interface ProductsState {
  products: string[];
  counts: string[];
  addProduct: (name: string) => boolean;
  addCount: (name: string) => boolean;
  reset: () => void;
}

export const useProducts = create<ProductsState>()(
  persist(
    (set, get) => ({
      products: [...SEED_PRODUCTS],
      counts: [...SEED_COUNTS],
      addProduct: (name) => {
        const v = name.trim();
        if (!v || get().products.some((p) => p.toLowerCase() === v.toLowerCase())) return false;
        set((s) => ({ products: [...s.products, v] }));
        return true;
      },
      addCount: (name) => {
        const v = name.trim();
        if (!v || get().counts.some((c) => c.toLowerCase() === v.toLowerCase())) return false;
        set((s) => ({ counts: [...s.counts, v] }));
        return true;
      },
      reset: () => set({ products: [...SEED_PRODUCTS], counts: [...SEED_COUNTS] }),
    }),
    { name: "mehala-erp-products-v1" }
  )
);

/** Compose the display label used by orders, e.g. "30s Combed Hosiery Yarn". */
export function composeProduct(count: string, product: string): string {
  return `${count} ${product}`.trim();
}
