import type { Metadata } from "next";
import { brand, texts } from "@/brands";
import { PhotoStudio } from "@/components/PhotoStudio";
import { hasPhotoAi } from "@/lib/photo-ai";

export const metadata: Metadata = { title: `${texts.photo.title} ${brand.name}`, description: texts.photo.line };

export default function Page() {
  return <PhotoStudio ai={hasPhotoAi()} />;
}
