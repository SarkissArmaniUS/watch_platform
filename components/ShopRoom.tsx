"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { texts } from "@/brands";
import { MAX_TEXT } from "@/lib/orders";
import { confirmOrder, declineOrder, offerChange, type ShopOrder } from "@/lib/shop-orders";
import { useShopOrders, watchShopOrders } from "@/lib/shop-store";
import { ShopOrderDetails, ShopPicture, ShopStatusLabel } from "./ShopOrderDetails";
import { Button, fieldClass, Icon } from "./ui";

const t = texts.shop;

/** Orders from the shop, as the watchmaker sees them. */
export function ShopRoom({ id }: { id: string | null }) {
  const orders = useShopOrders((s) => s.orders);
  useEffect(watchShopOrders, []);
  if (!orders) return null;
  if (!orders.length) return <p className="mt-7 text-sm text-muted">{t.none}</p>;
  const newest = [...orders].reverse();
  const order = id ? orders.find((o) => o.id === id) : newest[0];
  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
      <ul className="grid max-h-[360px] grid-cols-1 content-start gap-2 self-start overflow-y-auto rounded-xl border border-ink/12 bg-panel p-4 lg:max-h-[700px]">
        {newest.map((o) => (
          <li key={o.id}>
            <Link
              href={`/master?tab=shop&id=${o.id}`}
              aria-current={o.id === order?.id ? "true" : undefined}
              className="flex min-h-[68px] items-center justify-between gap-2 rounded-lg border border-ink/12 px-3 py-2 hover:bg-page aria-[current=true]:border-accent aria-[current=true]:bg-accent/8"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-semibold">{o.item.name}</span>
                <span className="block truncate text-sm text-muted">
                  {o.id}, {t.kind[o.kind]}
                </span>
              </span>
              <span className="shrink-0">
                <ShopStatusLabel status={o.status} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {order ? <Desk key={order.id} order={order} /> : <p className="p-4">{t.missing}</p>}
    </div>
  );
}

function Desk({ order }: { order: ShopOrder }) {
  const save = useShopOrders((s) => s.save);
  const [text, setText] = useState("");
  const [price, setPrice] = useState("");
  const [error, setError] = useState<string | null>(null);

  function run(change: (order: ShopOrder) => ShopOrder) {
    try {
      setError(save((all) => all.map((o) => (o.id === order.id ? change(o) : o))) ? null : texts.storageFailed);
    } catch (e) {
      setError(e instanceof Error && e.name !== "ZodError" ? e.message : texts.checkFields);
    }
  }

  const custom = order.kind === "custom";
  return (
    <article className="min-w-0 self-start overflow-hidden rounded-xl border border-ink/12 bg-panel">
      <div className="grid md:grid-cols-[minmax(0,.7fr)_minmax(0,1fr)]">
        <ShopPicture order={order} className="h-72 w-full md:h-full" />
        <div className="min-w-0 p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="eyebrow text-accent">
              {t.kind[order.kind]} {order.id}
            </p>
            <ShopStatusLabel status={order.status} />
          </div>
          <h2 className="mt-2 text-3xl font-semibold tracking-[-.05em]">{order.item.name}</h2>
          <p className="mb-6 mt-2 break-words text-sm text-muted">
            {order.customer.name}, {order.customer.email}
          </p>
          <ShopOrderDetails order={order} />
          <Link href={`/request?id=${order.id}`} className="mt-3 inline-block py-2 text-sm font-semibold underline underline-offset-4">
            {texts.openCustomer}
          </Link>
        </div>
      </div>
      {order.status === "new" && (
        <div className="border-t border-ink/12 p-5 sm:p-7">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
            <label className="block text-sm font-medium">
              {custom ? t.offerText : t.explain}
              <textarea rows={2} value={text} maxLength={MAX_TEXT} onChange={(e) => setText(e.target.value)} className={`${fieldClass} font-normal`} />
            </label>
            {custom && (
              <label className="block text-sm font-medium">
                {t.offerPrice}
                <input type="number" min={0} max={1000000} step={1} value={price} onChange={(e) => setPrice(e.target.value)} className={`${fieldClass} font-normal`} />
              </label>
            )}
          </div>
          <p className="mt-2 text-xs text-muted">{t.declineHint}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {custom ? (
              <Button kind="main" disabled={!text.trim() || !price} onClick={() => run((o) => offerChange(o, text, Number(price)))}>
                {t.offer} <Icon name="arrow" />
              </Button>
            ) : (
              <Button kind="main" onClick={() => run(confirmOrder)}>
                {t.confirm} <Icon name="check" />
              </Button>
            )}
            <Button disabled={!text.trim()} onClick={() => run((o) => declineOrder(o, text))}>
              {t.declineButton}
            </Button>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-sm text-[#b3261e]">
              {error}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
