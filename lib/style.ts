import type { Option, Product } from "./brand";
import { defaultBuild, selectedOption, type Build } from "./build";
import { checkBuild } from "./rules";

type Lab = [number, number, number];
export type Color = { hex: string; share: number };

const linear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** CIE Lab, where equal distances look about equally different to the eye. */
export function toLab(r: number, g: number, b: number): Lab {
  const [R, G, B] = [linear(r / 255), linear(g / 255), linear(b / 255)];
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047);
  const y = f(0.2126 * R + 0.7152 * G + 0.0722 * B);
  const z = f((0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
const hexLab = (hex: string): Lab => {
  const n = parseInt(hex.slice(1), 16);
  return toLab(n >> 16, (n >> 8) & 255, n & 255);
};
const distance = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Hue counts more than lightness: a dark green photo should find the green dial, not the black one. */
const mismatch = (a: Lab, b: Lab) => Math.hypot((a[0] - b[0]) * 0.55, a[1] - b[1], a[2] - b[2]);
const chroma = (lab: Lab) => Math.hypot(lab[1], lab[2]);

/** Main colours of a picture, largest first. The same picture always gives the same answer. */
export function paletteOf(pixels: Uint8ClampedArray, size = 5): Color[] {
  type Cell = { rgb: [number, number, number]; n: number };
  const cells = new Map<number, Cell>();
  let total = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    if (pixels[i + 3]! < 128) continue;
    const [r, g, b] = [pixels[i]!, pixels[i + 1]!, pixels[i + 2]!];
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const cell = cells.get(key) ?? { rgb: [0, 0, 0], n: 0 };
    cell.rgb[0] += r; cell.rgb[1] += g; cell.rgb[2] += b; cell.n++; total++;
    cells.set(key, cell);
  }
  if (!total) return [];
  const points = [...cells.values()]
    .map((c) => ({ rgb: c.rgb.map((v) => v / c.n) as Cell["rgb"], n: c.n }))
    .map((c) => ({ ...c, lab: toLab(...c.rgb) }));
  // Start from the largest group, then from what is far from every start and still common.
  points.sort((a, b) => b.n - a.n);
  const centres: Lab[] = [points[0]!.lab];
  while (centres.length < Math.min(size, points.length)) {
    let best = points[0]!, score = -1;
    for (const p of points) {
      const s = Math.min(...centres.map((c) => distance(c, p.lab))) ** 2 * Math.sqrt(p.n);
      if (s > score) [best, score] = [p, s];
    }
    if (score <= 0) break;
    centres.push(best.lab);
  }
  let groups: (typeof points)[] = [];
  for (let round = 0; round < 12; round++) {
    groups = centres.map(() => []);
    for (const p of points) {
      let nearest = 0;
      centres.forEach((c, i) => { if (distance(c, p.lab) < distance(centres[nearest]!, p.lab)) nearest = i; });
      groups[nearest]!.push(p);
    }
    groups.forEach((group, i) => {
      const n = group.reduce((sum, p) => sum + p.n, 0);
      if (n) centres[i] = [0, 1, 2].map((k) => group.reduce((sum, p) => sum + p.lab[k]! * p.n, 0) / n) as Lab;
    });
  }
  return groups
    .filter((g) => g.length)
    .map((group) => {
      const n = group.reduce((sum, p) => sum + p.n, 0);
      const hex = [0, 1, 2].map((k) => Math.round(group.reduce((sum, p) => sum + p.rgb[k]! * p.n, 0) / n).toString(16).padStart(2, "0"));
      return { hex: `#${hex.join("")}`, share: n / total };
    })
    .filter((c) => c.share >= 0.02)
    .sort((a, b) => b.share - a.share);
}

export type SuggestionId = "match" | "accent" | "quiet";
export type Suggestion = { id: SuggestionId; build: Build };

const ranked = (options: Option[], target: Lab): Option[] =>
  [...options].sort((a, b) => mismatch(hexLab(a.look!.color), target) - mismatch(hexLab(b.look!.color), target));

/**
 * Three watches for a palette, made only of catalogue parts that fit together.
 * Colours change, the mechanics the customer chose stay when they can.
 */
export function suggest(product: Product, build: Build, palette: string[]): Suggestion[] {
  const slots = product.styleParts;
  if (!slots || !palette.length) return [];
  const labs = palette.map(hexLab);
  const main = labs[0]!;
  const second = labs.slice(1).find((c) => distance(c, main) > 18) ?? labs[1] ?? main;
  const accent = [...labs].sort((a, b) => chroma(b) - chroma(a))[0]!;
  const part = (id: string) => product.parts.find((p) => p.id === id)!;
  const dials = part(slots.dial).options, straps = part(slots.strap).options;

  const warmth = labs.reduce((sum, c) => sum + (chroma(c) > 12 ? c[2] : 0), 0) / labs.length;
  const dark = labs.reduce((sum, c) => sum + c[0], 0) / labs.length < 32;
  const metal = (wanted: string): Build =>
    Object.fromEntries(slots.metals.map((id) => [id, part(id).options.find((o) => o.id === wanted)?.id ?? part(id).default]));
  const tone = metal(warmth > 14 ? "gold" : warmth > 9 ? "rose" : "steel");

  // A coloured strap needs a strap that takes colour, and the whole has to pass the rules.
  const skip = part(slots.strap).skipWhen;
  const base = { ...build };
  if (skip && skip.optionIds.includes(selectedOption(part(skip.partId), build).id)) base[skip.partId] = part(skip.partId).default;
  const start = checkBuild(product, base).result === "possible" ? base : { ...defaultBuild(product) };

  const neutral = [...dials].sort((a, b) => {
    const score = (o: Option) => { const c = hexLab(o.look!.color); return chroma(c) + Math.abs(c[0] - (dark ? 5 : 95)) * 0.6; };
    return score(a) - score(b);
  })[0]!;
  const recipes: [SuggestionId, Option[], Option[], Build][] = [
    ["match", ranked(dials, main), ranked(straps, second), tone],
    ["accent", ranked(dials, accent), ranked(straps, main), metal(dark ? "black" : "steel")],
    ["quiet", [neutral, ...ranked(dials, second)], ranked(straps, accent), tone],
  ];
  const seen = new Set<string>();
  return recipes.map(([id, dialList, strapList, metals]) => {
    // Never the same pair twice: take the next best strap instead.
    const dial = dialList[0]!;
    const strap = strapList.find((s) => !seen.has(`${dial.id}/${s.id}`)) ?? strapList[0]!;
    seen.add(`${dial.id}/${strap.id}`);
    return { id, build: { ...start, ...metals, [slots.dial]: dial.id, [slots.strap]: strap.id } };
  });
}
