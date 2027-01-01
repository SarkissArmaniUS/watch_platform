import { z } from "zod";

const hex = z.string().regex(/^#[0-9a-f]{6}$/i);
const id = z.string().regex(/^[a-z][a-z0-9-]*$/);
const image = z.string().startsWith("/images/");
const mm = z.number().positive().max(100);

/** What the option looks like on the 3D model. */
const lookSchema = z.object({
  color: hex,
  metalness: z.number().min(0).max(1),
  roughness: z.number().min(0).max(1),
});

/** Sizes the rules use. A size a rule needs but does not find sends the watch to the watchmaker. */
const specSchema = z
  .object({
    outerMm: mm,
    movementSeatMm: mm,
    dialSeatMm: mm,
    innerHeightMm: mm,
    lugWidthMm: mm,
    waterResistanceM: z.number().min(0),
    diameterMm: mm,
    heightMm: mm,
    hasDate: z.boolean(),
    /** Every size this dial is made in. */
    diametersMm: z.array(mm).min(1),
    thicknessMm: mm,
    minuteHandMm: mm,
    /** Every width this strap is made in. */
    widthsMm: z.array(mm).min(1),
    avoidWater: z.boolean(),
  })
  .partial()
  .strict();

const optionSchema = z.object({
  id,
  article: z.string().min(1),
  label: z.string().min(1),
  /** Words a customer may use for this option. */
  keywords: z.array(z.string().min(1)).default([]),
  look: lookSchema.optional(),
  spec: specSchema.default({}),
});

export const roles = ["case", "movement", "dial", "hands", "strap"] as const;
export type Role = (typeof roles)[number];

/** The tabs of the design studio. A part is listed under one of them. */
export const groups = ["case", "dial", "markers", "hands", "strap", "movement"] as const;
export type Group = (typeof groups)[number];

const partSchema = z.object({
  id,
  label: z.string().min(1),
  group: z.enum(groups),
  /** The part the compatibility rules read for this role. */
  role: z.enum(roles).optional(),
  /** Words a customer may use for this part. */
  keywords: z.array(z.string().min(1)).default([]),
  /** Material names in the GLB that take the colour of this part. Only for a product with a GLB. */
  materials: z.array(z.string().min(1)).default([]),
  /** The part has no meaning while another part has this option, like the colour of a strap on a steel bracelet. */
  skipWhen: z.object({ partId: id, optionIds: z.array(id).min(1) }).optional(),
  options: z.array(optionSchema).min(2),
  default: id,
});

const modelSchema = z.discriminatedUnion("kind", [
  /** Parts of a GLB, put together by lib/chronograph.ts. `dialName` is printed on the dial. */
  z.object({
    kind: z.literal("glb"),
    url: z.string().startsWith("/models/"),
    dialName: z.string().max(12),
    credit: z.string(),
    creditUrl: z.url(),
  }),
  /** Drawn by lib/classic-watch.ts from the sizes in the catalogue. */
  z.object({ kind: z.literal("classic") }),
]);

export const productSchema = z
  .object({
    id,
    name: z.string().min(1),
    /** The card on the home page, and the parts it opens with when they are not the usual ones. */
    card: z.object({ image, line: z.string(), start: z.record(id, id).default({}) }),
    catalogVersion: z.string().min(1),
    orderPrefix: z.string().regex(/^[A-Z]{2,4}$/),
    model: modelSchema,
    /** Which parts take their colour from a photo or a style. Without it the watch is not offered there. */
    styleParts: z.object({ dial: id, strap: id, metals: z.array(id).min(1) }).optional(),
    parts: z.array(partSchema).min(1),
  })
  .superRefine((product, ctx) => {
    const fail = (message: string) => ctx.addIssue({ code: "custom", message: `${product.id}: ${message}` });
    const unique = (values: string[], what: string) => {
      if (new Set(values).size !== values.length) fail(`Duplicate ${what}`);
    };
    unique(product.parts.map((p) => p.id), "part id");
    unique(product.parts.flatMap((p) => p.materials), "material");
    unique(product.parts.flatMap((p) => p.options.map((o) => o.article)), "article");
    const ids = product.styleParts ? [product.styleParts.dial, product.styleParts.strap, ...product.styleParts.metals] : [];
    for (const partId of ids)
      if (!product.parts.find((p) => p.id === partId)?.options.every((o) => o.look)) fail(`styleParts needs colours in ${partId}`);
    for (const role of roles)
      if (product.parts.filter((p) => p.role === role).length !== 1) fail(`Exactly one part needs the role ${role}`);
    for (const [partId, optionId] of Object.entries(product.card.start))
      if (!product.parts.find((p) => p.id === partId)?.options.some((o) => o.id === optionId)) fail(`Unknown card start ${partId}`);
    for (const part of product.parts) {
      unique(part.options.map((o) => o.id), `option id in ${part.id}`);
      if (!part.options.some((o) => o.id === part.default)) fail(`Unknown default in ${part.id}`);
      const skip = part.skipWhen;
      const others = skip && product.parts.find((p) => p.id === skip.partId)?.options.map((o) => o.id);
      if (skip && !skip.optionIds.every((optionId) => others?.includes(optionId)))
        fail(`Unknown skipWhen in ${part.id}`);
    }
  });

export const brandSchema = z.object({
  name: z.string().min(1),
  title: z.string().min(1),
  language: z.enum(["en"]),
  colors: z.object({ page: hex, panel: hex, ink: hex, muted: hex, accent: hex }),
  intro: z.string(),
  /** Ready-made palettes, main colour first. `start` is the one the home page opens. */
  styles: z.array(
    z
      .object({
        id,
        label: z.string(),
        image,
        start: id,
        items: z.array(z.object({ id, label: z.string(), palette: z.array(hex).min(2).max(5) })).min(1),
      })
      .refine((style) => style.items.some((item) => item.id === style.start), "Unknown start in a style"),
  ),
  /** The first one opens by default. */
  products: z
    .array(productSchema)
    .min(1)
    .refine((list) => new Set(list.map((p) => p.id)).size === list.length, "Duplicate product id"),
});

export type Brand = z.infer<typeof brandSchema>;
export type Product = z.infer<typeof productSchema>;
export type Part = Product["parts"][number];
export type Option = Part["options"][number];
