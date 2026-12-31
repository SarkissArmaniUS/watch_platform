"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { brand, findProduct, texts } from "@/brands";
import { buildQuery } from "@/lib/build";
import { useOrders, watchOrders } from "@/lib/order-store";
import { answerProposal, latest, type Order } from "@/lib/orders";
import { CheckSummary, History, NoteList, notePins, PartsTable, shownVersion } from "./OrderDetails";
import { Button, ResultMark, StatusLabel } from "./ui";
import { WatchStage } from "./WatchStage";

function headline(order: Order): string {
  if (order.status === "approved") return texts.customerApproved;
  if (order.status === "rejected") return texts.customerRejected;
  if (order.status === "waiting_customer") return order.proposal ? texts.proposalTitle : texts.customerReturned;
  return texts.customerPending;
}

export function OrderPage() {
  const id = useSearchParams().get("id");
  const { orders, save } = useOrders();
  const [old, setOld] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(watchOrders, []);

  if (!orders) return null;
  const order = orders.find((o) => o.id === id);
  const product = findProduct(order?.product ?? null);
  if (!order || !product)
    return (
      <main className="mx-auto max-w-lg p-8">
        <p>{texts.orderMissing}</p>
        <Link href="/" className="mt-4 inline-block underline underline-offset-4">
          {texts.toConfigurator}
        </Link>
      </main>
    );

  const now = latest(order);
  const shown = shownVersion(order, old);
  const { proposal } = order;
  const offered = proposal && { ...now.build, [proposal.partId]: proposal.optionId };
  const offeredPart = proposal && product.parts.find((p) => p.id === proposal.partId);
  const optionLabel = (optionId: string | undefined) => offeredPart?.options.find((o) => o.id === optionId)?.label;
  const reply = [...order.versions].reverse().find((v) => v.event === "returned" || v.event === "rejected");
  const showReply = reply && (order.status === "rejected" || (order.status === "waiting_customer" && !proposal));

  function answer(accept: boolean) {
    try {
      const saved = save((all) => all.map((o) => (o.id === id ? answerProposal(product!, o, accept) : o)));
      setError(saved ? null : texts.storageFailed);
      setOld(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  const stage = "relative h-[34svh] min-h-64 overflow-hidden rounded-2xl bg-page lg:h-[52svh]";
  return (
    <main className="min-h-dvh bg-panel px-5 py-6 lg:px-10 lg:py-8">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Link href="/" className="text-lg font-semibold">
          {brand.name}
        </Link>
        <span className="tabular-nums">
          {texts.order} {order.id}
        </span>
        <StatusLabel status={order.status} />
        <Link href={`/master?id=${order.id}`} className="py-1 text-sm underline underline-offset-4 sm:ml-auto">
          {texts.openMaster}
        </Link>
      </header>

      <h1 className="mt-6 text-2xl font-semibold lg:text-3xl">{headline(order)}</h1>
      {showReply && <p className="mt-2 max-w-prose break-words">{reply.detail}</p>}

      {offered ? (
        <section className="mt-5">
          {proposal.text && <p className="max-w-prose break-words">{proposal.text}</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {(
              [
                [texts.now, now.build],
                [texts.offered, offered],
              ] as const
            ).map(([title, build]) => (
              <figure key={title}>
                <div className={stage}>
                  <WatchStage product={product} build={build} />
                </div>
                <figcaption className="mt-2 text-sm">
                  <span className="text-muted">{title}</span> {offeredPart?.label}: {optionLabel(build[proposal.partId])}
                </figcaption>
              </figure>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4">
            <Button kind="main" onClick={() => answer(true)}>
              {texts.accept}
            </Button>
            <Button onClick={() => answer(false)}>{texts.decline}</Button>
          </div>
        </section>
      ) : (
        <div className={`mt-5 ${stage}`}>
          <WatchStage product={product} build={shown.build} pins={notePins(order)} />
        </div>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-[#b3261e]">
          {error}
        </p>
      )}
      {order.status !== "rejected" && !offered && (
        <Link
          href={`/?watch=${product.id}&${buildQuery(product, now.build)}&order=${order.id}`}
          className="mt-5 inline-flex min-h-11 items-center rounded-full border border-ink/25 px-5 text-sm font-medium"
        >
          {texts.change}
        </Link>
      )}

      <div className="mt-10 grid gap-10 lg:grid-cols-3">
        <section>
          <h2 className="font-semibold">{texts.partsTitle}</h2>
          <PartsTable version={shown} before={order.versions[shown.n - 2]} />
        </section>
        <section className="space-y-8">
          <CheckSummary product={product} version={shown} />
          <NoteList order={order} />
          {order.requests.length > 0 && (
            <div>
              <h2 className="font-semibold">{texts.requestsTitle}</h2>
              <ul className="mt-2 space-y-3 text-sm">
                {order.requests.map((request, i) => (
                  <li key={i} className="flex gap-3">
                    <ResultMark result={!request.reply ? "needs_master" : request.reply.yes ? "possible" : "impossible"} />
                    <span className="min-w-0 break-words">
                      “{request.text}” {request.reply ? (request.reply.yes ? texts.requestYes : texts.requestNo) : texts.answer.needs_master}
                      {request.reply?.text ? `. ${request.reply.text}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
        <section>
          <History order={order} shown={shown.n} onShow={setOld} />
        </section>
      </div>
    </main>
  );
}
