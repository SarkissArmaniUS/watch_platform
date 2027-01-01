import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brand } from "@/brands";
import { ShopItemPage } from "@/components/ShopItemPage";
import { findItem, shop } from "@/lib/shop";

type Props = { params: Promise<{ id: string }> };

export const generateStaticParams = () => shop.map(({ id }) => ({ id }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = findItem((await params).id);
  return { title: item && `${item.brand} ${item.model}: ${brand.name}`, robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const item = findItem((await params).id);
  if (!item) notFound();
  return <ShopItemPage item={item} />;
}
