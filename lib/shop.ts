import { z } from "zod";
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

const items = z
  .array(shopItemSchema)
  .refine((list) => new Set(list.map((i) => i.id)).size === list.length, "Duplicate watch in the shop")
  .parse(file);

/** NEXT_PUBLIC_SHOP=off hides the shop, for example before a presentation to a watch company. */
export const shop: ShopItem[] = process.env.NEXT_PUBLIC_SHOP === "off" ? [] : items;
export const findItem = (itemId: string) => shop.find((item) => item.id === itemId);
export const pictureOf = ({ photo }: ShopItem) => photo.placeholder ?? photo.src;
export const shopBrands = [...new Set(shop.map((item) => item.brand))].sort();

export const money = (francs: number) => `CHF ${String(francs).replace(/\B(?=(\d{3})+$)/g, "’")}`;
