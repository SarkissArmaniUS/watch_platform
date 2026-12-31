import { expect, it } from "vitest";
import { findProduct } from "@/brands";
import { defaultBuild } from "@/lib/build";
import { readOrders } from "@/lib/order-store";
import {
  addNote, answerProposal, approve, changeWatch, createOrder, latest, propose, reject, replyToRequest, returnToCustomer,
} from "@/lib/orders";

const product = findProduct("chronograph")!;
const base = defaultBuild(product);
const customer = { name: "Ada", email: "ada@example.com" };
const fresh = (requests: string[] = []) => createOrder(product, [], base, customer, requests);

it("goes the full circle and keeps every version", () => {
  let order = fresh(["engraving"]);
  expect(order.id).toBe("DA-0001");
  order = addNote(product, order, "bezel", "Scratches easily", [1, 2, 3]);
  expect(() => approve(product, order)).toThrow("Answer every request");
  order = replyToRequest(product, order, 0, true, "Up to 20 letters");
  order = propose(product, order, "bezel", "black", "Harder coating");
  expect(order.status).toBe("waiting_customer");
  expect(() => approve(product, order)).toThrow();
  order = answerProposal(product, order, true);
  expect(latest(order).build.bezel).toBe("black");
  order = approve(product, order);
  expect(order).toMatchObject({ status: "approved", approvedVersion: 6 });
  expect(order.versions.map((v) => v.event)).toEqual(["created", "note", "answered", "proposed", "accepted", "approved"]);
  expect(order.versions[0]!.build.bezel).toBe("steel");
  expect(readOrders(JSON.stringify([order]))).toEqual([order]);
});

it("needs a new approval after a change", () => {
  const changed = changeWatch(product, approve(product, fresh()), { ...base, bezel: "gold" }, []);
  expect(changed).toMatchObject({ status: "waiting_master", approvedVersion: null });
});

it("refuses impossible watches at every door", () => {
  const impossible = { ...base, movement: "slim" };
  expect(() => createOrder(product, [], impossible, customer, [])).toThrow("cannot be made");
  expect(() => changeWatch(product, fresh(), impossible, [])).toThrow("cannot be made");
  expect(() => propose(product, fresh(), "movement", "slim", "")).toThrow("does not fit");
  const forged = fresh();
  forged.versions[0]!.build = impossible;
  forged.versions[0]!.result = "possible";
  expect(() => approve(product, forged)).toThrow("cannot be made");
});

it("keeps the watch when an offer is declined", () => {
  const order = answerProposal(product, propose(product, fresh(), "clasp", "gold", ""), false);
  expect(order.status).toBe("waiting_master");
  expect(latest(order).build.clasp).toBe("steel");
});

it("needs words to return or reject, and closes a rejected order", () => {
  expect(() => returnToCustomer(product, fresh(), "  ")).toThrow();
  expect(() => reject(product, fresh(), "")).toThrow();
  const closed = reject(product, fresh(), "No parts left");
  expect(() => addNote(product, closed, "bezel", "x", null)).toThrow("closed");
  expect(() => changeWatch(product, closed, base, [])).toThrow("closed");
});

it("rejects bad customer details and unknown parts", () => {
  expect(() => createOrder(product, [], base, { name: "", email: "x" }, [])).toThrow();
  expect(() => propose(product, fresh(), "bezel", "diamond", "")).toThrow("catalogue");
  expect(() => addNote(product, fresh(), "nope", "x", null)).toThrow("catalogue");
});

it("numbers orders after the highest one", () => {
  const second = createOrder(product, [{ ...fresh(), id: "DA-0009" }], base, customer, []);
  expect(second.id).toBe("DA-0010");
});

it("skips damaged saved data and keeps the rest", () => {
  const good = fresh();
  expect(readOrders("{oops")).toEqual([]);
  expect(readOrders('{"a":1}')).toEqual([]);
  expect(readOrders(null)).toEqual([]);
  expect(readOrders(JSON.stringify([good, { ...good, status: "hacked" }, null, { ...good, versions: [] }]))).toEqual([good]);
});

it("reads orders saved before there were two watches", () => {
  const { product: _, ...old } = fresh();
  expect(readOrders(JSON.stringify([old]))).toEqual([fresh()].map((o) => ({ ...o, versions: old.versions })));
  expect(readOrders(JSON.stringify([{ ...old, product: "unknown" }]))).toEqual([]);
});

it("does not list a strap colour for a steel bracelet", () => {
  const classic = findProduct("classic")!;
  const ids = (strap: string) =>
    latest(createOrder(classic, [], { ...defaultBuild(classic), strap }, customer, [])).parts.map((p) => p.id);
  expect(ids("leather")).toContain("strap-color");
  expect(ids("bracelet")).not.toContain("strap-color");
});
