import type { Product, Option, Part, Role } from "./brand";
import { selectedOption, type Build } from "./build";

export type Result = "possible" | "needs_master" | "impossible";
type Level = "impossible" | "needs_master" | "warning";
export type RuleId =
  | "movementDiameter"
  | "stackHeight"
  | "dialDiameter"
  | "handLength"
  | "dateWindow"
  | "strapWidth"
  | "leatherWater"
  | "tightFit"
  | "missingSize";

export type Finding = {
  rule: RuleId;
  level: Level;
  partIds: string[];
  /** Numbers and names for the explanation. */
  values: Record<string, string | number>;
};
export type Check = { result: Result; findings: Finding[] };

export const HANDS_HEIGHT_MM = 1.9;
export const GLASS_CLEARANCE_MM = 0.3;
export const HAND_MARGIN_MM = 1;
export const TIGHT_FIT_MM = 0.1;
export const DIAL_TOLERANCE_MM = 0.05;

/** Sizes are compared in hundredths of a millimetre, so 0.1 + 0.2 cannot decide a watch. */
const round = (n: number) => Math.round(n * 100) / 100;

/** The only place that decides whether a watch can be made. */
export function checkBuild(product: Product, build: Build): Check {
  const part = (role: Role) => product.parts.find((p) => p.role === role)!;
  const pick = (role: Role): Option => selectedOption(part(role), build);
  const ids = (...list: Role[]) => list.map((role) => part(role).id);

  const watchCase = pick("case");
  const movement = pick("movement");
  const dial = pick("dial");
  const hands = pick("hands");
  const strap = pick("strap");
  const findings: Finding[] = [];
  const add = (rule: RuleId, level: Level, partIds: string[], values: Finding["values"]) =>
    findings.push({ rule, level, partIds, values });

  const missing = new Set<Role>();
  /** Runs a rule only when every size it needs is in the catalogue. */
  function rule<T extends Partial<Record<Role, unknown>>>(sizes: T, run: (s: { [K in keyof T]: NonNullable<T[K]> }) => void) {
    const absent = (Object.keys(sizes) as Role[]).filter((role) => sizes[role] === undefined);
    if (absent.length) absent.forEach((role) => missing.add(role));
    else run(sizes as never);
  }

  rule({ case: watchCase.spec.movementSeatMm, movement: movement.spec.diameterMm }, (s) => {
    if (round(s.movement) > round(s.case))
      add("movementDiameter", "impossible", ids("movement", "case"), { movement: movement.label, needs: s.movement, has: s.case });
  });

  rule({ case: watchCase.spec.innerHeightMm, movement: movement.spec.heightMm, dial: dial.spec.thicknessMm }, (s) => {
    const needs = round(s.movement + s.dial + HANDS_HEIGHT_MM + GLASS_CLEARANCE_MM);
    const spare = round(s.case - needs);
    const values = { movement: movement.label, case: watchCase.label, needs, has: s.case };
    if (spare < 0) add("stackHeight", "impossible", ids("movement", "case"), values);
    else if (spare < TIGHT_FIT_MM) add("tightFit", "needs_master", ids("movement", "case"), { spare });
  });

  // Without the dial's thickness the watchmaker decides, unless the watch is too tall even with no dial.
  if (dial.spec.thicknessMm === undefined && watchCase.spec.innerHeightMm !== undefined && movement.spec.heightMm !== undefined) {
    const needs = round(movement.spec.heightMm + HANDS_HEIGHT_MM + GLASS_CLEARANCE_MM);
    const has = watchCase.spec.innerHeightMm;
    if (needs > round(has))
      add("stackHeight", "impossible", ids("movement", "case"), { movement: movement.label, case: watchCase.label, needs, has });
  }

  rule({ case: watchCase.spec.dialSeatMm, dial: dial.spec.diametersMm }, (s) => {
    if (!s.dial.some((d) => round(Math.abs(d - s.case)) <= DIAL_TOLERANCE_MM))
      add("dialDiameter", "impossible", ids("dial", "case"), { dial: dial.label, case: watchCase.label, needs: s.case });
  });

  // The dial that fits has the diameter of the seat, so the seat sets the room for the hands.
  rule({ case: watchCase.spec.dialSeatMm, hands: hands.spec.minuteHandMm }, (s) => {
    const room = round(s.case / 2 - HAND_MARGIN_MM);
    const spare = round(room - s.hands);
    if (spare < 0)
      add("handLength", "impossible", ids("hands", "case"), { needs: s.hands, has: room, case: watchCase.label });
    else if (spare < TIGHT_FIT_MM) add("tightFit", "needs_master", ids("hands", "case"), { spare });
  });

  rule({ dial: dial.spec.hasDate, movement: movement.spec.hasDate }, (s) => {
    if (s.dial && !s.movement)
      add("dateWindow", "impossible", ids("dial", "movement"), { dial: dial.label, movement: movement.label });
  });

  rule({ case: watchCase.spec.lugWidthMm, strap: strap.spec.widthsMm }, (s) => {
    if (!s.strap.some((w) => round(w) === round(s.case)))
      add("strapWidth", "impossible", ids("strap", "case"), { strap: strap.label, case: watchCase.label, needs: s.case, has: s.strap.join(", ") });
  });

  rule({ case: watchCase.spec.waterResistanceM, strap: strap.spec.avoidWater }, (s) => {
    if (s.strap && s.case >= 100) add("leatherWater", "warning", ids("strap"), { strap: strap.label, depth: s.case });
  });

  for (const role of missing) add("missingSize", "needs_master", ids(role), { option: pick(role).label });

  const has = (level: Level) => findings.some((f) => f.level === level);
  return { result: has("impossible") ? "impossible" : has("needs_master") ? "needs_master" : "possible", findings };
}

/** One click that makes the whole watch possible, and what it changes. */
export type Fix = { changes: Build; label: string };

/**
 * Smallest set of further swaps that makes the watch possible, in at most `left` parts.
 * `parts` never holds a part the customer or this fix has settled.
 */
function complete(product: Product, build: Build, parts: Part[], left: number): Build | null {
  let fallback: Build | null = null;
  const search = (from: number, changes: Build, depth: number): Build | null => {
    if (depth === 0) {
      const { result } = checkBuild(product, { ...build, ...changes });
      if (result === "possible") return changes;
      if (result === "needs_master") fallback ??= changes;
      return null;
    }
    for (let i = from; i < parts.length; i++)
      for (const option of parts[i]!.options) {
        if (option.id === selectedOption(parts[i]!, build).id) continue;
        const found = search(i + 1, { ...changes, [parts[i]!.id]: option.id }, depth - 1);
        if (found) return found;
      }
    return null;
  };
  for (let depth = 0; depth <= left; depth++) {
    const found = search(0, {}, depth);
    if (found) return found;
  }
  // Only parts without full sizes are left, so the watchmaker would have to check them.
  return fallback;
}

/** Ways out of a problem, fewest changes first. Each one leaves a watch with no problems at all. */
export function fixesFor(product: Product, build: Build, finding: Finding): Fix[] {
  const others = product.parts.filter((p) => p.role && !finding.partIds.includes(p.id));
  const fixes: Fix[] = [];
  for (const partId of finding.partIds) {
    const part = product.parts.find((p) => p.id === partId)!;
    for (const option of part.options) {
      if (option.id === selectedOption(part, build).id) continue;
      const swap = { [partId]: option.id };
      const extra = complete(product, { ...build, ...swap }, others, 3);
      if (!extra) continue;
      const changes: Build = { ...swap, ...extra };
      const label = Object.keys(changes)
        .map((id) => product.parts.find((p) => p.id === id)!)
        .map((p) => `${p.label}: ${selectedOption(p, changes).label}`)
        .join(" + ");
      fixes.push({ changes, label });
    }
  }
  return fixes.sort((a, b) => Object.keys(a.changes).length - Object.keys(b.changes).length);
}

/** True when choosing this option would add a conflict the watch does not have yet. */
export function wouldConflict(product: Product, build: Build, partId: string, optionId: string): boolean {
  return checkBuild(product, { ...build, [partId]: optionId }).findings.some(
    (f) => f.level === "impossible" && f.partIds.includes(partId),
  );
}
