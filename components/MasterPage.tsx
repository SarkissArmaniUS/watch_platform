"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { findProduct, texts } from "@/brands";
import type { Product } from "@/lib/brand";
import { useOrders, watchOrders } from "@/lib/order-store";
import {
  addNote,
  approve,
  latest,
  MAX_TEXT,
  openRequests,
  propose,
  reject,
  replyToRequest,
  returnToCustomer,
  type Order,
  type OrderStatus,
} from "@/lib/orders";
import { checkBuild } from "@/lib/rules";
import { shop } from "@/lib/shop";
import { fill } from "@/lib/texts";
import { CheckSummary, History, NoteList, notePins, PartsTable, shownVersion } from "./OrderDetails";
import { ShopRoom } from "./ShopRoom";
import { Button, fieldClass, Icon, linkClass, ResultMark, StatusLabel } from "./ui";
import type { Point } from "./Viewer";
import { WatchStage } from "./WatchStage";

export function MasterPage() {
  const params = useSearchParams();
  const id = params.get("id");
  const inShop = shop.length > 0 && params.get("tab") === "shop";
  const orders = useOrders((s) => s.orders);
  useEffect(watchOrders, []);

  if (!orders) return null;
  const newest = [...orders].reverse();
  const order = id ? orders.find((o) => o.id === id) : newest[0];
  const product = findProduct(order?.product ?? null);
  return (
    <main id="main" tabIndex={-1} className="flex-1 bg-page outline-none">
      <div className="site-wrap py-9 sm:py-12">
        <p className="eyebrow text-accent">{texts.desk}</p>
        <h1 className="mt-2 text-5xl font-semibold tracking-[-.07em] sm:text-[4.5rem] sm:leading-[1.05]">{texts.masterRoom}</h1>
        {shop.length > 0 && (
          <nav aria-label={texts.shop.tabsLabel} className="mt-6 flex gap-1">
            {(["studio", "shop"] as const).map((tab) => (
              <Link
                key={tab}
                href={tab === "shop" ? "/master?tab=shop" : "/master"}
                aria-current={(tab === "shop") === inShop ? "page" : undefined}
                className="flex min-h-11 items-center rounded-full border border-ink/15 bg-panel px-4 text-sm font-semibold aria-[current=page]:border-ink aria-[current=page]:bg-ink aria-[current=page]:text-panel"
              >
                {texts.shop.tabs[tab]}
              </Link>
            ))}
          </nav>
        )}
        {inShop ? (
          <ShopRoom id={id} />
        ) : (
          <>
            <p className="mt-3 text-sm text-muted">
              {orders.length ? fill(texts.queue, { new: orders.filter((o) => o.status === "new").length, total: orders.length }) : texts.noOrders}
            </p>
            {orders.length > 0 && (
              <div className="mt-7 grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
                <OrderList orders={newest} active={order?.id} />
                {order && product ? <Room key={order.id} product={product} order={order} /> : <p className="p-4">{texts.orderMissing}</p>}
              </div>
            )}
            {!orders.length && (
              <Link href="/design" className={`${linkClass.main} mt-6`}>
                {texts.toConfigurator} <Icon name="arrow" />
              </Link>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function OrderList({ orders, active }: { orders: Order[]; active?: string }) {
  const [filter, setFilter] = useState<OrderStatus | null>(null);
  const used = (Object.keys(texts.status) as OrderStatus[]).filter((status) => orders.some((o) => o.status === status));
  const shown = orders.filter((o) => !filter || o.status === filter);
  return (
    <aside className="self-start rounded-xl border border-ink/12 bg-panel p-4">
      <div role="group" aria-label={texts.filter} className="flex flex-wrap gap-1">
        {[null, ...used].map((status) => (
          <button
            key={status ?? "all"}
            type="button"
            aria-pressed={filter === status}
            onClick={() => setFilter(status)}
            className="min-h-11 cursor-pointer rounded-full px-3 text-sm font-semibold hover:bg-page aria-pressed:bg-ink aria-pressed:text-panel"
          >
            {status ? texts.status[status] : texts.allOrders}
          </button>
        ))}
      </div>
      {!shown.length && <p className="p-2 text-sm text-muted">{texts.noMatch}</p>}
      <ul className="mt-4 grid max-h-[320px] grid-cols-1 gap-2 overflow-y-auto lg:max-h-[640px]">
        {shown.map((order) => (
          <li key={order.id}>
            <Link
              href={`/master?id=${order.id}`}
              aria-current={order.id === active ? "true" : undefined}
              className="flex min-h-[68px] items-center justify-between gap-2 rounded-lg border border-ink/12 px-3 py-2 hover:bg-page aria-[current=true]:border-accent aria-[current=true]:bg-accent/8"
            >
              <span className="min-w-0">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {findProduct(order.product)?.name} <ResultMark result={latest(order).result} className="size-4!" />
                </span>
                <span className="block truncate text-sm text-muted">
                  <span className="tabular-nums">{order.id}</span>, {order.customer.name}
                </span>
              </span>
              <span className="shrink-0">
                <StatusLabel status={order.status} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </aside>
  );
}

function Room({ product, order }: { product: Product; order: Order }) {
  const save = useOrders((s) => s.save);
  const [old, setOld] = useState<number | null>(null);
  const [picked, setPicked] = useState<{ partId: string; at: Point | null }>({ partId: product.parts[0]!.id, at: null });
  const [error, setError] = useState<string | null>(null);
  const shown = shownVersion(order, old);
  const now = latest(order);
  const isOld = shown.n !== now.n;
  const closed = order.status === "approved" || order.status === "rejected";

  /** Runs a step on the saved order. True when it went through. */
  function run(change: (order: Order) => Order): boolean {
    try {
      const saved = save((all) => all.map((o) => (o.id === order.id ? change(o) : o)));
      setError(saved ? null : texts.storageFailed);
      setOld(null);
      return saved;
    } catch (e) {
      setError(e instanceof Error && e.name !== "ZodError" ? e.message : texts.returnNeedsComment);
      return false;
    }
  }

  return (
    <article className="min-w-0 overflow-hidden rounded-xl border border-ink/12 bg-panel">
      <div className="grid xl:grid-cols-[1fr_1fr]">
        <div className="min-w-0">
          <div className="studio-light relative h-[46svh] min-h-80">
            <WatchStage
              product={product}
              build={shown.build}
              pins={notePins(order)}
              onPick={closed ? undefined : (partId, at) => partId && setPicked({ partId, at })}
            />
            {isOld && (
              <p className="absolute left-4 top-4 z-10 flex items-center gap-4 rounded-full bg-panel py-0.5 pl-5 pr-4 text-sm">
                {fill(texts.viewingOld, { n: shown.n })}
                <Button kind="text" onClick={() => setOld(null)}>
                  {texts.viewLatest}
                </Button>
              </p>
            )}
          </div>
          {!closed && (
            <div className="px-5 pt-5 sm:px-7 sm:pt-7 xl:pb-7">
              <PartTools product={product} order={order} picked={picked} setPicked={setPicked} run={run} />
            </div>
          )}
        </div>
        <div className="min-w-0 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow text-accent">
              {texts.order} {order.id}
            </p>
            <StatusLabel status={order.status} />
          </div>
          <h2 className="mt-2 text-4xl font-semibold tracking-[-.065em]">{product.name}</h2>
          <p className="mt-2 break-words text-sm text-muted">
            {order.customer.name}, {order.customer.email}
          </p>
          {order.catalogVersion !== product.catalogVersion && (
            <p className="mt-3 text-sm">{fill(texts.catalogChanged, { old: order.catalogVersion, now: product.catalogVersion })}</p>
          )}
          <PartsTable version={shown} before={order.versions[shown.n - 2]} />
          <Link href={`/order?id=${order.id}`} className="mt-3 inline-block py-2 text-sm font-semibold underline underline-offset-4">
            {texts.openCustomer}
          </Link>
        </div>
      </div>

      <div className="grid gap-x-10 gap-y-8 border-t border-ink/12 p-5 sm:p-7 xl:grid-cols-2">
        <div className="min-w-0 space-y-8">
          <CheckSummary product={product} version={shown} />
          <Requests product={product} order={order} closed={closed} run={run} />
        </div>
        <div className="min-w-0 space-y-8">
          <NoteList order={order} />
          <History order={order} shown={shown.n} onShow={setOld} />
        </div>
      </div>

      {(error || !closed) && (
        <div className="border-t border-ink/12 p-5 sm:p-7">
          {error && (
            <p role="alert" className="mb-4 text-sm text-[#b3261e]">
              {error}
            </p>
          )}
          {!closed && <Decision product={product} order={order} run={run} />}
        </div>
      )}
    </article>
  );
}

type Run = (change: (order: Order) => Order) => boolean;

function Requests({ product, order, closed, run }: { product: Product; order: Order; closed: boolean; run: Run }) {
  const [replies, setReplies] = useState<Record<number, string>>({});
  return (
    <section>
      <h3 className="font-semibold">{texts.requestsTitle}</h3>
      {!order.requests.length && <p className="mt-2 text-sm text-muted">{texts.noRequests}</p>}
      <ul className="mt-2 space-y-5 text-sm">
        {order.requests.map((request, i) => (
          <li key={i}>
            <p className="break-words">“{request.text}”</p>
            {request.reply ? (
              <p className="mt-1 flex gap-2">
                <ResultMark result={request.reply.yes ? "possible" : "impossible"} />
                <span className="min-w-0 break-words">
                  {request.reply.yes ? texts.requestYes : texts.requestNo}
                  {request.reply.text && `. ${request.reply.text}`}
                </span>
              </p>
            ) : (
              !closed && (
                <div className="mt-2">
                  <label>
                    {texts.requestReply}
                    <input
                      value={replies[i] ?? ""}
                      maxLength={MAX_TEXT}
                      onChange={(e) => setReplies({ ...replies, [i]: e.target.value })}
                      className={fieldClass}
                    />
                  </label>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button onClick={() => run((o) => replyToRequest(product, o, i, true, replies[i] ?? ""))}>{texts.requestYes}</Button>
                    <Button onClick={() => run((o) => replyToRequest(product, o, i, false, replies[i] ?? ""))}>{texts.requestNo}</Button>
                  </div>
                </div>
              )
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function PartTools({
  product,
  order,
  picked,
  setPicked,
  run,
}: {
  product: Product;
  order: Order;
  picked: { partId: string; at: Point | null };
  setPicked: (picked: { partId: string; at: Point | null }) => void;
  run: Run;
}) {
  const [comment, setComment] = useState("");
  const [optionId, setOptionId] = useState("");
  const build = latest(order).build;
  const part = product.parts.find((p) => p.id === picked.partId)!;
  const options = part.options.filter((o) => o.id !== build[part.id]);
  const waiting = order.status === "waiting_customer";
  const chosen = options.some((o) => o.id === optionId) ? optionId : "";

  return (
    <section className="self-start rounded-xl bg-page p-5">
      <h3 className="font-semibold">{texts.selected}</h3>
      <p className="mt-1 text-sm text-muted">{texts.masterHint}</p>
      <label className="mt-3 block text-sm font-medium">
        {texts.choosePart}
        <select
          aria-label={texts.choosePart}
          value={part.id}
          onChange={(e) => setPicked({ partId: e.target.value, at: null })}
          className={`${fieldClass} font-normal`}
        >
          {product.parts.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </label>
      <label className="mt-3 block text-sm font-medium">
        {texts.comment}
        <textarea rows={2} value={comment} maxLength={MAX_TEXT} onChange={(e) => setComment(e.target.value)} className={`${fieldClass} font-normal`} />
      </label>
      <Button
        className="mt-3"
        disabled={!comment.trim()}
        onClick={() => {
          if (run((o) => addNote(product, o, part.id, comment, picked.at))) {
            setComment("");
            setPicked({ partId: part.id, at: null });
          }
        }}
      >
        {texts.addNote}
      </Button>
      <label className="mt-5 block text-sm font-medium">
        {texts.offer}
        <select
          aria-label={texts.offer}
          value={chosen}
          disabled={waiting}
          onChange={(e) => setOptionId(e.target.value)}
          className={`${fieldClass} font-normal`}
        >
          <option value="" />
          {options.map((o) => {
            const fits = checkBuild(product, { ...build, [part.id]: o.id }).result !== "impossible";
            return (
              <option key={o.id} value={o.id} disabled={!fits}>
                {fits ? o.label : `${o.label} (${texts.offerImpossible})`}
              </option>
            );
          })}
        </select>
      </label>
      <Button
        className="mt-3"
        disabled={waiting || !chosen}
        onClick={() => run((o) => propose(product, o, part.id, chosen, comment)) && (setComment(""), setOptionId(""))}
      >
        {texts.offerButton}
      </Button>
    </section>
  );
}

function Decision({ product, order, run }: { product: Product; order: Order; run: Run }) {
  const [comment, setComment] = useState("");
  const waiting = order.status === "waiting_customer";
  const impossible = checkBuild(product, latest(order).build).result === "impossible";
  const blocked = waiting ? texts.waitingForCustomer : impossible ? texts.approveImpossible : openRequests(order) > 0 ? texts.approveBlocked : null;
  return (
    <section>
      <h3 className="font-semibold">{texts.decide}</h3>
      {blocked && <p className="mt-1 text-sm text-muted">{blocked}</p>}
      <Button kind="main" className="mt-3" disabled={blocked !== null} onClick={() => run((o) => approve(product, o))}>
        {texts.approve} <Icon name="check" />
      </Button>
      <label className="mt-5 block text-sm font-medium">
        {texts.comment}
        <textarea rows={2} value={comment} maxLength={MAX_TEXT} onChange={(e) => setComment(e.target.value)} className={`${fieldClass} font-normal`} />
      </label>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button disabled={waiting || !comment.trim()} onClick={() => run((o) => returnToCustomer(product, o, comment)) && setComment("")}>
          {texts.returnButton}
        </Button>
        <Button disabled={!comment.trim()} onClick={() => run((o) => reject(product, o, comment)) && setComment("")}>
          {texts.reject}
        </Button>
      </div>
    </section>
  );
}
