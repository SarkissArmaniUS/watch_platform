import { expect, it } from "vitest";
import { findProduct } from "@/brands";
import { defaultBuild } from "@/lib/build";
import { answerRequest } from "@/lib/requests";

const product = findProduct("chronograph")!;
const base = defaultBuild(product);
const ask = (text: string) => answerRequest(product, base, text).map((a) => [a.text, a.answer, a.changes]);

it.each([
  ["Navy strap", { "strap-color": "navy" }],
  ["I would like a dark blue strap please", { "strap-color": "navy" }],
  ["rose gold bezel", { bezel: "rose" }],
  ["navy leather strap", { "strap-color": "navy", strap: "leather" }],
  ["green strap lining", { lining: "green" }],
])("knows “%s”", (text, changes) => expect(ask(text)).toEqual([[text, "possible", changes]]));

it("says no when the catalogue part does not fit, with the rule", () => {
  const [answer] = answerRequest(product, base, "slim movement");
  expect(answer).toMatchObject({ answer: "impossible", changes: { movement: "slim" } });
  expect(answer!.check!.findings[0]!.rule).toBe("dateWindow");
});

it("answers each item on its own", () => {
  expect(ask("Green dial and an engraving on the case back, gold hands")).toEqual([
    ["Green dial", "needs_master", {}],
    ["an engraving on the case back", "needs_master", {}],
    ["gold hands", "possible", { "hand-color": "gold" }],
  ]);
});

it.each([
  "not a navy strap",
  "navy strap with red stitching",
  "gold bezel with black strap",
  "black steel bezel",
  "gold",
  "strap",
  "make it look like my car",
  "ich möchte ein blaues Armband",
  "<img src=x onerror=alert(1)>",
])("leaves “%s” to the watchmaker", (text) => {
  for (const [, answer, changes] of ask(text)) expect([answer, changes]).toEqual(["needs_master", {}]);
});

it("ignores empty text and cuts very long text", () => {
  expect(ask("  ,, . ")).toEqual([]);
  expect(answerRequest(product, base, "x".repeat(5000))[0]!.text).toHaveLength(300);
});

it("does not colour a steel bracelet", () => {
  const classic = findProduct("classic")!;
  const [answer] = answerRequest(classic, { ...defaultBuild(classic), strap: "bracelet" }, "navy strap");
  expect(answer).toMatchObject({ answer: "needs_master", changes: {} });
});
