"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { brand, defaultProduct, findProduct, texts } from "@/brands";
import { groups } from "@/lib/brand";
import { activeParts, buildQuery, defaultBuild, parseBuild, selectedOption } from "@/lib/build";
import { useOrders } from "@/lib/order-store";
import { changeWatch, createOrder, type Order } from "@/lib/orders";
import { checkBuild } from "@/lib/rules";
import { useWatch } from "@/lib/store";
import { fill } from "@/lib/texts";
import { Findings } from "./Findings";
import { PartPicker } from "./PartPicker";
import { RequestBox } from "./RequestBox";
import { SendDialog } from "./SendDialog";
import { StyleBox } from "./StyleBox";
import { Button, Icon, ResultMark } from "./ui";
import { WatchStage } from "./WatchStage";

const message = (error: unknown) => (error instanceof Error && error.name !== "ZodError" ? error.message : texts.storageFailed);

export function Configurator() {
  const { product, build, requests, group, load, reset, choose, setActivePart, setGroup } = useWatch();
  const router = useRouter();
  const save = useOrders((s) => s.save);
  const findings = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  /** Set when the customer changes a watch that was sent before. */
  const [orderId, setOrderId] = useState<string | null>(null);
  /** The style the home page opened, if any. */
  const [style, setStyle] = useState<string | null>(null);
  /** On a phone the options can be folded away to see more of the watch. */
  const [open, setOpen] = useState(true);
  const [copyText, setCopyText] = useState(texts.copyLink);
  const [error, setError] = useState<string | null>(null);
  const check = checkBuild(product, build);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    // Without a link the design from before stays, for example after a look at the home page.
    if (params.size) {
      const asked = findProduct(params.get("watch")) ?? defaultProduct;
      load(asked, parseBuild(asked, window.location.search));
    }
    setStyle(params.get("style"));
    setOrderId(params.get("order"));
    setReady(true);
  }, [load]);

  useEffect(() => {
    if (ready) window.history.replaceState(null, "", `/design?watch=${product.id}&${buildQuery(product, build)}${orderId ? `&order=${encodeURIComponent(orderId)}` : ""}`);
    setCopyText(texts.copyLink);
  }, [product, build, ready, orderId]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/design?watch=${product.id}&${buildQuery(product, build)}`);
      setCopyText(texts.copied);
    } catch {
      setCopyText(texts.copyFailed);
    }
  }

  /** Returns what went wrong, or null after opening the order. */
  function keep(change: (orders: Order[]) => { orders: Order[]; id: string }): string | null {
    let id = "";
    try {
      const saved = save((orders) => {
        const next = change(orders);
        id = next.id;
        return next.orders;
      });
      if (!saved) return texts.storageFailed;
    } catch (e) {
      return message(e);
    }
    router.push(`/order?id=${id}`);
    return null;
  }

  const sendNew = (customer: { name: string; email: string }) =>
    keep((orders) => {
      const order = createOrder(product, orders, build, customer, requests);
      return { orders: [...orders, order], id: order.id };
    });

  const sendChanged = () =>
    keep((orders) => {
      if (!orders.some((o) => o.id === orderId)) throw new Error(texts.orderMissing);
      return { orders: orders.map((o) => (o.id === orderId ? changeWatch(product, o, build, requests) : o)), id: orderId! };
    });

  const shown = activeParts(product, build);
  const tabs = groups.filter((id) => shown.some((p) => p.group === id));
  const tab = tabs.includes(group) ? group : tabs[0]!;
  const problems = new Set(check.findings.filter((f) => f.level === "impossible").flatMap((f) => f.partIds));
  const dial = product.styleParts && product.parts.find((p) => p.id === product.styleParts!.dial);
  const styleName = brand.styles.find((s) => s.id === style)?.label;

  return (
    <main id="main" tabIndex={-1} className="flex-1 bg-panel outline-none">
      <div className="mx-auto max-w-[1440px] md:grid md:grid-cols-[1.1fr_.9fr] lg:grid-cols-[1.35fr_1fr]">
        <div
          className={`studio-light sticky top-[68px] z-10 flex flex-col md:top-[73px] md:h-[calc(100svh-150px)] ${open ? "h-[42svh]" : "h-[calc(100svh-160px)]"}`}
        >
          <div className="relative min-h-0 flex-1">
            {ready && (
              <WatchStage
                product={product}
                build={build}
                onPick={(partId) => {
                  setActivePart(partId);
                  if (partId) setOpen(true);
                }}
              />
            )}
            <p className="eyebrow pointer-events-none absolute left-5 top-3 text-xs text-accent sm:left-9 md:left-12 md:top-9 md:text-sm">
              {texts.studio} / {product.name}
            </p>
          </div>
          <button
            type="button"
            aria-expanded={open}
            aria-controls="watch-options"
            onClick={() => setOpen(!open)}
            className="flex min-h-12 cursor-pointer items-center justify-between rounded-t-3xl bg-panel px-5 text-sm font-semibold sm:px-9 md:hidden"
          >
            {texts.customize}
            <Icon name="chevron" className={open ? "" : "rotate-180"} />
          </button>
        </div>

        <section
          id="watch-options"
          aria-label={texts.customize}
          className={`min-w-0 px-5 pb-8 pt-2 sm:px-9 md:block md:border-l md:border-ink/10 md:px-10 md:pt-10 lg:px-12 ${open ? "" : "hidden"}`}
        >
          <p className="eyebrow text-accent">{texts.makeYours}</p>
          <h1 className="mt-2 break-words text-4xl font-semibold tracking-[-.065em] sm:text-5xl">{orderId ? `${texts.order} ${orderId}` : texts.myDesign}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{styleName ? fill(texts.inspiredBy, { style: styleName }) : brand.intro}</p>

          {!orderId && brand.products.length > 1 && (
            <div role="group" aria-label={texts.models} className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-page p-1">
              {brand.products.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === product.id}
                  onClick={() => {
                    if (item.id === product.id) return;
                    load(item, { ...defaultBuild(item), ...item.card.start });
                    setStyle(null);
                  }}
                  className="min-h-11 cursor-pointer rounded-full text-sm font-semibold text-muted aria-pressed:bg-ink aria-pressed:text-panel"
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}

          {ready && product.styleParts && <StyleBox product={product} start={style} />}

          <div role="group" aria-label={texts.groupsLabel} className="mt-5 flex flex-wrap gap-x-3 border-b border-ink/15">
            {tabs.map((id) => {
              const problem = shown.some((p) => p.group === id && problems.has(p.id));
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === tab}
                  onClick={() => setGroup(id)}
                  className="relative min-h-11 cursor-pointer border-b-2 border-transparent px-1 text-sm font-semibold text-muted hover:text-ink aria-pressed:border-accent aria-pressed:text-accent"
                >
                  {texts.groups[id]}
                  {problem && (
                    <span className="absolute right-0 top-2 size-1.5 rounded-full bg-[#b3261e]">
                      <span className="sr-only">, {texts.hasProblem}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {shown
            .filter((p) => p.group === tab)
            .map((part) => (
              <PartPicker key={part.id} part={part} />
            ))}
          {tab === "movement" && product.model.kind === "glb" && <p className="mt-3 text-sm leading-relaxed text-muted">{texts.constructionHint}</p>}

          <div ref={findings} tabIndex={-1} className="mt-5 scroll-mt-[calc(42svh+84px)] outline-none md:scroll-mt-24">
            {check.findings.length > 0 ? (
              <div className="rounded-lg border border-[#c6a888] bg-[#fbf3e8] p-4 text-[#603f21]">
                <Findings product={product} build={build} check={check} onFix={(fix) => choose(fix.changes, Object.keys(fix.changes)[0])} />
              </div>
            ) : (
              <p className="flex items-center gap-2 text-sm text-accent">
                <Icon name="check" size={16} /> {texts.allFit}
              </p>
            )}
          </div>

          <RequestBox />

          <div className="mt-6 flex flex-wrap gap-x-6">
            <Button kind="text" onClick={copyLink}>
              <span aria-live="polite">{copyText}</span>
            </Button>
            <Link href={`/photo?watch=${product.id}&${buildQuery(product, build)}`} className="inline-flex min-h-11 items-center text-sm font-semibold underline underline-offset-4">
              {texts.photo.take}
            </Link>
            <Button kind="text" onClick={reset}>
              {texts.reset}
            </Button>
          </div>
          {product.model.kind === "glb" && (
            <p className="mt-4 text-xs leading-relaxed text-muted">
              <a href={product.model.creditUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {product.model.credit}
              </a>
            </p>
          )}
        </section>
      </div>

      <div className="sticky bottom-0 z-20 border-t border-ink/15 bg-panel">
        <div className="site-wrap flex flex-wrap items-center justify-between gap-x-3 gap-y-2 py-3 md:min-h-[76px]">
          <div className="min-w-0 flex-1 basis-32">
            <p className="text-sm font-semibold">
              {product.name}
              {dial && ` / ${selectedOption(dial, build).label}`}
            </p>
            <p role="status" className="flex items-center gap-2 text-sm leading-tight text-muted">
              <ResultMark result={check.result} className="size-4!" />
              {texts.result[check.result]}
            </p>
          </div>
          {check.result === "impossible" ? (
            <Button
              onClick={() => {
                flushSync(() => setOpen(true));
                findings.current?.scrollIntoView({ block: "center" });
                findings.current?.focus({ preventScroll: true });
              }}
            >
              {texts.why}
            </Button>
          ) : orderId ? (
            <Button kind="main" onClick={() => setError(sendChanged())}>
              {texts.sendNew} <Icon name="arrow" />
            </Button>
          ) : (
            <SendDialog disabled={!ready} onSend={sendNew} />
          )}
          {error && (
            <p role="alert" className="w-full text-sm text-[#b3261e]">
              {error}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
