import { texts } from "@/brands";
import { findItem, money, pictureOf } from "@/lib/shop";
import { total, type ShopOrder, type ShopStatus } from "@/lib/shop-orders";

const t = texts.shop;

export function ShopStatusLabel({ status }: { status: ShopStatus }) {
  const color = {
    new: "bg-[#e9eef5] text-[#263f63]",
    offered: "bg-[#f7ebdb] text-[#744b23]",
    accepted: "bg-[#e5f0e8] text-[#1f5a41]",
    confirmed: "bg-[#e5f0e8] text-[#1f5a41]",
    declined: "bg-ink text-panel",
  }[status];
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{t.status[status]}</span>;
}

export function ShopPicture({ order, className }: { order: ShopOrder; className: string }) {
  const item = findItem(order.item.id);
  return item ? <img src={pictureOf(item)} alt={order.item.name} className={`bg-page object-cover ${className}`} /> : null;
}

/** What was asked, what it costs and what the watchmaker said. */
export function ShopOrderDetails({ order }: { order: ShopOrder }) {
  const rows: [string, string][] = [[t.watch, order.owned ? t.ownedWatch : money(order.item.price)]];
  if (order.reply?.price != null) rows.push([t.work, money(order.reply.price)]);
  if (order.kind === "order" || order.reply?.price != null) rows.push([t.total, money(total(order))]);
  return (
    <div className="space-y-6 text-sm">
      <div>
        <h3 className="font-semibold">{t.wish}</h3>
        {order.ideas.length > 0 && (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {order.ideas.map((id) => (
              <li key={id} className="rounded-full bg-accent/10 px-3 py-1 font-medium text-accent">
                {t.ideas[id]}
              </li>
            ))}
          </ul>
        )}
        {(order.text || !order.ideas.length) && <p className="mt-2 whitespace-pre-line break-words text-muted">{order.text || t.noWish}</p>}
      </div>
      {order.reply?.text && (
        <div>
          <h3 className="font-semibold">{t.reply}</h3>
          <p className="mt-2 whitespace-pre-line break-words">{order.reply.text}</p>
        </div>
      )}
      <dl className="divide-y divide-ink/12 border-y border-ink/12">
        {rows.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 py-2.5 last:font-semibold">
            <dt>{name}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
