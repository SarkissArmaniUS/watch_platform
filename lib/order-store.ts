import { brandKey, findProduct } from "@/brands";
import { orderSchema, type Order } from "./orders";
import { savedList } from "./saved-list";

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

/** Orders of watches from the design studio, and how to keep two open pages in step. */
export const { useList: useOrders, watch: watchOrders } = savedList(KEY, readOrders);
