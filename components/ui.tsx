import type { ButtonHTMLAttributes, ReactNode } from "react";
import { texts } from "@/brands";
import type { OrderStatus } from "@/lib/orders";
import type { Result } from "@/lib/rules";

const icons = {
  menu: <path d="M3 8h18M3 16h18" />,
  close: <path d="m5 5 14 14M19 5 5 19" />,
  arrow: <path d="M3.5 12h16m-6-6 6 6-6 6" />,
  diagonal: <path d="M6 18 18 6M7 6h11v11" />,
  plus: <path d="M12 4v16M4 12h16" />,
  chevron: <path d="m6 9 6 6 6-6" />,
  check: <path d="m4 12 5 5L20 6" />,
  watch: <><circle cx="12" cy="12" r="6" /><path d="m8 7 1-5h6l1 5m-8 10 1 5h6l1-5m-4-8v3l2 1" /></>,
  sliders: <><path d="M3 6h18M3 12h18M3 18h18" /><path strokeWidth="3" d="M8 4v4m8 2v4m-6 2v4" /></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m8.5 12 2.5 2.5 4.5-5" /></>,
} satisfies Record<string, ReactNode>;

export function Icon({ name, size = 18, className = "" }: { name: keyof typeof icons; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      {icons[name]}
    </svg>
  );
}

const kinds = {
  main: "bg-accent text-panel px-5 hover:bg-[color-mix(in_srgb,var(--color-accent),black_30%)]",
  plain: "border border-ink/25 px-5 hover:bg-page",
  text: "underline underline-offset-4",
};

const pill = "inline-flex min-h-12 items-center justify-center gap-3 rounded-3xl py-2.5 text-sm font-semibold transition-colors";
/** A link that looks like a button. */
export const linkClass = { main: `${pill} ${kinds.main}`, plain: `${pill} ${kinds.plain}` };

export function Button({ kind = "plain", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: keyof typeof kinds }) {
  return (
    <button
      type="button"
      {...props}
      className={`${kind === "text" ? "min-h-11 text-sm font-semibold" : pill} cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${kinds[kind]} ${className}`}
    />
  );
}

export const fieldClass = "mt-1 block w-full rounded-lg border border-ink/40 bg-white px-3 py-2.5 text-base text-ink sm:text-sm";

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
  const color = {
    new: "bg-[#e9eef5] text-[#263f63]",
    waiting_customer: "bg-[#f7ebdb] text-[#744b23]",
    waiting_master: "bg-[#e9eef5] text-[#263f63]",
    approved: "bg-[#e5f0e8] text-[#1f5a41]",
    rejected: "bg-ink text-panel",
  }[status];
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{texts.status[status]}</span>;
}
