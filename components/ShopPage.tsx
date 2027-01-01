"use client";

import Link from "next/link";
import { useState } from "react";
import { brand, texts } from "@/brands";
import { buildQuery, defaultBuild } from "@/lib/build";
import { examples, mainExample, money, pictureOf, shopBrands } from "@/lib/shop";
import { Icon, linkClass } from "./ui";

const t = texts.shop;
/** Our own watches that are drawn from the catalogue. They go straight to the design studio. */
const own = brand.products.filter((p) => p.model.kind === "classic");

const card = "group flex flex-col overflow-hidden rounded-xl border border-ink/12 bg-panel";
const picture = "aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-105";

export function ShopPage() {
  const [only, setOnly] = useState<string | null>(null);
  const items = examples.filter((item) => !only || item.brand === only);
  return (
    <main id="main" tabIndex={-1} className="flex-1 bg-page outline-none">
      <div className="site-wrap py-9 sm:py-12">
        <p className="eyebrow text-accent">{t.eyebrow}</p>
        <h1 className="mt-2 text-5xl font-semibold tracking-[-.07em] sm:text-[4.5rem] sm:leading-[1.05]">{t.title}</h1>
        <p className="mt-3 text-muted">{t.line}</p>

        {mainExample && (
          <section aria-labelledby="main-example" className="mt-7 overflow-hidden rounded-xl border border-ink/12 bg-panel lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
            <div className="flex flex-col justify-center p-5 sm:p-9">
              <p className="eyebrow text-accent">{t.mainExample}</p>
              <h2 id="main-example" className="mt-2 text-3xl font-semibold tracking-[-.05em] sm:text-4xl">
                {mainExample.brand} {mainExample.model}
              </h2>
              <p className="mt-3 leading-relaxed text-muted">{mainExample.line}</p>
              <p className="mt-4 font-semibold">
                {money(mainExample.price)} <span className="text-sm font-normal text-muted">{t.demoPrice}</span>
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link href={`/watches/${mainExample.id}`} className={linkClass.main}>
                  {t.look} <Icon name="arrow" />
                </Link>
                <Link href={`/design?watch=${mainExample.product}`} className={linkClass.plain}>
                  {t.ownAction}
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-3">
              {[mainExample.photo, ...mainExample.gallery].slice(0, 3).map(({ src }) => (
                <img key={src} src={src} alt="" className="aspect-[4/5] size-full object-cover" />
              ))}
            </div>
          </section>
        )}

        <h2 className="mt-10 text-2xl font-semibold tracking-tight">{t.examples}</h2>
        <p className="mt-1 text-sm text-muted">{t.examplesLine}</p>
        <div role="group" aria-label={t.filter} className="mt-4 flex flex-wrap gap-1">
          {[null, ...shopBrands].map((name) => (
            <button
              key={name ?? "all"}
              type="button"
              aria-pressed={only === name}
              onClick={() => setOnly(name)}
              className="min-h-11 cursor-pointer rounded-full px-4 text-sm font-semibold hover:bg-panel aria-pressed:bg-ink aria-pressed:text-panel"
            >
              {name ?? t.all}
            </button>
          ))}
        </div>

        <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
          {items.map((item) => (
            <li key={item.id} className="grid">
              <Link href={`/watches/${item.id}`} className={card}>
                <span className="block overflow-hidden bg-page">
                  <img src={pictureOf(item)} alt="" loading="lazy" className={picture} />
                </span>
                <span className="flex flex-1 flex-col p-3.5 sm:p-5">
                  <span className="text-sm text-muted">
                    {item.brand} / {t.example}
                  </span>
                  <span className="mt-0.5 font-semibold tracking-tight sm:text-lg">{item.model}</span>
                  <span className="mt-auto pt-3 text-sm">
                    {money(item.price)} <span className="text-muted">{t.demoPrice}</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
          {!only &&
            own.map((product) => (
              <li key={product.id} className="grid">
                <Link
                  href={`/design?watch=${product.id}&${buildQuery(product, { ...defaultBuild(product), ...product.card.start })}`}
                  className={`${card} border-accent`}
                >
                  <span className="block overflow-hidden bg-page">
                    <img src={product.card.image} alt="" loading="lazy" className={picture} />
                  </span>
                  <span className="flex flex-1 flex-col p-3.5 sm:p-5">
                    <span className="text-sm text-muted">{t.own}</span>
                    <span className="mt-0.5 font-semibold tracking-tight sm:text-lg">
                      {brand.name} {product.name}
                    </span>
                    <span className="mt-auto flex items-center gap-2 pt-3 text-sm font-semibold text-accent">
                      {t.ownAction} <Icon name="arrow" size={15} />
                    </span>
                  </span>
                </Link>
              </li>
            ))}
        </ul>
        <p className="mt-8 max-w-[75ch] text-sm leading-relaxed text-muted">{t.demo}</p>
      </div>
    </main>
  );
}
