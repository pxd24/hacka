import { describe, expect, it } from "vitest";
import { riskModule } from "../content/modules/risk";
import { weightedScore, xpFor } from "../content/modules";
import { covenantKind, computeKey, generateFigures, isValidCase, type CovenantContent } from "./kinds/covenant";
import { redFlagKind, type RedFlagContent } from "./kinds/redflags";
import { forecastKind, brier, type ForecastContent } from "./kinds/forecast";
import { scoreExplanation } from "./explanation";

const [amlDef, covDef, fcDef] = riskModule.challenges;
const aml = amlDef.content as RedFlagContent;
const cov = covDef.content as CovenantContent;
const fc = fcDef.content as ForecastContent;

const goodAmlExplanation = "Hold and escalate to the MLRO: possible sanctions evasion via a third country, undisclosed beneficial owner and shell indicators.";

describe("AML red flags", () => {
  const allTrue = aml.flags.filter((f) => f.isRedFlag).map((f) => f.id);
  const keyChecks = aml.investigations.filter((i) => i.key).map((i) => i.id);

  it("gives a perfect score for the right flags, checks, decision and a substantive justification", () => {
    const r = redFlagKind.score(aml, { flagged: allTrue, investigated: keyChecks, decision: "escalate" }, goodAmlExplanation);
    expect(r.criterionScores).toEqual({ flags: 100, investigation: 100, decision: 100, explanation: 100 });
    expect(weightedScore(amlDef, r.criterionScores)).toBe(100);
  });

  it("penalises false positives so ticking everything does not pay", () => {
    const everything = aml.flags.map((f) => f.id);
    const r = redFlagKind.score(aml, { flagged: everything, investigated: [], decision: "escalate" }, "");
    expect(r.criterionScores.flags).toBe(75); // 8 true − 0.5 × 4 false = 6/8
    expect(r.items.filter((i) => i.status === "wrong")).toHaveLength(4);
  });

  it("scores approving the payment as zero for the decision", () => {
    const r = redFlagKind.score(aml, { flagged: allTrue, investigated: keyChecks, decision: "approve" }, goodAmlExplanation);
    expect(r.criterionScores.decision).toBe(0);
    expect(weightedScore(amlDef, r.criterionScores)).toBe(70);
  });

  it("shuffles flag order reproducibly by seed", () => {
    const a = redFlagKind.prepare(aml, 42).flags.map((f) => f.id);
    expect(redFlagKind.prepare(aml, 42).flags.map((f) => f.id)).toEqual(a);
    expect([...a].sort()).toEqual(aml.flags.map((f) => f.id).sort());
  });
});

describe("covenant generator", () => {
  it("produces internally consistent cases whose answer key matches the figures", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const f = generateFigures(cov, seed);
      expect(isValidCase(cov, f)).toBe(true);
      const k = computeKey(f);
      expect(k.icr).toBeLessThan(cov.minIcr);       // real breach
      expect(k.reportedIcr).toBeGreaterThanOrEqual(cov.minIcr); // looks compliant on paper
      expect(k.nde).toBeLessThanOrEqual(cov.maxNde);
      expect(k.liquidity).toBeGreaterThanOrEqual(cov.minLiquidity);
    }
  });

  it("is reproducible for the same seed", () => {
    expect(generateFigures(cov, 7)).toEqual(generateFigures(cov, 7));
  });
});

describe("covenant scoring", () => {
  const c = covenantKind.prepare(cov, 123);
  const k = c.key!;
  const perfect = {
    icr: k.icr.toFixed(2).replace(".", ","), // Lithuanian decimal comma accepted
    nde: k.nde.toFixed(2), liquidity: k.liquidity.toFixed(2),
    status: { icr: "breach" as const, nde: "ok" as const, liquidity: "ok" as const },
    adjustmentIssue: true, decision: "waiver",
  };

  it("rewards correct recalculation and the proportionate decision", () => {
    const r = covenantKind.score(c, perfect, "ICR breach after capping the add-back at 5%; leverage and liquidity fine, so request a waiver.");
    expect(r.criterionScores).toEqual({ calculation: 100, assessment: 100, decision: 100, explanation: 100 });
  });

  it("catches an employee who copies the borrower's reported ratio", () => {
    const r = covenantKind.score(c, { ...perfect, icr: k.reportedIcr.toFixed(2), status: { ...perfect.status, icr: "ok" }, adjustmentIssue: false, decision: "compliant" }, "");
    expect(r.criterionScores.calculation).toBe(67);
    expect(r.criterionScores.assessment).toBe(50);
    expect(r.criterionScores.decision).toBe(0);
  });

  it("validates that every field is filled before submission", () => {
    expect(covenantKind.validate(c, covenantKind.initialAnswer(c))).not.toBeNull();
    expect(covenantKind.validate(c, perfect)).toBeNull();
  });
});

describe("forecasting", () => {
  const truthful = Object.fromEntries(fc.questions.map((q) => [q.id, q.outcome ? 90 : 10]));
  const fifty = Object.fromEntries(fc.questions.map((q) => [q.id, 50]));
  const reckless = Object.fromEntries(fc.questions.map((q, i) => [q.id, i === 0 ? (q.outcome ? 1 : 99) : q.outcome ? 99 : 1]));

  it("uses the Brier score: 50% everywhere is 0.25", () => {
    expect(brier(fc.questions, fifty)).toBeCloseTo(0.25);
  });

  it("rewards calibrated forecasts over a no-information baseline", () => {
    const good = forecastKind.score(fc, { p: truthful }, "");
    const base = forecastKind.score(fc, { p: fifty }, "");
    expect(good.criterionScores.calibration).toBeGreaterThan(base.criterionScores.calibration);
    expect(base.criterionScores.calibration).toBe(0);
  });

  it("does not reward extreme bets: one confident miss costs more than it gains", () => {
    const r = forecastKind.score(fc, { p: reckless }, "");
    const g = forecastKind.score(fc, { p: truthful }, "");
    expect(weightedScore(fcDef, r.criterionScores)).toBeLessThan(weightedScore(fcDef, g.criterionScores));
    expect(r.criterionScores.risk).toBe(80);
  });
});

describe("explanations and XP", () => {
  it("scores explanations by transparent rules", () => {
    expect(scoreExplanation("too short", aml.concepts).score).toBe(0);
    expect(scoreExplanation("x".repeat(50), aml.concepts).score).toBe(40);
    expect(scoreExplanation("Escalate: sanctions risk and the beneficial owner is hidden in a shell.", aml.concepts).score).toBe(100);
  });

  it("awards XP in proportion to score, never for speed", () => {
    expect(xpFor(amlDef, 100)).toBe(150);
    expect(xpFor(amlDef, 50)).toBe(75);
    expect(xpFor(amlDef, 0)).toBe(0);
  });
});
