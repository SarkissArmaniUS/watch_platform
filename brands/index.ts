import { brandSchema } from "@/lib/brand";
import { textsFor } from "@/lib/texts";
import demoAtelier from "./demo-atelier.json";

// To add a company: put its JSON file here, add a line, set NEXT_PUBLIC_BRAND.
export const brandFiles: Record<string, unknown> = {
  "demo-atelier": demoAtelier,
};

export const brandKey = process.env.NEXT_PUBLIC_BRAND ?? "demo-atelier";
if (!(brandKey in brandFiles)) throw new Error(`Unknown NEXT_PUBLIC_BRAND: ${brandKey}`);

const file = brandSchema.parse(brandFiles[brandKey]);

// NEXT_PUBLIC_PRODUCTS=classic shows only the listed watches, without editing the catalogue.
const only = process.env.NEXT_PUBLIC_PRODUCTS?.split(",").map((id) => id.trim()).filter(Boolean);
const products = only ? file.products.filter((p) => only.includes(p.id)) : file.products;
if (!products.length) throw new Error(`NEXT_PUBLIC_PRODUCTS matches no watch: ${only?.join(", ")}`);

export const brand = { ...file, products };
export const texts = textsFor[brand.language];

export const findProduct = (id: string | null) => brand.products.find((p) => p.id === id);
export const defaultProduct = brand.products[0]!;
