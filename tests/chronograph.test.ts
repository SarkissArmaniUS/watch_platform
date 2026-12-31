import { readFileSync } from "node:fs";
import { Box3, BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3, type Object3D } from "three";
import { beforeAll, expect, it } from "vitest";
import { findProduct } from "@/brands";
import { defaultBuild, type Build } from "@/lib/build";
import { APART, Chronograph } from "@/lib/chronograph";

const product = findProduct("chronograph")!;
const base = defaultBuild(product);
const glb = readFileSync("public/models/watch.glb");
const file = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString("utf8"));
type Node = { name?: string; mesh?: number; children?: number[] };
const nodes: Node[] = file.nodes;
const drawnInCode = ["Movement", "StrapWhole"];

beforeAll(() => {
  const context = new Proxy({}, { get: () => () => {}, set: () => true });
  Object.assign(globalThis, { document: { createElement: () => ({ getContext: () => context }) } });
});

/** The parts and materials of the file, with a box in place of each shape. */
function scene(): Group {
  const root = new Group();
  for (const i of file.scenes[0].nodes) {
    const part = new Group();
    part.name = nodes[i]!.name!;
    for (const child of nodes[i]!.children ?? [])
      for (const p of file.meshes[nodes[child]!.mesh!].primitives) {
        const material = new MeshStandardMaterial();
        material.name = file.materials[p.material].name;
        part.add(new Mesh(new BoxGeometry(), material));
      }
    root.add(part);
  }
  return root;
}
const make = (changes: Build = {}) => {
  const watch = new Chronograph(scene(), product);
  watch.apply({ ...base, ...changes }, "NAME");
  return watch;
};
const part = (watch: Chronograph, name: string) => watch.root.getObjectByName(name)!;
const visible = (o: Object3D) => { let n = 0; o.traverseVisible((x) => { if (x instanceof Mesh) n++; }); return n; };

it("has a node in the model for every part that is not drawn in code", () => {
  const inFile = file.scenes[0].nodes.map((i: number) => nodes[i]!.name);
  expect([...inFile, ...drawnInCode].sort()).toEqual(Object.keys(APART).sort());
});

it("moves every part away and puts it back exactly", () => {
  const watch = make();
  watch.takeApart(1);
  for (const [name, at] of Object.entries(APART)) expect(part(watch, name).position.toArray()).toEqual([...at]);
  watch.takeApart(0);
  for (const name of Object.keys(APART)) expect(part(watch, name).position.length()).toBe(0);
});

it("swaps the strap and leaves only one on the watch", () => {
  const watch = make();
  const straps = () => [visible(part(watch, "StrapUpper")) > 0, visible(part(watch, "Buckle")) > 0, visible(part(watch, "StrapWhole")) > 0];
  expect(straps()).toEqual([true, true, false]);
  for (const strap of ["leather", "bracelet"]) {
    watch.apply({ ...base, strap }, "NAME");
    expect(straps()).toEqual([false, false, true]);
  }
  watch.apply(base, "NAME");
  expect(straps()).toEqual([true, true, false]);
});

it("swaps the hands and shortens them", () => {
  const watch = make({ "hand-shape": "dauphine", "hand-length": "short" });
  expect(visible(part(watch, "HandMinutes"))).toBe(1);
  expect(part(watch, "HandMinutes").scale.x).toBeCloseTo(12.5 / 14);
  watch.apply(base, "NAME");
  expect(visible(part(watch, "HandMinutes"))).toBe(3);
});

it("makes the 38 mm watch smaller", () => {
  expect(make({ case: "c38" }).root.scale.x).toBeCloseTo(38 / 40);
});

it("draws every option without broken numbers and with a known part on it", () => {
  const ids = new Set(product.parts.map((p) => p.id));
  for (const p of product.parts)
    for (const option of p.options) {
      const watch = make({ [p.id]: option.id });
      watch.root.traverse((node) => {
        if (node instanceof Mesh && node.userData.partId) expect(ids).toContain(node.userData.partId);
      });
      for (const name of ["Movement", "StrapWhole", "Dial"]) {
        const size = new Box3().setFromObject(part(watch, name)).getSize(new Vector3());
        if (part(watch, name).children.length) expect(size.toArray().every(Number.isFinite), `${p.id} ${option.id} ${name}`).toBe(true);
      }
      watch.dispose();
    }
}, 30_000); // Builds every option once, which takes a while on a busy computer.
