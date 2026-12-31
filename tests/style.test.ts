import { expect, it } from "vitest";
import { brand, findProduct } from "@/brands";
import { defaultBuild } from "@/lib/build";
import { checkBuild } from "@/lib/rules";
import { paletteOf, suggest } from "@/lib/style";

const classic = findProduct("classic")!;
const base = defaultBuild(classic);
const pixels = (...blocks: [number, number, number, number][]) =>
  new Uint8ClampedArray(blocks.flatMap(([r, g, b, n]) => Array.from({ length: n }, () => [r, g, b, 255]).flat()));

it("finds the main colours of a picture, largest first", () => {
  const palette = paletteOf(pixels([30, 70, 50, 600], [160, 100, 60, 300], [230, 225, 210, 100]));
  expect(palette.map((c) => c.hex)).toEqual(["#1e4632", "#a0643c", "#e6e1d2"]);
  expect(palette[0]!.share).toBeCloseTo(0.6);
});

it("copes with empty, transparent and one-colour pictures", () => {
  expect(paletteOf(new Uint8ClampedArray())).toEqual([]);
  expect(paletteOf(new Uint8ClampedArray([1, 2, 3, 0]))).toEqual([]);
  const one = paletteOf(pixels([200, 0, 0, 50]));
  expect(one).toHaveLength(1);
  expect(suggest(classic, base, one.map((c) => c.hex))).toHaveLength(3);
});

it.each(brand.styles.flatMap((s) => s.items))("$label: three different watches that can be made", (item) => {
  const list = suggest(classic, base, item.palette);
  expect(list).toHaveLength(3);
  expect(new Set(list.map((s) => JSON.stringify(s.build))).size).toBe(3);
  for (const { build } of list) expect(checkBuild(classic, build).result).toBe("possible");
});

it("matches the hue", () => {
  const [match] = suggest(classic, base, ["#1e4636", "#a2683a", "#d9cdb4"]);
  expect(match!.build).toMatchObject({ "dial-color": "green", "strap-color": "cognac" });
});

it("keeps mechanics that fit and leaves a bracelet for a strap that takes colour", () => {
  const slim = { ...base, case: "c38", movement: "slim", dial: "plain", "hand-length": "short", strap: "rubber" };
  expect(suggest(classic, slim, ["#223355"])[0]!.build).toMatchObject({ case: "c38", movement: "slim", strap: "rubber" });
  expect(suggest(classic, { ...base, strap: "bracelet" }, ["#223355"])[0]!.build.strap).toBe("leather");
  expect(checkBuild(classic, suggest(classic, { ...base, case: "c38" }, ["#223355"])[0]!.build).result).toBe("possible");
});

it("offers nothing for a watch without colour parts", () => {
  const chronograph = findProduct("chronograph")!;
  expect(suggest(chronograph, defaultBuild(chronograph), ["#223355"])).toEqual([]);
});
