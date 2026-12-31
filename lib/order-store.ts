import { create } from "zustand";
import { brandKey, findProduct } from "@/brands";
import { orderSchema, type Order } from "./orders";

const KEY = `watch-platform:orders:${brandKey}`;

/** Saved data is checked like any outside input: a damaged order is skipped, the rest stay. */
export function readOrders(raw: string | null): Order[] {
  let list: unknown;
  try {
    list = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) => {
    const order = orderSchema.safeParse(item);
    const product = order.success && findProduct(order.data.product);
    return product && order.data.notes.every((n) => product.parts.some((p) => p.id === n.partId)) ? [order.data] : [];
  });
}

type State = {
  orders: Order[] | null;
  load: () => void;
  /** Reads the latest saved orders, applies the change and saves. False when saving is not allowed. */
  save: (change: (orders: Order[]) => Order[]) => boolean;
};

const stored = () => {
  try {
    return readOrders(window.localStorage.getItem(KEY));
  } catch {
    return [];
  }
};

export const useOrders = create<State>()((set) => ({
  orders: null,
  load: () => set({ orders: stored() }),
  save: (change) => {
    const orders = change(stored());
    try {
      window.localStorage.setItem(KEY, JSON.stringify(orders));
    } catch {
      return false;
    }
    set({ orders });
    return true;
  },
}));

/** Keeps the customer page and the watchmaker room in step when both are open. */
export function watchOrders(): () => void {
  const { load } = useOrders.getState();
  load();
  const listen = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) load();
  };
  window.addEventListener("storage", listen);
  return () => window.removeEventListener("storage", listen);
}
