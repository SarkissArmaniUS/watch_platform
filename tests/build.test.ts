import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { brandFiles } from "@/brands";
import { brandSchema, productSchema } from "@/lib/brand";
import { baseMaterialName, buildQuery, defaultBuild, parseBuild } from "@/lib/build";

const products = Object.values(brandFiles).flatMap((file) => brandSchema.parse(file).products);

describe.each(products)("$name", (product) => {
  it.skipIf(product.model.kind !== "glb")("names only materials that exist in the 3D model", () => {
    if (product.model.kind !== "glb") return;
    const glb = readFileSync(`public${product.model.url}`);
    const gltf = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8"));
    const names = new Set(gltf.materials.map((m: { name: string }) => baseMaterialName(m.name)));
    for (const part of product.parts) for (const name of part.materials) expect(names).toContain(name);
  });

  it("keeps every option through a shared link", () => {
    for (const part of product.parts)
      for (const option of part.options) {
        const build = { ...defaultBuild(product), [part.id]: option.id };
        expect(parseBuild(product, `?${buildQuery(product, build)}`)).toEqual(build);
      }
  });

  it("ignores unknown values in a link", () => {
    const part = product.parts[0]!;
    expect(parseBuild(product, `?${part.id}=<script>&other=1&__proto__=x`)).toEqual(defaultBuild(product));
  });

  it("rejects a catalogue with a wrong default or a repeated article", () => {
    const wrongDefault = structuredClone(product);
    wrongDefault.parts[0]!.default = "missing";
    expect(productSchema.safeParse(wrongDefault).success).toBe(false);
    const repeated = structuredClone(product);
    repeated.parts[0]!.options[1]!.article = repeated.parts[0]!.options[0]!.article;
    expect(productSchema.safeParse(repeated).success).toBe(false);
  });
});
