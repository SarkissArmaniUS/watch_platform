import { describe, expect, it } from "vitest";
import { brand, findProduct } from "@/brands";
import type { Product } from "@/lib/brand";
import { defaultBuild, type Build } from "@/lib/build";
import { checkBuild, fixesFor } from "@/lib/rules";

const product = findProduct("chronograph")!;
const base = defaultBuild(product);
const check = (changes: Build) => checkBuild(product, { ...base, ...changes });
const rules = (changes: Build) => check(changes).findings.map((f) => f.rule);

/** Every combination of the parts the rules read. */
function allBuilds(product: Product): Build[] {
  const base = defaultBuild(product);
  return product.parts
    .filter((p) => p.role)
    .reduce<Build[]>((list, p) => list.flatMap((b) => p.options.map((o) => ({ ...b, [p.id]: o.id }))), [base]);
}

describe("examples from docs/01-first-version.md", () => {
  it("40 mm, automatic, long hands: possible", () => {
    expect(check({})).toEqual({ result: "possible", findings: [] });
  });
  it("38 mm, automatic: too tall, offers the slim movement or the 40 mm case", () => {
    const build = { ...base, case: "c38", "hand-length": "short", dial: "plain" };
    const result = checkBuild(product, build);
    expect(result.result).toBe("impossible");
    const finding = result.findings.find((f) => f.rule === "stackHeight")!;
    expect(finding.values).toMatchObject({ needs: 7.2, has: 7 });
    expect(fixesFor(product, build, finding).map((f) => f.changes)).toEqual([{ movement: "slim" }, { case: "c40" }]);
  });
  it("38 mm, slim, short hands: possible", () => {
    expect(check({ case: "c38", movement: "slim", dial: "plain", "hand-length": "short" }).result).toBe("possible");
  });
  it("38 mm, slim, long hands: hands too long, offers the short ones", () => {
    const build = { ...base, case: "c38", movement: "slim", dial: "plain" };
    const finding = checkBuild(product, build).findings.find((f) => f.rule === "handLength")!;
    expect(finding.values).toMatchObject({ needs: 14, has: 13.75 });
    expect(fixesFor(product, build, finding).map((f) => f.changes)).toContainEqual({ "hand-length": "short" });
  });
  it("slim movement with a date dial: impossible, offers a dial without date", () => {
    const build = { ...base, movement: "slim" };
    const finding = checkBuild(product, build).findings.find((f) => f.rule === "dateWindow")!;
    expect(fixesFor(product, build, finding).map((f) => f.changes)).toContainEqual({ dial: "plain" });
  });
});

describe("other rules", () => {
  it("steel bracelet is only 20 mm wide", () => expect(rules({ strap: "bracelet", case: "c38" })).toContain("strapWidth"));
  it("leather with a 100 m case is a warning, not a stop", () => {
    expect(rules({ strap: "leather" })).toEqual(["leatherWater"]);
    expect(check({ strap: "leather" }).result).toBe("possible");
  });
  it("a part without sizes goes to the watchmaker", () => {
    expect(check({ dial: "enamel" })).toMatchObject({ result: "needs_master", findings: [{ rule: "missingSize" }] });
  });

  const withSpec = (partId: string, optionId: string, spec: object) => {
    const copy = structuredClone(product);
    Object.assign(copy.parts.find((p) => p.id === partId)!.options.find((o) => o.id === optionId)!.spec, spec);
    return checkBuild(copy, base);
  };
  it("a movement wider than the case is impossible", () =>
    expect(withSpec("movement", "auto", { diameterMm: 26.01 }).findings[0]?.rule).toBe("movementDiameter"));
  it("a dial of another size is impossible", () =>
    expect(withSpec("dial", "date", { diametersMm: [31.4] }).findings[0]?.rule).toBe("dialDiameter"));
  it("a dial of unknown thickness cannot hide a movement that is too tall anyway", () => {
    const spec = { thicknessMm: undefined };
    expect(withSpec("dial", "date", spec).result).toBe("needs_master");
    const copy = structuredClone(product);
    delete copy.parts.find((p) => p.role === "dial")!.options[0]!.spec.thicknessMm;
    copy.parts.find((p) => p.role === "case")!.options[0]!.spec.innerHeightMm = 6.7;
    expect(checkBuild(copy, base).findings.map((f) => f.rule)).toContain("stackHeight");
  });
  it.each([
    [7.19, "impossible"],
    [7.2, "needs_master"],
    [7.29, "needs_master"],
    [7.3, "possible"],
  ])("inner height %s mm gives %s", (innerHeightMm, result) =>
    expect(withSpec("case", "c40", { innerHeightMm }).result).toBe(result));
});

it("offers the full way to a smaller watch in one click", () => {
  const build = { ...base, case: "c38" };
  const finding = checkBuild(product, build).findings.find((f) => f.rule === "stackHeight")!;
  expect(fixesFor(product, build, finding).map((f) => f.changes)).toEqual([
    { case: "c40" },
    { movement: "slim", dial: "plain", "hand-length": "short" },
  ]);
});

it.each(brand.products)("$name: always offers a way out, and every offer makes the watch possible", (product) => {
  const builds = allBuilds(product);
  expect(checkBuild(product, defaultBuild(product)).result).toBe("possible");
  expect(builds).toHaveLength(72);
  for (const build of builds)
    for (const finding of checkBuild(product, build).findings.filter((f) => f.level === "impossible")) {
      const fixes = fixesFor(product, build, finding);
      expect(fixes.length).toBeGreaterThan(0);
      for (const fix of fixes) expect(checkBuild(product, { ...build, ...fix.changes }).result).not.toBe("impossible");
    }
});
