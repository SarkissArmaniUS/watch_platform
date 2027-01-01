import type { Metadata } from "next";
import { brand, texts } from "@/brands";
import { Configurator } from "@/components/Configurator";

export const metadata: Metadata = { title: `${texts.myDesign}: ${brand.name}` };

export default function Page() {
  return <Configurator />;
}
