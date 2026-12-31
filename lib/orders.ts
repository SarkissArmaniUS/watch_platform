import { z } from "zod";
import type { Product } from "./brand";
import { activeParts, selectedOption, type Build } from "./build";
import { checkBuild } from "./rules";

export const MAX_TEXT = 500;
const text = z.string().trim().max(MAX_TEXT);
const someText = text.min(1);
export const customerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.email().max(200),
});

const statuses = ["new", "waiting_customer", "waiting_master", "approved", "rejected"] as const;
const events = [
  "created", "changed", "note", "proposed", "accepted", "declined", "answered", "returned", "approved", "rejected",
] as const;
export type OrderStatus = (typeof statuses)[number];
export type OrderEvent = (typeof events)[number];

const buildSchema = z.record(z.string(), z.string());
const versionSchema = z.object({
  n: z.number().int().positive(),
  at: z.string(),
  by: z.enum(["customer", "master"]),
  event: z.enum(events),
  detail: z.string(),
  build: buildSchema,
  /** Copied from the catalogue, so a later catalogue cannot change an old version. */
  parts: z.array(z.object({ id: z.string(), part: z.string(), article: z.string(), label: z.string() })),
  result: z.enum(["possible", "needs_master", "impossible"]),
});
const point = z.tuple([z.number(), z.number(), z.number()]);
export const orderSchema = z.object({
  id: z.string().regex(/^[A-Z]{2,4}-\d{4,}$/),
  /** Orders from before there were two watches are all chronographs. */
  product: z.string().default("chronograph"),
  catalogVersion: z.string(),
  customer: customerSchema,
  status: z.enum(statuses),
  versions: z.array(versionSchema).min(1),
  requests: z.array(
    z.object({ text: someText, reply: z.object({ yes: z.boolean(), text }).nullable() }),
  ),
  notes: z.array(z.object({ partId: z.string(), text: someText, at: point.nullable(), version: z.number() })),
  proposal: z.object({ partId: z.string(), optionId: z.string(), text }).nullable(),
  approvedVersion: z.number().nullable(),
});
export type Order = z.infer<typeof orderSchema>;
export type Version = Order["versions"][number];
type Actor = Version["by"];

/** A step that the order's state or the rules do not allow. */
export class OrderError extends Error {}
const must = (ok: boolean, message: string): void => {
  if (!ok) throw new OrderError(message);
};

export const latest = (order: Order): Version => order.versions.at(-1)!;
export const openRequests = (order: Order): number => order.requests.filter((r) => r.reply === null).length;
const closed = (order: Order) => order.status === "approved" || order.status === "rejected";

const label = (product: Product, partId: string, optionId: string): string => {
  const part = product.parts.find((p) => p.id === partId);
  const option = part?.options.find((o) => o.id === optionId);
  must(part !== undefined && option !== undefined, "This part is not in the catalogue");
  return `${part!.label}, ${option!.label}`;
};

function version(product: Product, n: number, by: Actor, event: OrderEvent, detail: string, build: Build): Version {
  // Written out in full, so the version never depends on today's defaults.
  const full = Object.fromEntries(product.parts.map((p) => [p.id, selectedOption(p, build).id]));
  return {
    n,
    at: new Date().toISOString(),
    by,
    event,
    detail,
    build: full,
    parts: activeParts(product, full).map((p) => {
      const option = selectedOption(p, build);
      return { id: p.id, part: p.label, article: option.article, label: option.label };
    }),
    result: checkBuild(product, full).result,
  };
}

/** Adds a version. Old versions are never touched, and any change takes an approval back. */
function step(
  product: Product, order: Order, by: Actor, event: OrderEvent, detail: string, change: Partial<Order>, build = latest(order).build,
): Order {
  return {
    ...order,
    approvedVersion: null,
    ...change,
    versions: [...order.versions, version(product, latest(order).n + 1, by, event, detail, build)],
  };
}

export function createOrder(
  product: Product, existing: Order[], build: Build, customer: z.input<typeof customerSchema>, requests: string[],
): Order {
  must(checkBuild(product, build).result !== "impossible", "This watch cannot be made");
  const last = Math.max(0, ...existing.map((o) => Number(o.id.split("-")[1])));
  return {
    id: `${product.orderPrefix}-${String(last + 1).padStart(4, "0")}`,
    product: product.id,
    catalogVersion: product.catalogVersion,
    customer: customerSchema.parse(customer),
    status: "new",
    versions: [version(product, 1, "customer", "created", "", build)],
    requests: requests.map((r) => ({ text: someText.parse(r), reply: null })),
    notes: [],
    proposal: null,
    approvedVersion: null,
  };
}

/** The customer sends a changed watch, also after approval. */
export function changeWatch(product: Product, order: Order, build: Build, newRequests: string[]): Order {
  must(order.status !== "rejected", "This order is closed");
  must(checkBuild(product, build).result !== "impossible", "This watch cannot be made");
  const requests = [...order.requests, ...newRequests.map((r) => ({ text: someText.parse(r), reply: null }))];
  return step(
    product, order, "customer", "changed", "",
    { status: "waiting_master", proposal: null, requests, catalogVersion: product.catalogVersion }, build,
  );
}

export function addNote(product: Product, order: Order, partId: string, note: string, at: [number, number, number] | null): Order {
  must(!closed(order), "This order is closed");
  const part = product.parts.find((p) => p.id === partId);
  must(part !== undefined, "This part is not in the catalogue");
  const clean = someText.parse(note);
  const n = latest(order).n + 1;
  return step(product, order, "master", "note", `${part!.label}. ${clean}`, {
    notes: [...order.notes, { partId, text: clean, at, version: n }],
  });
}

export function propose(product: Product, order: Order, partId: string, optionId: string, comment: string): Order {
  must(!closed(order) && order.status !== "waiting_customer", "The customer has to answer first");
  const name = label(product, partId, optionId);
  const build = latest(order).build;
  must(build[partId] !== optionId, "The watch already has this part");
  must(checkBuild(product, { ...build, [partId]: optionId }).result !== "impossible", "This replacement does not fit");
  return step(product, order, "master", "proposed", name, {
    status: "waiting_customer",
    proposal: { partId, optionId, text: text.parse(comment) },
  });
}

export function answerProposal(product: Product, order: Order, accept: boolean): Order {
  const proposal = order.proposal;
  must(proposal !== null && order.status === "waiting_customer", "There is no offer to answer");
  const { partId, optionId } = proposal!;
  const name = label(product, partId, optionId);
  const change = { status: "waiting_master" as const, proposal: null };
  if (!accept) return step(product, order, "customer", "declined", name, change);
  const build = { ...latest(order).build, [partId]: optionId };
  must(checkBuild(product, build).result !== "impossible", "This replacement does not fit");
  return step(product, order, "customer", "accepted", name, change, build);
}

export function replyToRequest(product: Product, order: Order, index: number, yes: boolean, reply: string): Order {
  must(!closed(order), "This order is closed");
  const request = order.requests[index];
  must(request !== undefined && request.reply === null, "This request already has an answer");
  const requests = order.requests.map((r, i) => (i === index ? { ...r, reply: { yes, text: text.parse(reply) } } : r));
  return step(product, order, "master", "answered", request!.text, { requests });
}

export function returnToCustomer(product: Product, order: Order, comment: string): Order {
  must(!closed(order) && order.status !== "waiting_customer", "The customer has to answer first");
  return step(product, order, "master", "returned", someText.parse(comment), { status: "waiting_customer" });
}

export function approve(product: Product, order: Order): Order {
  must(!closed(order) && order.status !== "waiting_customer", "The customer has to answer first");
  must(openRequests(order) === 0, "Answer every request first");
  must(checkBuild(product, latest(order).build).result !== "impossible", "This watch cannot be made");
  return step(product, order, "master", "approved", "", { status: "approved", approvedVersion: latest(order).n + 1 });
}

export function reject(product: Product, order: Order, comment: string): Order {
  must(!closed(order), "This order is closed");
  return step(product, order, "master", "rejected", someText.parse(comment), { status: "rejected", proposal: null });
}
