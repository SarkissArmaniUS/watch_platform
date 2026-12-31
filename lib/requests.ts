import type { Product, Option, Part } from "./brand";
import { activeParts, type Build } from "./build";
import { checkBuild, type Check, type Result } from "./rules";

export const MAX_REQUEST = 300;

export type RequestAnswer = {
  text: string;
  answer: Result;
  /** Catalogue choices the words stand for. Empty when the watchmaker has to read them. */
  changes: Build;
  check: Check | null;
};

const words = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const FILLER = new Set(
  "a an the i we you my me it is to of for in on please want would like could can have make with and set use give d be colour color coloured colored finish style version".split(" "),
);

/** "Navy strap and an engraving" -> ["Navy strap", "an engraving"] */
export const splitRequest = (text: string): string[] =>
  text
    .slice(0, MAX_REQUEST)
    .split(/[\n,;.!?]+|\s(?:and|plus|also)\s/i)
    .map((item) => item.trim())
    .filter((item) => words(item) !== "");

/** Removes a phrase from " padded text " when it stands there as whole words. */
function take(text: string, phrase: string): string | null {
  const needle = ` ${words(phrase)} `;
  return text.includes(needle) ? text.replaceAll(needle, " ") : null;
}

function firstPhrase(text: string, phrases: string[]): string | null {
  for (const phrase of [...phrases].sort((a, b) => b.length - a.length)) {
    const rest = take(text, phrase);
    if (rest !== null) return rest;
  }
  return null;
}

/** Options named in the text. "Rose gold" names rose, not rose and gold. */
function namedOptions(part: Part, whole: string): Option[] {
  const hits = part.options.flatMap((option) => {
    const phrase = [option.label, ...option.keywords]
      .map(words)
      .filter((p) => whole.includes(` ${p} `))
      .sort((a, b) => b.length - a.length)[0];
    return phrase === undefined ? [] : [{ option, phrase }];
  });
  return hits
    .filter((h) => !hits.some((other) => other !== h && ` ${other.phrase} `.includes(` ${h.phrase} `)))
    .map((h) => h.option);
}

/**
 * Turns words into catalogue choices without an AI model. It is strict on purpose: when any word
 * is left unexplained, the request goes to the watchmaker instead of being guessed.
 */
function toChanges(product: Product, item: string): Build {
  const whole = ` ${words(item)} `;
  const changes: Build = {};
  let rest = whole;
  for (const part of product.parts) {
    if (firstPhrase(whole, [part.label, ...part.keywords]) === null) continue;
    const found = namedOptions(part, whole);
    if (found.length !== 1) continue;
    changes[part.id] = found[0]!.id;
    for (const phrase of [found[0]!.label, ...found[0]!.keywords, part.label, ...part.keywords].sort((a, b) => b.length - a.length))
      rest = take(rest, phrase) ?? rest;
  }
  const unexplained = rest.trim().split(" ").filter((w) => w !== "" && !FILLER.has(w));
  return unexplained.length ? {} : changes;
}

export function answerRequest(product: Product, build: Build, text: string): RequestAnswer[] {
  return splitRequest(text).map((item) => {
    const changes = toChanges(product, item);
    if (!Object.keys(changes).length) return { text: item, answer: "needs_master", changes, check: null };
    const next = { ...build, ...changes };
    const active = new Set(activeParts(product, next).map((p) => p.id));
    if (Object.keys(changes).some((id) => !active.has(id))) return { text: item, answer: "needs_master", changes: {}, check: null };
    const check = checkBuild(product, next);
    return { text: item, answer: check.result, changes, check };
  });
}
