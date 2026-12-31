import type { ButtonHTMLAttributes } from "react";
import { texts } from "@/brands";
import type { OrderStatus } from "@/lib/orders";
import type { Result } from "@/lib/rules";

const kinds = {
  main: "bg-accent text-panel px-6",
  plain: "border border-ink/25 px-5",
  text: "underline underline-offset-4",
};

export function Button({ kind = "plain", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof kinds }) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 cursor-pointer rounded-3xl text-sm font-medium disabled:cursor-not-allowed disabled:opacity-45 ${kinds[kind]} ${className}`}
    />
  );
}

export const fieldClass = "mt-1 block w-full rounded-lg border border-ink/25 bg-white px-3 py-2.5 text-base text-ink sm:text-sm";

/** Shape and words carry the result, colour only repeats it. */
export function ResultMark({ result, className = "" }: { result: Result; className?: string }) {
  const [color, path] = {
    possible: ["#1c7a4d", "M4.5 8.5l2.4 2.4 4.6-5"],
    needs_master: ["#9a5b00", "M8 4.2v4.6M8 11.4v.2"],
    impossible: ["#b3261e", "M5.2 5.2l5.6 5.6M10.8 5.2l-5.6 5.6"],
  }[result];
  return (
    <svg aria-hidden viewBox="0 0 16 16" className={`size-5 shrink-0 ${className}`}>
      <circle cx="8" cy="8" r="8" fill={color} />
      <path d={path} fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StatusLabel({ status }: { status: OrderStatus }) {
  const strong = status === "approved" ? "bg-accent text-panel" : status === "rejected" ? "bg-ink text-panel" : "bg-page text-ink";
  return <span className={`rounded-full px-3 py-1 text-xs font-medium ${strong}`}>{texts.status[status]}</span>;
}
