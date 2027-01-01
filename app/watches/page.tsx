import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brand, texts } from "@/brands";
import { ShopPage } from "@/components/ShopPage";
import { shop } from "@/lib/shop";

// A demo with other companies' names should not show up in a search for them.
export const metadata: Metadata = { title: `${texts.shop.menu}: ${brand.name}`, description: texts.shop.line, robots: { index: false } };

export default function Page() {
  if (!shop.length) notFound();
  return <ShopPage />;
}
