"use client";

import { useEffect, useRef } from "react";
import { texts } from "@/brands";
import type { Part } from "@/lib/brand";
import { selectedOption } from "@/lib/build";
import { wouldConflict } from "@/lib/rules";
import { useWatch } from "@/lib/store";

export function PartPicker({ part }: { part: Part }) {
  const ref = useRef<HTMLFieldSetElement>(null);
  const product = useWatch((s) => s.product);
  const build = useWatch((s) => s.build);
  const active = useWatch((s) => s.activePart === part.id);
  const choose = useWatch((s) => s.choose);
  const chosen = selectedOption(part, build);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <fieldset
      ref={ref}
      data-active={active}
      className="-mx-3 scroll-mt-[44svh] scroll-mb-24 rounded-xl px-3 py-3 data-[active=true]:bg-page/60 lg:scroll-mt-4"
    >
      <legend className="sr-only">{part.label}</legend>
      <div aria-hidden className="flex items-baseline justify-between gap-4 text-sm">
        <span className="font-medium">{part.label}</span>
        <span className="text-muted">{chosen.look ? chosen.label : ""}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {part.options.map((option) => {
          const conflict = part.role !== undefined && wouldConflict(product, build, part.id, option.id);
          const input = (
            <input
              type="radio"
              name={part.id}
              value={option.id}
              aria-label={conflict ? `${option.label}. ${texts.doesNotFit}` : option.label}
              checked={chosen.id === option.id}
              onChange={() => choose({ [part.id]: option.id }, part.id)}
              className="peer absolute inset-0 cursor-pointer opacity-0"
            />
          );
          return option.look ? (
            <label key={option.id} title={option.label} className="relative size-11 cursor-pointer">
              {input}
              <span
                aria-hidden
                style={{ backgroundColor: option.look.color }}
                className="pointer-events-none absolute inset-1 rounded-full ring-1 ring-ink/25 peer-checked:ring-2 peer-checked:ring-ink peer-checked:ring-offset-3 peer-checked:ring-offset-panel peer-focus-visible:outline-2 peer-focus-visible:outline-offset-6 peer-focus-visible:outline-accent"
              />
            </label>
          ) : (
            <label key={option.id} className="relative cursor-pointer">
              {input}
              <span
                aria-hidden
                className="pointer-events-none flex min-h-11 flex-col justify-center rounded-lg px-4 py-1.5 text-sm ring-1 ring-ink/25 peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-accent"
              >
                {option.label}
                {conflict && <span className="text-xs text-[#b3261e]">{texts.doesNotFit}</span>}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
