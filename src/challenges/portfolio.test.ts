import { describe, expect, it } from "vitest";
import { investmentModule } from "../content/modules/investment";
import { weightedScore } from "../content/modules";
import { breaches, distance, driftedWeights, portfolioKind, portfolioReturn, type PortfolioAnswer, type PortfolioContent } from "./kinds/portfolio";

const def = investmentModule.challenges.find((c) => c.kind === "portfolio")!;
const content = def.content as PortfolioContent;
const sum = (w: Record<string, number>) => Object.values(w).reduce((s, v) => s + v, 0);

const good = (c: PortfolioContent, initial = c.strategic): PortfolioAnswer => ({
  stage: 2, initial,
  value: (c.startValue * (1 + portfolioReturn(initial, c.assets) / 100)).toFixed(2),
  insight: c.insight.options.find((o) => o.correct)!.id,
  decision: "process",
  rebalanced: { ...c.strategic },
});
const explanation = "2022 inflation drove rate rises so bonds and equities fell together; rebalance per the mandate, long-term horizon.";

describe("portfolio maths", () => {
  it("computes the strategic benchmark return for 2022 at about −13%", () => {
    expect(portfolioReturn(content.strategic, content.assets)).toBeCloseTo(-12.98, 2);
  });

  it("drifts weights after returns and keeps them summing to 100", () => {
    const d = driftedWeights(content.strategic, content.assets);
    expect(sum(d)).toBe(100);
    expect(d.bonds).toBeLessThan(40); // bonds fell most
    expect(d.gold).toBeGreaterThan(5); // gold rose
  });

  it("detects mandate breaches and distance from target", () => {
    expect(breaches({ equity: 70, bonds: 20, gold: 5, cash: 5 }, content).map((a) => a.id)).toEqual(["equity", "bonds"]);
    expect(distance({ equity: 40, bonds: 40, gold: 5, cash: 15 }, content.strategic)).toBe(10);
  });
});

describe("portfolio scoring", () => {
  const c = portfolioKind.prepare(content, 1);

  it("scores a disciplined answer at 100 regardless of the return achieved", () => {
    const strategic = portfolioKind.score(c, good(c), explanation);
    const tilted = portfolioKind.score(c, good(c, { equity: 60, bonds: 30, gold: 5, cash: 5 }), explanation);
    expect(weightedScore(def, strategic.criterionScores)).toBe(100);
    expect(weightedScore(def, tilted.criterionScores)).toBe(100);
  });

  it("penalises going to cash and breaching the mandate", () => {
    const a = { ...good(c), decision: "comply", rebalanced: { equity: 0, bonds: 0, gold: 0, cash: 100 } };
    const r = portfolioKind.score(c, a, explanation);
    expect(r.criterionScores.decision).toBe(0);
    expect(r.criterionScores.rebalance).toBe(0);
    expect(r.criterionScores.compliance).toBe(50); // initial fine, rebalanced breaches every limit → 0
  });

  it("marks a wrong valuation and leaves the rest untouched", () => {
    const r = portfolioKind.score(c, { ...good(c), value: "100" }, explanation);
    expect(r.criterionScores.calculation).toBe(0);
    expect(r.criterionScores.compliance).toBe(100);
  });

  it("will not submit before the allocation is locked or when weights do not total 100", () => {
    expect(portfolioKind.validate(c, portfolioKind.initialAnswer(c))).not.toBeNull();
    expect(portfolioKind.validate(c, { ...good(c), rebalanced: { equity: 50, bonds: 40, gold: 5, cash: 10 } })).not.toBeNull();
    expect(portfolioKind.validate(c, good(c))).toBeNull();
  });

  it("shows the return but labels it as not scored", () => {
    const r = portfolioKind.score(c, good(c), explanation);
    expect(r.metrics?.[0].label.en).toContain("not scored");
  });
});
