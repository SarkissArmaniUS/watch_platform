import { create } from "zustand";
import { defaultProduct } from "@/brands";
import type { Product } from "./brand";
import { defaultBuild, type Build } from "./build";

type State = {
  product: Product;
  build: Build;
  activePart: string | null;
  /** Requests the customer keeps for the watchmaker. */
  requests: string[];
  choose: (changes: Build, activePart?: string) => void;
  /** Opens another watch, or the same one with other parts. */
  load: (product: Product, build: Build) => void;
  reset: () => void;
  setActivePart: (partId: string | null) => void;
  setRequests: (requests: string[]) => void;
};

export const useWatch = create<State>()((set) => ({
  product: defaultProduct,
  build: defaultBuild(defaultProduct),
  activePart: null,
  requests: [],
  choose: (changes, activePart) =>
    set((s) => ({ build: { ...s.build, ...changes }, activePart: activePart ?? s.activePart })),
  load: (product, build) => set({ product, build, activePart: null, requests: [] }),
  reset: () => set((s) => ({ build: defaultBuild(s.product), activePart: null, requests: [] })),
  setActivePart: (activePart) => set({ activePart }),
  setRequests: (requests) => set({ requests }),
}));
