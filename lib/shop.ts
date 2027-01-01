import { z } from "zod";
import { brand, findProduct } from "@/brands";
import file from "@/brands/shop.json";

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/);

export const shopItemSchema = z.object({
  id,
  brand: z.string().min(1),
  model: z.string().min(1),
  /** Made up for the demo, in Swiss francs. */
  price: z.number().int().positive(),
  line: z.string().min(1),
  specs: z.array(z.tuple([z.string().min(1), z.string().min(1)])).min(1),
  /** Our own watch from the catalogue: it is the main example and can be turned and changed in 3D. */
  product: z.string().optional(),
  /** More pictures of the same watch, next to `photo`. */
  gallery: z.array(z.object({ src: z.string().startsWith("/images/shop/"), label: z.string().min(1) })).default([]),
  /** Only pictures with a free licence. The author is named next to the picture. */
  photo: z.object({
    /** A drawing shown until the photo itself is added. Remove this line once the file from `src` is in place. */
    placeholder: z.string().startsWith("/images/shop/").optional(),
    src: z.string().startsWith("/images/shop/"),
    author: z.string().min(1),
    license: z.string().min(1),
    licenseUrl: z.url().nullable(),
    source: z.url(),
  }),
});
export type ShopItem = z.infer<typeof shopItemSchema>;

const all = z
  .array(shopItemSchema)
  .refine((list) => new Set(list.map((i) => i.id)).size === list.length, "Duplicate watch in the shop")
  .parse(file);

/** Our own watch is left out when NEXT_PUBLIC_PRODUCTS hides it. */
const items = all
  .filter((item) => !item.product || findProduct(item.product))
  .map((item) => (item.product ? { ...item, brand: brand.name } : item));

/** NEXT_PUBLIC_SHOP=off hides the shop, for example before a presentation to a watch company. */
export const shop: ShopItem[] = process.env.NEXT_PUBLIC_SHOP === "off" ? [] : items;
export const findItem = (itemId: string) => shop.find((item) => item.id === itemId);
export const pictureOf = ({ photo }: ShopItem) => photo.placeholder ?? photo.src;
export const mainExample = shop.find((item) => item.product);
export const examples = shop.filter((item) => item !== mainExample);
export const shopBrands = [...new Set(examples.map((item) => item.brand))].sort();

export const money = (francs: number) => `CHF ${String(francs).replace(/\B(?=(\d{3})+$)/g, "’")}`;
