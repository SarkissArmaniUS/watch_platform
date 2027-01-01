"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { texts } from "@/brands";
import { answerOffer } from "@/lib/shop-orders";
import { useShopOrders, watchShopOrders } from "@/lib/shop-store";
import { ShopOrderDetails, ShopPicture, ShopStatusLabel } from "./ShopOrderDetails";
import { Button, Icon, linkClass } from "./ui";

const t = texts.shop;

export function ShopOrderPage() {
  const id = useSearchParams().get("id");
  const { orders, save } = useShopOrders();
  const [error, setError] = useState<string | null>(null);
  useEffect(watchShopOrders, []);

  if (!orders) return null;
  const order = orders.find((o) => o.id === id);
  if (!order)
    return (
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-lg flex-1 px-5 py-16 outline-none">
        <p>{t.missing}</p>
        <Link href="/watches" className={`${linkClass.main} mt-6`}>
          {t.back} <Icon name="arrow" />
        </Link>
      </main>
    );

  function answer(accept: boolean) {
    try {
      setError(save((all) => all.map((o) => (o.id === id ? answerOffer(o, accept) : o))) ? null : texts.storageFailed);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <main id="main" tabIndex={-1} className="flex-1 outline-none">
      <div className="site-wrap py-9 sm:py-12">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="eyebrow text-accent">
            {t.kind[order.kind]} {order.id}
          </p>
          <ShopStatusLabel status={order.status} />
          <Link href={`/master?tab=shop&id=${order.id}`} className="py-2 text-sm font-semibold underline underline-offset-4 sm:ml-auto">
            {texts.openMaster}
          </Link>
        </div>
        <h1 className="mt-3 max-w-[20ch] text-4xl font-semibold leading-[1.05] tracking-[-.06em] sm:text-[3.55rem]">{t.headline[order.status]}</h1>
        <div className="mt-7 grid gap-8 md:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-14">
          <ShopPicture order={order} className="aspect-[4/5] max-h-[50svh] w-full rounded-xl md:max-h-none" />
          <div className="min-w-0 max-w-xl">
            <h2 className="mb-5 text-2xl font-semibold tracking-tight">{order.item.name}</h2>
            <ShopOrderDetails order={order} />
            {order.status === "offered" && (
              <div className="mt-5 flex flex-wrap gap-2">
                <Button kind="main" onClick={() => answer(true)}>
                  {t.accept} <Icon name="check" />
                </Button>
                <Button onClick={() => answer(false)}>{t.decline}</Button>
              </div>
            )}
            {error && (
              <p role="alert" className="mt-3 text-sm text-[#b3261e]">
                {error}
              </p>
            )}
            <Link href="/watches" className="mt-6 inline-block py-2 text-sm font-semibold underline underline-offset-4">
              {t.back}
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
