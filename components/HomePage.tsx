import Link from "next/link";
import { brand, texts } from "@/brands";
import { buildQuery, defaultBuild } from "@/lib/build";
import { shop } from "@/lib/shop";
import { suggest } from "@/lib/style";
import { PhotoCard } from "./PhotoCard";
import { Icon, linkClass } from "./ui";

const t = texts.homePage;
/** The watch that takes its colours from a style. */
const styled = brand.products.find((p) => p.styleParts);

const styleLinks = styled
  ? brand.styles.map((style) => {
      const { palette } = style.items.find((item) => item.id === style.start)!;
      const { build } = suggest(styled, defaultBuild(styled), palette)[0]!;
      return { ...style, href: `/design?watch=${styled.id}&${buildQuery(styled, build)}&style=${style.id}` };
    })
  : [];

const tile = "group relative isolate flex aspect-[.8] min-h-[150px] overflow-hidden p-3.5 text-sm font-semibold sm:aspect-[.85]";
const photo = "absolute inset-0 -z-20 size-full object-cover transition-transform duration-500 group-hover:scale-105";

function SectionTitle({ n, eyebrow, title }: { n: number; eyebrow: string; title: string }) {
  return (
    <div>
      <p className="eyebrow text-accent">
        0{n} / {eyebrow}
      </p>
      <h2 className="mt-2 text-[2.65rem] font-semibold leading-[1.01] tracking-[-.065em] sm:text-[3.55rem]">{title}</h2>
    </div>
  );
}

export function HomePage() {
  return (
    <>
      <main id="main" tabIndex={-1} className="outline-none">
        <section className="relative isolate flex h-[540px] flex-col items-center overflow-hidden bg-page px-5 pt-12 text-center sm:h-[615px] sm:pt-16">
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] sm:h-[61%]">
            <img
              src="/images/hero.webp"
              alt={t.heroAlt}
              fetchPriority="high"
              className="absolute inset-0 size-full object-cover object-[50%_54%] [mask-image:linear-gradient(to_bottom,transparent,black_22%,black_66%,transparent_90%)] sm:object-[50%_61%]"
            />
          </div>
          <div className="relative z-10 flex max-w-full flex-col items-center">
            <p className="eyebrow flex items-center gap-2.5 text-accent">
              <span className="size-1.5 shrink-0 rounded-full bg-accent" /> {brand.title}
            </p>
            <h1 className="mt-[18px] max-w-[12ch] text-[clamp(3.3rem,7vw,6.65rem)] font-bold leading-[.96] tracking-[-.076em] sm:max-w-none">{t.title}</h1>
            <p className="mt-4 text-muted sm:mt-5">{t.line}</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              <Link href="/design" className={linkClass.main}>
                {t.start} <Icon name="arrow" />
              </Link>
              {shop.length > 0 && (
                <Link href="/watches" className={`${linkClass.plain} bg-panel`}>
                  {texts.shop.menu}
                </Link>
              )}
            </div>
          </div>
          <p className="absolute bottom-5 left-5 text-left text-sm font-semibold uppercase tracking-[.14em] sm:bottom-7 sm:left-9 lg:left-16">{t.figure}</p>
          <p className="absolute bottom-7 right-9 hidden text-sm font-semibold uppercase tracking-[.14em] sm:block lg:right-16">{t.made}</p>
        </section>

        <section id="collections" className="site-wrap scroll-mt-20 pb-17 pt-12 sm:pb-24 sm:pt-16">
          <div className="mb-7 flex flex-wrap items-end justify-between gap-3 sm:mb-8">
            <SectionTitle n={1} eyebrow={t.collections} title={t.collectionsTitle} />
            <p className="max-w-[245px] text-sm leading-relaxed text-muted sm:pb-1">{t.collectionsLine}</p>
          </div>
          <div className="grid gap-4 sm:auto-cols-fr sm:grid-flow-col sm:gap-5">
            {brand.products.map((product, i) => (
              <Link
                key={product.id}
                href={`/design?watch=${product.id}&${buildQuery(product, { ...defaultBuild(product), ...product.card.start })}`}
                className="group relative isolate flex min-h-[370px] flex-col justify-between overflow-hidden bg-[#171717] p-5 text-white sm:min-h-[490px] sm:p-8"
              >
                <img src={product.card.image} alt="" loading="lazy" className={`${photo} object-[50%_47%]`} />
                <span className="absolute inset-0 -z-10 bg-gradient-to-b from-black/65 via-transparent to-black/85" />
                <span className="eyebrow">
                  {t.collection} 0{i + 1}
                </span>
                <span className="flex w-full items-end justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block text-4xl font-semibold tracking-[-.06em] lg:text-6xl">{product.name}</span>
                    <span className="mt-2 block text-sm">{product.card.line}</span>
                  </span>
                  <span className="grid size-12 shrink-0 place-items-center rounded-full border border-white/70 transition-colors group-hover:bg-white group-hover:text-black">
                    <Icon name="diagonal" />
                  </span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="grid bg-page md:grid-cols-2">
          <img
            src="/images/atelier.webp"
            alt={t.atelierAlt}
            loading="lazy"
            className="h-[340px] w-full bg-[#380c10] object-cover object-[50%_48%] md:h-full md:max-h-[640px] md:min-h-[510px]"
          />
          <div className="flex items-center px-5 py-14 sm:px-12 lg:p-20">
            <div>
              <SectionTitle n={2} eyebrow={t.atelier} title={t.atelierTitle} />
              <p className="mt-5 max-w-[39ch] leading-relaxed text-muted">{t.atelierLine}</p>
              <a href="#how" className={`${linkClass.plain} mt-7`}>
                {t.how} <Icon name="arrow" />
              </a>
            </div>
          </div>
        </section>

        {styled && (
          <section id="styles" className="site-wrap scroll-mt-20 py-16 sm:py-24">
            <div className="mb-8">
              <SectionTitle n={3} eyebrow={t.inspiration} title={t.stylesTitle} />
              <p className="mt-3 text-muted">{t.stylesLine}</p>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {styleLinks.map((style) => (
                <Link key={style.id} href={style.href} className={`${tile} items-end justify-between gap-1 bg-[#171717] text-white`}>
                  <img src={style.image} alt="" loading="lazy" className={photo} />
                  <span className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-transparent to-transparent" />
                  {style.label}
                  <Icon name="diagonal" />
                </Link>
              ))}
              <PhotoCard href={`/design?watch=${styled.id}`} className={tile} />
            </div>
          </section>
        )}

        <section id="how" className="scroll-mt-16 border-t border-ink/10 bg-page">
          <div className="site-wrap py-16 sm:py-24">
            <SectionTitle n={styled ? 4 : 3} eyebrow={t.process} title={`${t.how}.`} />
            <ol className="mt-9 grid gap-6 sm:grid-cols-3">
              {t.steps.map(([title, line], i) => (
                <li key={title} className="border-t border-ink/25 pt-5">
                  <div className="flex justify-between text-accent">
                    <Icon name={(["sliders", "watch", "shield"] as const)[i]!} size={25} />
                    <span className="eyebrow">0{i + 1}</span>
                  </div>
                  <h3 className="mt-6 text-xl font-semibold tracking-tight">{title}</h3>
                  <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-muted">{line}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <footer className="border-t border-ink/10">
        <div className="site-wrap flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-6">
          <span className="text-2xl font-bold tracking-[.135em]">{brand.name}</span>
          <p className="text-sm text-muted">
            © {new Date().getFullYear()} {brand.name}. {brand.title}.
          </p>
          <Link href="/master" className="flex min-h-11 items-center gap-2 text-sm font-semibold">
            {texts.masterRoom} <Icon name="diagonal" size={15} />
          </Link>
        </div>
      </footer>
    </>
  );
}
