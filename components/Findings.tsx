"use client";

import { texts } from "@/brands";
import type { Product } from "@/lib/brand";
import type { Build } from "@/lib/build";
import { fixesFor, type Check, type Fix } from "@/lib/rules";
import { fill } from "@/lib/texts";
import { Button, ResultMark } from "./ui";

/** Explains every problem and offers swaps. The words are fixed, the rules decide. */
export function Findings({ product, build, check, onFix }: { product: Product; build: Build; check: Check; onFix?: (fix: Fix) => void }) {
  return (
    <ul className="space-y-4">
      {check.findings.map((finding) => {
        const fixes = onFix && finding.level === "impossible" ? fixesFor(product, build, finding) : null;
        return (
          <li key={finding.rule + finding.partIds.join()} className="flex gap-3 text-sm leading-relaxed">
            <ResultMark result={finding.level === "impossible" ? "impossible" : "needs_master"} />
            <div>
              <p>{fill(texts.rules[finding.rule], finding.values)}</p>
              {fixes && !fixes.length && <p className="mt-1 text-muted">{texts.noFix}</p>}
              {fixes && fixes.length > 0 && (
                <div role="group" aria-label={texts.fixesLabel} className="mt-2 flex flex-wrap gap-2">
                  {fixes.slice(0, 3).map((fix) => (
                    <Button key={fix.label} className="py-2 text-left" onClick={() => onFix?.(fix)}>
                      {fix.label}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
