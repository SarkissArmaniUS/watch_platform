import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { examples, mainExample, money, shop } from "@/lib/shop";
import { answerOffer, confirmOrder, createShopOrder, declineOrder, offerChange, readShopOrders, total, type ShopWish } from "@/lib/shop-orders";

const item = shop[0]!;
const ada = { name: " Ada ", email: "ada@example.com" };
const buy: ShopWish = { kind: "order", owned: false, ideas: [], text: "" };
const change: ShopWish = { kind: "custom", owned: false, ideas: ["strap"], text: "Brown leather" };

it("shows our own watch from every side", () => {
  expect(mainExample).toMatchObject({ product: "chronograph", brand: "NAME" });
  expect(mainExample!.gallery.length).toBeGreaterThan(3);
  expect(examples.every((item) => !item.product)).toBe(true);
  for (const { src } of mainExample!.gallery) expect(existsSync(`public${src}`), src).toBe(true);
});

it("has a picture with a free licence for every watch", () => {
  for (const { id, photo } of shop) {
    expect(existsSync(`public${photo.placeholder ?? photo.src}`), id).toBe(true);
    expect(photo.license, id).toMatch(/^(CC0|CC BY(-SA)? \d\.\d|Public domain)$/);
    expect(photo.licenseUrl !== null || photo.license === "Public domain", id).toBe(true);
  }
});

it("writes prices the Swiss way", () => {
  expect([money(25), money(9000), money(1234567)]).toEqual(["CHF 25", "CHF 9’000", "CHF 1’234’567"]);
});

it("takes an order and lets the watchmaker confirm it once", () => {
  const first = createShopOrder([], item, ada, { ...buy, ideas: ["dial"], owned: true });
  expect(first).toMatchObject({ id: "SH-0001", status: "new", ideas: [], owned: false, customer: { name: "Ada" } });
  expect(createShopOrder([first], item, ada, buy).id).toBe("SH-0002");
  const done = confirmOrder(first);
  expect(done.status).toBe("confirmed");
  expect(() => confirmOrder(done)).toThrow();
  expect(() => offerChange(first, "New strap", 100)).toThrow();
});

it("asks, offers and agrees on a change", () => {
  const asked = createShopOrder([], item, ada, change);
  expect(() => confirmOrder(asked)).toThrow();
  expect(() => answerOffer(asked, true)).toThrow();
  expect(() => offerChange(asked, " ", 100)).toThrow();
  for (const wrong of [-1, 1.5, NaN]) expect(() => offerChange(asked, "New strap", wrong)).toThrow();
  const offered = offerChange(asked, "New strap", 180);
  expect(total(offered)).toBe(item.price + 180);
  expect(answerOffer(offered, true).status).toBe("accepted");
  expect(answerOffer(offered, false).status).toBe("declined");
  expect(declineOrder(asked, "Not possible")).toMatchObject({ status: "declined", reply: { price: null } });
});

it("charges only the work on a watch the customer has", () => {
  expect(total(offerChange(createShopOrder([], item, ada, { ...change, owned: true }), "New strap", 180))).toBe(180);
});

it("needs an idea or a description, and a real email", () => {
  expect(() => createShopOrder([], item, ada, { ...change, ideas: [], text: "  " })).toThrow("idea");
  expect(createShopOrder([], item, ada, { ...change, ideas: [], text: "Initials" }).text).toBe("Initials");
  expect(() => createShopOrder([], item, { name: "Ada", email: "no" }, buy)).toThrow();
});

it("skips damaged saved orders", () => {
  const good = createShopOrder([], item, ada, buy);
  expect(readShopOrders(JSON.stringify([good, { ...good, status: "x" }, null]))).toEqual([good]);
  expect(readShopOrders("{bad")).toEqual([]);
});
