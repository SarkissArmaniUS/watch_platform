"use client";

import { useState } from "react";
import { findProduct, texts } from "@/brands";
import { defaultBuild } from "@/lib/build";
import { pictureOf, type ShopItem } from "@/lib/shop";
import { WatchStage } from "./WatchStage";

const t = texts.shop;
const frame = "aspect-[4/5] max-h-[72svh] w-full rounded-xl";

/** The picture of a watch. Our own one also has other sides and the 3D model, which loads only when it is opened. */
export function ShopGallery({ item }: { item: ShopItem }) {
  const pictures = [{ src: pictureOf(item), label: texts.views.angle }, ...item.gallery];
  const product = findProduct(item.product ?? null);
  const [build] = useState(() => product && { ...defaultBuild(product), ...product.card.start });
  const [shown, setShown] = useState(0);
  const picture = pictures[shown];
  const name = `${item.brand} ${item.model}`;
  const thumb = "aspect-square min-h-11 w-full cursor-pointer overflow-hidden rounded-lg border-2 border-transparent bg-page aria-pressed:border-accent";
  return (
    <>
      {picture ? (
        <img src={picture.src} alt={pictures.length > 1 ? `${name}: ${picture.label}` : name} className={`${frame} bg-page object-cover`} />
      ) : (
        product && build && <div className={`studio-light relative overflow-hidden ${frame}`}><WatchStage product={product} build={build} /></div>
      )}
      {product && (
        <div role="group" aria-label={t.pictures} className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-2">
          {pictures.map(({ src, label }, i) => (
            <button key={src} type="button" aria-label={label} aria-pressed={shown === i} onClick={() => setShown(i)} className={thumb}>
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
          <button type="button" aria-pressed={!picture} onClick={() => setShown(pictures.length)} className={`${thumb} border-ink/25 font-semibold text-accent`}>
            {t.in3d}
          </button>
        </div>
      )}
    </>
  );
}
