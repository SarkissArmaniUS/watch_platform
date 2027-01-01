"use client";

import { useEffect, useRef } from "react";
import { texts } from "@/brands";
import type { Part } from "@/lib/brand";
import { selectedOption } from "@/lib/build";
import { wouldConflict } from "@/lib/rules";
import { useWatch } from "@/lib/store";
import { Icon } from "./ui";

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
    <fieldset ref={ref} data-active={active} className="mt-5 min-w-0 scroll-mb-28 scroll-mt-[calc(42svh+84px)] md:scroll-mt-24">
      <legend className="text-lg font-semibold tracking-tight">{part.label}</legend>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {part.options.map((option) => {
          const conflict = part.role !== undefined && wouldConflict(product, build, part.id, option.id);
          const on = chosen.id === option.id;
          return (
            <label key={option.id} className="relative min-w-0 cursor-pointer">
              <input
                type="radio"
                name={part.id}
                value={option.id}
                aria-label={conflict ? `${option.label}. ${texts.doesNotFit}` : option.label}
                checked={on}
                onChange={() => choose({ [part.id]: option.id }, part.id)}
                className="peer absolute inset-0 cursor-pointer opacity-0"
              />
              <span
                aria-hidden
                className="pointer-events-none flex h-full min-h-13 items-center gap-2.5 rounded-lg border border-ink/20 px-2.5 py-2 text-sm peer-checked:border-accent peer-checked:bg-accent/10 peer-checked:font-semibold peer-checked:text-accent peer-hover:not-peer-checked:bg-page peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent"
              >
                {option.look && <span style={{ backgroundColor: option.look.color }} className="size-5 shrink-0 rounded-full border border-black/25" />}
                <span className="min-w-0 flex-1 hyphens-auto break-words">
                  {option.label}
                  {conflict && <span className="block text-xs font-normal text-[#b3261e]">{texts.doesNotFit}</span>}
                </span>
                {on && <Icon name="check" size={14} />}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
