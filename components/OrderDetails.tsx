"use client";

import { brand, findProduct, texts } from "@/brands";
import type { Product } from "@/lib/brand";
import { latest, type Order, type Version } from "@/lib/orders";
import { checkBuild } from "@/lib/rules";
import { fill } from "@/lib/texts";
import { Findings } from "./Findings";
import { ResultMark } from "./ui";

const time = (iso: string) =>
  new Date(iso).toLocaleString(brand.language, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export function PartsTable({ version, before }: { version: Version; before?: Version }) {
  return (
    <table className="mt-2 w-full text-left text-sm">
      <thead className="text-muted">
        <tr>
          <th className="py-1.5 pr-3 font-normal">{texts.part}</th>
          <th className="py-1.5 pr-3 font-normal">{texts.choice}</th>
          <th className="py-1.5 font-normal">{texts.article}</th>
        </tr>
      </thead>
      <tbody>
        {version.parts.map((part) => {
          const old = before?.parts.find((p) => p.id === part.id);
          return (
            <tr key={part.id} className="border-t border-ink/10 align-top">
              <td className="py-1.5 pr-3">{part.part}</td>
              <td className="py-1.5 pr-3">
                {old && old.article !== part.article && <del className="mr-2 text-muted">{old.label}</del>}
                {part.label}
              </td>
              <td className="break-all py-1.5 font-mono text-xs leading-5">{part.article}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function CheckSummary({ product, version }: { product: Product; version: Version }) {
  const check = checkBuild(product, version.build);
  return (
    <div>
      <h2 className="font-semibold">{texts.checkTitle}</h2>
      <p className="mt-2 flex items-center gap-2 text-sm font-medium">
        <ResultMark result={check.result} />
        {texts.result[check.result]}
      </p>
      <div className="mt-3">
        {check.findings.length ? (
          <Findings product={product} build={version.build} check={check} />
        ) : (
          <p className="text-sm text-muted">{texts.checkClean}</p>
        )}
      </div>
    </div>
  );
}

export function NoteList({ order }: { order: Order }) {
  if (!order.notes.length) return null;
  return (
    <div>
      <h2 className="font-semibold">{texts.notesTitle}</h2>
      <ol className="mt-2 space-y-2 text-sm">
        {order.notes.map((note, i) => (
          <li key={i} className="flex gap-3">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-accent text-xs font-semibold text-panel">{i + 1}</span>
            <span className="min-w-0 break-words">
              <span className="font-medium">{findProduct(order.product)?.parts.find((p) => p.id === note.partId)?.label}.</span> {note.text}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function History({ order, shown, onShow }: { order: Order; shown: number; onShow: (n: number) => void }) {
  return (
    <div>
      <h2 className="font-semibold">{texts.historyTitle}</h2>
      <ol reversed className="mt-2 text-sm">
        {[...order.versions].reverse().map((v) => (
          <li key={v.n}>
            <button
              type="button"
              aria-current={v.n === shown}
              onClick={() => onShow(v.n)}
              className="-mx-3 flex w-[calc(100%+1.5rem)] cursor-pointer gap-3 rounded-lg px-3 py-2 text-left hover:bg-page/60 aria-[current=true]:bg-page/60"
            >
              <span className="w-5 shrink-0 tabular-nums text-muted">{v.n}</span>
              <span className="min-w-0 flex-1 break-words">
                {texts.by[v.by]} {fill(texts.event[v.event], { detail: v.detail })}
              </span>
              <time dateTime={v.at} className="shrink-0 text-muted">
                {time(v.at)}
              </time>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The version on screen: the newest one, unless an older one was opened. */
export const shownVersion = (order: Order, n: number | null): Version =>
  order.versions.find((v) => v.n === n) ?? latest(order);

export const notePins = (order: Order) =>
  order.notes.flatMap((note, i) => (note.at ? [{ label: String(i + 1), at: note.at }] : []));
