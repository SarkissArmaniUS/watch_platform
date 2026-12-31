"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { brand, findProduct, texts } from "@/brands";
import type { Product } from "@/lib/brand";
import { useOrders, watchOrders } from "@/lib/order-store";
import {
  addNote, approve, latest, MAX_TEXT, openRequests, propose, reject, replyToRequest, returnToCustomer, type Order,
} from "@/lib/orders";
import { checkBuild } from "@/lib/rules";
import { fill } from "@/lib/texts";
import { CheckSummary, History, NoteList, notePins, PartsTable, shownVersion } from "./OrderDetails";
import { Button, fieldClass, ResultMark, StatusLabel } from "./ui";
import type { Point } from "./Viewer";
import { WatchStage } from "./WatchStage";

export function MasterPage() {
  const id = useSearchParams().get("id");
  const orders = useOrders((s) => s.orders);
  useEffect(watchOrders, []);

  if (!orders) return null;
  const order = orders.find((o) => o.id === id);
  const product = findProduct(order?.product ?? null);
  return (
    <main className="min-h-dvh bg-panel">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 lg:px-8">
        <Link href="/master" className="text-lg font-semibold">
          {brand.name}
        </Link>
        <span className="text-muted">{texts.masterRoom}</span>
        <Link href={order ? `/order?id=${order.id}` : "/"} className="py-1 text-sm underline underline-offset-4 sm:ml-auto">
          {order ? texts.openCustomer : texts.toConfigurator}
        </Link>
      </header>
      {order && product ? <Room key={order.id} product={product} order={order} /> : id ? <p className="p-8">{texts.orderMissing}</p> : <OrderList orders={orders} />}
    </main>
  );
}

function OrderList({ orders }: { orders: Order[] }) {
  return (
    <div className="mx-auto max-w-4xl px-5 py-6">
      <h1 className="text-2xl font-semibold">{texts.orders}</h1>
      {orders.length === 0 && <p className="mt-4 text-muted">{texts.noOrders}</p>}
      <ul className="mt-4">
        {[...orders].reverse().map((order) => (
          <li key={order.id} className="border-t border-ink/10">
            <Link href={`/master?id=${order.id}`} className="-mx-3 flex flex-wrap items-center gap-x-5 gap-y-1 rounded-lg px-3 py-4 hover:bg-page/60">
              <span className="font-medium tabular-nums">{order.id}</span>
              <span className="min-w-0 flex-1 truncate">
                {order.customer.name}, {findProduct(order.product)?.name}
              </span>
              <ResultMark result={latest(order).result} />
              <StatusLabel status={order.status} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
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
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div>
        <div className="relative h-[46svh] bg-page lg:h-[68svh]">
          <WatchStage
            product={product}
            build={shown.build}
            pins={notePins(order)}
            onPick={closed ? undefined : (partId, at) => partId && setPicked({ partId, at })}
          />
          {isOld && (
            <p className="absolute left-5 top-4 z-10 flex items-center gap-4 rounded-full bg-panel py-0.5 pl-5 pr-4 text-sm">
              {fill(texts.viewingOld, { n: shown.n })}
              <Button kind="text" onClick={() => setOld(null)}>
                {texts.viewLatest}
              </Button>
            </p>
          )}
        </div>
        <div className="grid gap-10 px-5 py-8 lg:grid-cols-2 lg:px-8">
          <section>
            <h2 className="font-semibold">{texts.partsTitle}</h2>
            <PartsTable version={shown} before={order.versions[shown.n - 2]} />
          </section>
          <History order={order} shown={shown.n} onShow={setOld} />
        </div>
      </div>

      <div className="space-y-8 px-5 pb-10 pt-2 lg:border-l lg:border-ink/10 lg:px-8 lg:pt-6">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tabular-nums">{order.id}</h1>
            <StatusLabel status={order.status} />
          </div>
          <p className="mt-2 break-words text-sm">
            {order.customer.name}, {order.customer.email}
          </p>
          {order.catalogVersion !== product.catalogVersion && (
            <p className="mt-3 text-sm">{fill(texts.catalogChanged, { old: order.catalogVersion, now: product.catalogVersion })}</p>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-[#b3261e]">
            {error}
          </p>
        )}
        <CheckSummary product={product} version={shown} />
        <Requests product={product} order={order} closed={closed} run={run} />
        <NoteList order={order} />
        {!closed && <PartTools product={product} order={order} picked={picked} setPicked={setPicked} run={run} />}
        {!closed && <Decision product={product} order={order} run={run} />}
      </div>
    </div>
  );
}

type Run = (change: (order: Order) => Order) => boolean;

function Requests({ product, order, closed, run }: { product: Product; order: Order; closed: boolean; run: Run }) {
  const [replies, setReplies] = useState<Record<number, string>>({});
  return (
    <section>
      <h2 className="font-semibold">{texts.requestsTitle}</h2>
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
  product, order, picked, setPicked, run,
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
    <section className="rounded-2xl bg-page/60 p-5">
      <h2 className="font-semibold">{texts.selected}</h2>
      <p className="mt-1 text-sm text-muted">{texts.masterHint}</p>
      <label className="mt-3 block text-sm font-medium">
        {texts.choosePart}
        <select aria-label={texts.choosePart} value={part.id} onChange={(e) => setPicked({ partId: e.target.value, at: null })} className={`${fieldClass} font-normal`}>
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
        <select aria-label={texts.offer} value={chosen} disabled={waiting} onChange={(e) => setOptionId(e.target.value)} className={`${fieldClass} font-normal`}>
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
  const blocked = waiting
    ? texts.waitingForCustomer
    : impossible
      ? texts.approveImpossible
      : openRequests(order) > 0
        ? texts.approveBlocked
        : null;
  return (
    <section>
      <h2 className="font-semibold">{texts.decide}</h2>
      {blocked && <p className="mt-1 text-sm text-muted">{blocked}</p>}
      <Button kind="main" className="mt-3" disabled={blocked !== null} onClick={() => run((o) => approve(product, o))}>
        {texts.approve}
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
