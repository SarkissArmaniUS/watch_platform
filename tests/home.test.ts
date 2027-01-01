import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { brand } from "@/brands";
import { defaultBuild } from "@/lib/build";
import { checkBuild } from "@/lib/rules";

it("has every picture of the home page", () => {
  const pictures = [...brand.products.map((p) => p.card.image), ...brand.styles.map((s) => s.image), "/images/hero.webp", "/images/atelier.webp"];
  for (const picture of pictures) expect(existsSync(`public${picture}`), picture).toBe(true);
});

it.each(brand.products)("$name opens from the home page as a watch that can be made", (product) => {
  expect(checkBuild(product, { ...defaultBuild(product), ...product.card.start }).result).toBe("possible");
});
