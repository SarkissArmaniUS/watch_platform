import type { Product, Option, Part } from "./brand";

/** Chosen option id for every part id. */
export type Build = Record<string, string>;

export const defaultBuild = (product: Product): Build =>
  Object.fromEntries(product.parts.map((part) => [part.id, part.default]));

export function selectedOption(part: Part, build: Build): Option {
  return (
    part.options.find((o) => o.id === build[part.id]) ??
    part.options.find((o) => o.id === part.default)!
  );
}

/** Reads a build from a link. Anything that is not in the catalogue becomes the default. */
export function parseBuild(product: Product, query: string): Build {
  const params = new URLSearchParams(query);
  const asked = Object.fromEntries(product.parts.map((p) => [p.id, params.get(p.id) ?? p.default]));
  return Object.fromEntries(product.parts.map((p) => [p.id, selectedOption(p, asked).id]));
}

export const buildQuery = (product: Product, build: Build): string =>
  new URLSearchParams(product.parts.map((p) => [p.id, selectedOption(p, build).id])).toString();

/** Parts that have a meaning for this watch. */
export const activeParts = (product: Product, build: Build): Part[] =>
  product.parts.filter((part) => {
    const skip = part.skipWhen;
    const other = skip && product.parts.find((p) => p.id === skip.partId);
    return !other || selectedOption(other, build).id !== skip.optionId;
  });

/** "Bezel Frame Gold" -> "Bezel Frame": the GLB names colour variants with a suffix. */
export const baseMaterialName = (name: string): string => name.replace(/ (Gold|Green|Red)$/, "");
