import { z } from "zod";
import { customerSchema, MAX_TEXT, OrderError } from "./orders";
import type { ShopItem } from "./shop";

const statuses = ["new", "offered", "accepted", "confirmed", "declined"] as const;
export type ShopStatus = (typeof statuses)[number];

export const ideaIds = ["strap", "engraving", "dial", "hands", "bezel", "other"] as const;
export type Idea = (typeof ideaIds)[number];

const text = z.string().trim().max(MAX_TEXT);
const price = z.number().int().min(0).max(1_000_000);

export const shopOrderSchema = z.object({
  id: z.string().regex(/^SH-\d{4,}$/),
  at: z.string(),
  /** `order` buys the watch as it is, `custom` asks the watchmaker for changes first. */
  kind: z.enum(["order", "custom"]),
  /** Copied from the shop, so a later price cannot change an old order. */
  item: z.object({ id: z.string(), name: z.string(), price }),
  /** The customer already has this watch and only wants it changed. */
  owned: z.boolean(),
  ideas: z.array(z.enum(ideaIds)),
  text,
  customer: customerSchema,
  status: z.enum(statuses),
  reply: z.object({ text, price: price.nullable() }).nullable(),
});
export type ShopOrder = z.infer<typeof shopOrderSchema>;

const must = (ok: boolean, message: string): void => {
  if (!ok) throw new OrderError(message);
};

export type ShopWish = { kind: ShopOrder["kind"]; owned: boolean; ideas: Idea[]; text: string };

export function createShopOrder(existing: ShopOrder[], item: ShopItem, customer: z.input<typeof customerSchema>, wish: ShopWish): ShopOrder {
  const custom = wish.kind === "custom";
  const clean = text.parse(wish.text);
  must(!custom || wish.ideas.length > 0 || clean !== "", "Choose an idea or describe what you want");
  const last = Math.max(0, ...existing.map((o) => Number(o.id.split("-")[1])));
  return {
    id: `SH-${String(last + 1).padStart(4, "0")}`,
    at: new Date().toISOString(),
    kind: wish.kind,
    item: { id: item.id, name: `${item.brand} ${item.model}`, price: item.price },
    owned: custom && wish.owned,
    ideas: custom ? wish.ideas : [],
    text: clean,
    customer: customerSchema.parse(customer),
    status: "new",
    reply: null,
  };
}

/** What the customer pays in all: nothing for a watch they already have. */
export const total = (order: ShopOrder): number => (order.owned ? 0 : order.item.price) + (order.reply?.price ?? 0);

/** The watchmaker takes an order for a watch as it is. */
export function confirmOrder(order: ShopOrder): ShopOrder {
  must(order.status === "new" && order.kind === "order", "This order is already answered");
  return { ...order, status: "confirmed" };
}

/** The watchmaker says what the change is and what it costs. */
export function offerChange(order: ShopOrder, reply: string, extra: number): ShopOrder {
  must(order.status === "new" && order.kind === "custom", "This request is already answered");
  const clean = text.min(1, "Describe the work").parse(reply);
  must(price.safeParse(extra).success, "Enter a price in whole francs");
  return { ...order, status: "offered", reply: { text: clean, price: extra } };
}

export function declineOrder(order: ShopOrder, reply: string): ShopOrder {
  must(order.status === "new", "This order is already answered");
  return { ...order, status: "declined", reply: { text: text.min(1).parse(reply), price: null } };
}

export function answerOffer(order: ShopOrder, accept: boolean): ShopOrder {
  must(order.status === "offered", "There is no offer to answer");
  return { ...order, status: accept ? "accepted" : "declined" };
}

/** Saved data is checked like any outside input: a damaged order is skipped, the rest stay. */
export function readShopOrders(raw: string | null): ShopOrder[] {
  let list: unknown;
  try {
    list = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(list)) return [];
  return list.flatMap((entry) => {
    const order = shopOrderSchema.safeParse(entry);
    return order.success ? [order.data] : [];
  });
}
