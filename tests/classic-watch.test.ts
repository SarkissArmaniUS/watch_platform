import { Box3, Mesh, Vector3, type Group } from "three";
import { beforeAll, expect, it } from "vitest";
import { findProduct } from "@/brands";
import { defaultBuild, type Build } from "@/lib/build";
import { buildClassicWatch, strapPath } from "@/lib/classic-watch";

const product = findProduct("classic")!;
const base = defaultBuild(product);

beforeAll(() => {
  // The dial is painted on a canvas, which Node does not have. The geometry does not depend on it.
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true });
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => context }) } });
});

const make = (changes: Build = {}) => buildClassicWatch(product, { ...base, ...changes }, "Test");
const size = (root: Group, partId: string) => {
  const box = new Box3();
  root.traverse((n) => { if (n instanceof Mesh && n.userData.partId === partId) box.expandByObject(n); });
  return box.getSize(new Vector3());
};

it("follows the sizes in the catalogue", () => {
  expect(size(make(), "bezel").x).toBeCloseTo(38.2, 1);
  expect(size(make({ case: "c38" }), "bezel").x).toBeCloseTo(36.2, 1);
  expect(size(make(), "dial-color").x).toBeCloseTo(31.5, 1);
});

it("builds every option without broken numbers and with a known part on every solid mesh", () => {
  const ids = new Set(product.parts.map((p) => p.id));
  for (const part of product.parts)
    for (const option of part.options)
      make({ [part.id]: option.id }).traverse((node) => {
        if (!(node instanceof Mesh)) return;
        if (node.userData.partId) expect(ids).toContain(node.userData.partId);
        for (const name of ["position", "normal"])
          expect((node.geometry.attributes[name].array as Float32Array).every(Number.isFinite), `${part.id} ${option.id}`).toBe(true);
      });
}, 30_000); // Builds about 40 watches, which takes a while on a busy computer.

it("leads the strap round the wrist without a jump, facing outwards", () => {
  const points = strapPath(20, 100);
  const steps = points.slice(1).map((p, i) => p.at.distanceTo(points[i]!.at));
  expect(Math.max(...steps) / Math.min(...steps)).toBeLessThan(1.25);
  expect(points[50]!.out.z).toBeLessThan(-0.9);
});
