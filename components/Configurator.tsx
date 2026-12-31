"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { brand, defaultProduct, findProduct, texts } from "@/brands";
import { activeParts, buildQuery, defaultBuild, parseBuild } from "@/lib/build";
import { useOrders } from "@/lib/order-store";
import { changeWatch, createOrder, type Order } from "@/lib/orders";
import { checkBuild } from "@/lib/rules";
import { useWatch } from "@/lib/store";
import { Findings } from "./Findings";
import { PartPicker } from "./PartPicker";
import { RequestBox } from "./RequestBox";
import { SendDialog } from "./SendDialog";
import { StyleBox } from "./StyleBox";
import { Button, ResultMark } from "./ui";
import { WatchStage } from "./WatchStage";

const message = (error: unknown) => (error instanceof Error && error.name !== "ZodError" ? error.message : texts.storageFailed);

export function Configurator() {
  const { product, build, requests, load, reset, choose, setActivePart } = useWatch();
  const router = useRouter();
  const save = useOrders((s) => s.save);
  const findings = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  /** Set when the customer changes a watch that was sent before. */
  const [orderId, setOrderId] = useState<string | null>(null);
  const [copyText, setCopyText] = useState(texts.copyLink);
  const [error, setError] = useState<string | null>(null);
  const check = checkBuild(product, build);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const asked = findProduct(params.get("watch")) ?? defaultProduct;
    load(asked, parseBuild(asked, window.location.search));
    setOrderId(params.get("order"));
    setReady(true);
  }, [load]);

  useEffect(() => {
    if (ready) window.history.replaceState(null, "", `?watch=${product.id}&${buildQuery(product, build)}${orderId ? `&order=${encodeURIComponent(orderId)}` : ""}`);
    setCopyText(texts.copyLink);
  }, [product, build, ready, orderId]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/?watch=${product.id}&${buildQuery(product, build)}`);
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
  const looks = shown.filter((p) => !p.role);
  const mechanics = shown.filter((p) => p.role);

  return (
    <main className="lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1fr)_27rem]">
      <div className="sticky top-0 z-10 h-[42svh] bg-page lg:relative lg:h-dvh">
        {ready && <WatchStage product={product} build={build} onPick={setActivePart} />}
        <p className="pointer-events-none absolute left-5 top-4 text-lg font-semibold lg:left-8 lg:top-7 lg:text-2xl">{brand.name}</p>
        <Link href="/master" className="absolute right-5 top-4 py-1 text-sm underline underline-offset-4 lg:right-8 lg:top-8">
          {texts.masterRoom}
        </Link>
      </div>

      <div className="flex flex-col bg-panel lg:h-dvh lg:min-h-0">
        <div className="px-5 pb-8 pt-6 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:px-8 lg:pt-8">
          <h1 className="text-xl font-semibold">{orderId ? `${texts.order} ${orderId}` : texts.yourWatch}</h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">{brand.intro}</p>

          {!orderId && brand.products.length > 1 && (
            <div role="group" aria-label={texts.models} className="mt-5 grid grid-cols-2 gap-1 rounded-full bg-page/70 p-1">
              {brand.products.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={item.id === product.id}
                  onClick={() => item.id !== product.id && load(item, defaultBuild(item))}
                  className="min-h-10 cursor-pointer rounded-full text-sm font-medium text-muted aria-pressed:bg-ink aria-pressed:text-panel"
                >
                  {item.name}
                </button>
              ))}
            </div>
          )}

          {product.styleParts && <StyleBox product={product} />}

          <h2 className="mt-6 font-semibold">{texts.look}</h2>
          {looks.map((part) => (
            <PartPicker key={part.id} part={part} />
          ))}

          <h2 className="mt-6 font-semibold">{texts.construction}</h2>
          {product.model.kind === "glb" && (
            <p className="mt-1 text-sm leading-relaxed text-muted">{texts.constructionHint}</p>
          )}
          {mechanics.map((part) => (
            <PartPicker key={part.id} part={part} />
          ))}

          <div ref={findings} tabIndex={-1} className="scroll-mt-[44svh] outline-none lg:scroll-mt-4">
            {check.findings.length > 0 && (
              <div className="mt-4 rounded-xl bg-page/60 p-4">
                <Findings product={product} build={build} check={check} onFix={(fix) => choose(fix.changes, Object.keys(fix.changes)[0])} />
              </div>
            )}
          </div>

          <RequestBox />

          <div className="mt-8 flex flex-wrap gap-x-6">
            <Button kind="text" onClick={copyLink}>
              <span aria-live="polite">{copyText}</span>
            </Button>
            <Button kind="text" onClick={reset}>
              {texts.reset}
            </Button>
          </div>
          {product.model.kind === "glb" && (
            <p className="mt-6 text-xs leading-relaxed text-muted">
              <a href={product.model.creditUrl} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {product.model.credit}
              </a>
            </p>
          )}
        </div>

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 border-t border-ink/15 bg-panel px-5 py-3 lg:static lg:px-8 lg:py-4">
          <p role="status" className="flex min-w-0 items-center gap-2 text-sm font-medium">
            <ResultMark result={check.result} />
            {texts.result[check.result]}
          </p>
          {check.result === "impossible" ? (
            <Button
              onClick={() => {
                findings.current?.scrollIntoView({ block: "center" });
                findings.current?.focus({ preventScroll: true });
              }}
            >
              {texts.why}
            </Button>
          ) : orderId ? (
            <Button kind="main" onClick={() => setError(sendChanged())}>
              {texts.sendNew}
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
