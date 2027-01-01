"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { texts } from "@/brands";
import { MAX_TEXT, OrderError } from "@/lib/orders";
import type { ShopItem } from "@/lib/shop";
import { createShopOrder, ideaIds, type Idea, type ShopOrder } from "@/lib/shop-orders";
import { useShopOrders } from "@/lib/shop-store";
import { Button, fieldClass, Icon, linkClass } from "./ui";

const t = texts.shop;

export function ShopForm({ item }: { item: ShopItem }) {
  const router = useRouter();
  const save = useShopOrders((s) => s.save);
  const [kind, setKind] = useState<ShopOrder["kind"]>("order");
  const [ideas, setIdeas] = useState<Idea[]>([]);
  const [error, setError] = useState<string | null>(null);
  const custom = kind === "custom";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const field = (name: string) => String(data.get(name) ?? "");
    let id = "";
    try {
      const saved = save((orders) => {
        const order = createShopOrder(
          orders,
          item,
          { name: field("name"), email: field("email") },
          { kind, owned: data.has("owned"), ideas, text: field("text") },
        );
        id = order.id;
        return [...orders, order];
      });
      if (!saved) return setError(texts.storageFailed);
    } catch (e) {
      return setError(e instanceof OrderError ? t.needIdea : texts.checkFields);
    }
    router.push(`/request?id=${id}`);
  }

  return (
    <div className="mt-6">
      <div role="group" aria-label={t.tabsLabel} className="grid grid-cols-2 gap-1 rounded-full bg-page p-1">
        {(["order", "custom"] as const).map((id) => (
          <button
            key={id}
            type="button"
            aria-pressed={kind === id}
            onClick={() => {
              setKind(id);
              setError(null);
            }}
            className="min-h-11 cursor-pointer rounded-full px-2 text-sm font-semibold text-muted aria-pressed:bg-ink aria-pressed:text-panel"
          >
            {id === "order" ? t.order : t.custom}
          </button>
        ))}
      </div>
      {custom && item.product && (
        <div className="mt-4 rounded-xl bg-accent/10 p-5">
          <p className="text-sm leading-relaxed">{t.customStudio}</p>
          <Link href={`/design?watch=${item.product}`} className={`${linkClass.main} mt-4`}>
            {t.ownAction} <Icon name="arrow" />
          </Link>
        </div>
      )}
      <form onSubmit={submit} onInput={() => setError(null)} className="mt-4 rounded-xl border border-ink/15 p-5">
        <p className="text-sm leading-relaxed text-muted">{!custom ? t.orderLine : item.product ? t.orAsk : t.customLine}</p>
        {custom && (
          <>
            <div role="group" aria-label={t.ideasLabel} className="mt-4 flex flex-wrap gap-2">
              {ideaIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={ideas.includes(id)}
                  onClick={() => {
                    setIdeas(ideas.includes(id) ? ideas.filter((i) => i !== id) : [...ideas, id]);
                    setError(null);
                  }}
                  className="min-h-11 cursor-pointer rounded-full border border-ink/25 px-4 text-sm hover:bg-page aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:font-semibold aria-pressed:text-accent"
                >
                  {t.ideas[id]}
                </button>
              ))}
            </div>
            <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 text-sm">
              <input type="checkbox" name="owned" className="size-5 accent-accent" /> {t.owned}
            </label>
          </>
        )}
        <label className="mt-3 block text-sm font-medium">
          {custom ? t.describe : t.message}
          <textarea name="text" rows={custom ? 3 : 2} maxLength={MAX_TEXT} placeholder={custom ? t.describeHint : undefined} className={`${fieldClass} font-normal`} />
        </label>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <label className="block text-sm font-medium">
            {texts.name}
            <input name="name" required maxLength={80} autoComplete="name" className={`${fieldClass} font-normal`} />
          </label>
          <label className="block text-sm font-medium">
            {texts.email}
            <input name="email" type="email" required maxLength={200} autoComplete="email" className={`${fieldClass} font-normal`} />
          </label>
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-[#b3261e]">
            {error}
          </p>
        )}
        <Button kind="main" type="submit" className="mt-4">
          {custom ? t.sendCustom : t.sendOrder} <Icon name="arrow" />
        </Button>
        <p className="mt-3 text-xs leading-relaxed text-muted">{texts.sendHint}</p>
        {custom && !item.product && <p className="mt-2 text-xs leading-relaxed text-muted">{t.customNote}</p>}
      </form>
      {custom && !item.product && (
        <Link href="/design" className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">
          {t.studio} <Icon name="arrow" size={15} />
        </Link>
      )}
    </div>
  );
}
