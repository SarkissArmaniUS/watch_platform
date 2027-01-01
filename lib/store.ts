import { create } from "zustand";
import { defaultProduct } from "@/brands";
import type { Group, Product } from "./brand";
import { defaultBuild, type Build } from "./build";

type State = {
  product: Product;
  build: Build;
  activePart: string | null;
  /** The open tab of the design studio. */
  group: Group;
  /** A photo chosen on the home page, waiting for the design studio to read it. */
  photo: File | null;
  /** Requests the customer keeps for the watchmaker. */
  requests: string[];
  choose: (changes: Build, activePart?: string) => void;
  /** Opens another watch, or the same one with other parts. */
  load: (product: Product, build: Build) => void;
  reset: () => void;
  setActivePart: (partId: string | null) => void;
  setRequests: (requests: string[]) => void;
  setGroup: (group: Group) => void;
  setPhoto: (photo: File | null) => void;
};

/** The tab a part is listed under. Without a part the open tab stays. */
const groupOf = (s: State, partId?: string | null): Group => s.product.parts.find((p) => p.id === partId)?.group ?? s.group;

export const useWatch = create<State>()((set) => ({
  product: defaultProduct,
  build: defaultBuild(defaultProduct),
  activePart: null,
  group: "case",
  photo: null,
  requests: [],
  choose: (changes, activePart) =>
    set((s) => ({ build: { ...s.build, ...changes }, activePart: activePart ?? s.activePart, group: groupOf(s, activePart) })),
  load: (product, build) => set({ product, build, activePart: null, requests: [] }),
  reset: () => set((s) => ({ build: defaultBuild(s.product), activePart: null, requests: [] })),
  setActivePart: (activePart) => set((s) => ({ activePart, group: groupOf(s, activePart) })),
  setRequests: (requests) => set({ requests }),
  setGroup: (group) => set({ group, activePart: null }),
  setPhoto: (photo) => set({ photo }),
}));
