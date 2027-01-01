import Link from "next/link";
import { texts } from "@/brands";
import { money, type ShopItem } from "@/lib/shop";
import { ShopForm } from "./ShopForm";
import { ShopGallery } from "./ShopGallery";
import { Icon } from "./ui";

const t = texts.shop;

export function ShopItemPage({ item }: { item: ShopItem }) {
  const { photo } = item;
  const outside = { target: "_blank", rel: "noreferrer", className: "underline underline-offset-2" };
  return (
    <main id="main" tabIndex={-1} className="flex-1 outline-none">
      <div className="site-wrap py-6 sm:py-10">
        <Link href="/watches" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold">
          <Icon name="arrow" size={16} className="rotate-180" /> {t.back}
        </Link>
        <div className="mt-3 grid gap-8 md:grid-cols-2 lg:gap-14">
          <figure className="self-start md:sticky md:top-24">
            <ShopGallery item={item} />
            <figcaption className="mt-2 text-xs text-muted">
              {photo.placeholder ? (
                t.photoSoon
              ) : (
                <>
                  {item.product ? t.model3d : t.photo}:{" "}
                  <a href={photo.source} {...outside}>
                    {photo.author}
                  </a>
                  ,{" "}
                  {photo.licenseUrl ? (
                    <a href={photo.licenseUrl} {...outside}>
                      {photo.license}
                    </a>
                  ) : (
                    photo.license
                  )}
                  , {item.product ? t.modified : t.changed}
                </>
              )}
            </figcaption>
          </figure>
          <div className="min-w-0">
            <p className="eyebrow text-accent">
              {item.brand} / {item.product ? t.mainExample : t.example}
            </p>
            <h1 className="mt-2 text-4xl font-semibold leading-[1.05] tracking-[-.06em] sm:text-5xl">{item.model}</h1>
            <p className="mt-3 leading-relaxed text-muted">{item.line}</p>
            <p className="mt-5 text-2xl font-semibold tracking-tight">
              {money(item.price)} <span className="text-sm font-normal tracking-normal text-muted">{t.demoPrice}</span>
            </p>
            <ShopForm item={item} />
            <h2 className="mt-8 font-semibold">{t.details}</h2>
            <dl className="mt-2 divide-y divide-ink/12 border-y border-ink/12 text-sm">
              {item.specs.map(([name, value]) => (
                <div key={name} className="flex justify-between gap-4 py-2.5">
                  <dt className="text-muted">{name}</dt>
                  <dd className="text-right font-medium">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-sm leading-relaxed text-muted">{t.demo}</p>
          </div>
        </div>
      </div>
    </main>
  );
}
