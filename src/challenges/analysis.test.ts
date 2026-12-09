import { describe, expect, it } from "vitest";
import { allChallenges, weightedScore } from "../content/modules";
import { analysisKind, generateAnalysisFigures, parseNumber, type AnalysisContent } from "./kinds/analysis";

const perfectAnswer = (c: AnalysisContent, decision: string) => {
  const f = c.figures!;
  return {
    values: Object.fromEntries(c.metrics.map((m) => [m.id, m.compute(f).toFixed(m.dp)])),
    findings: c.findings.filter((x) => x.holds(f)).map((x) => x.id),
    decision,
  };
};

const bestDecision = (c: AnalysisContent) => c.decisions.reduce((m, d) => (d.score > m.score ? d : m)).id;

describe.each(allChallenges.filter((ch) => ch.kind === "analysis").map((ch) => [ch.id, ch] as const))("%s", (_id, def) => {
  const content = def.content as AnalysisContent;

  it("generates valid cases for many seeds, each with at least one supported and one unsupported statement", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const f = generateAnalysisFigures(content, seed);
      expect(content.valid(f)).toBe(true);
      const holds = content.findings.map((x) => x.holds(f));
      expect(holds).toContain(true);
      expect(holds).toContain(false);
      for (const m of content.metrics) expect(Number.isFinite(m.compute(f))).toBe(true);
    }
  });

  it("is reproducible per seed and varies between seeds", () => {
    expect(generateAnalysisFigures(content, 11)).toEqual(generateAnalysisFigures(content, 11));
    expect(generateAnalysisFigures(content, 11)).not.toEqual(generateAnalysisFigures(content, 12));
  });

  it("scores a fully correct answer at 100", () => {
    const c = analysisKind.prepare(content, 99);
    const r = analysisKind.score(c, perfectAnswer(c, bestDecision(c)), "x".repeat(10) + " " + c.concepts.map((k) => k.stems[0]).join(", "));
    expect(r.criterionScores).toEqual({ calculation: 100, analysis: 100, decision: 100, explanation: 100 });
    expect(weightedScore(def, r.criterionScores)).toBe(100);
  });

  it("marks wrong numbers and penalises unsupported statements", () => {
    const c = analysisKind.prepare(content, 5);
    const a = perfectAnswer(c, bestDecision(c));
    const first = c.metrics[0];
    a.values[first.id] = String(first.compute(c.figures!) + first.tol * 5 + 1);
    a.findings = c.findings.map((x) => x.id); // tick everything
    const r = analysisKind.score(c, a, "");
    expect(r.criterionScores.calculation).toBe(Math.round(((c.metrics.length - 1) / c.metrics.length) * 100));
    expect(r.criterionScores.analysis).toBeLessThan(100);
    expect(r.items.find((i) => i.id === first.id)?.status).toBe("wrong");
  });

  it("refuses to submit with empty calculations", () => {
    const c = analysisKind.prepare(content, 3);
    expect(analysisKind.validate(c, analysisKind.initialAnswer(c))).not.toBeNull();
    expect(analysisKind.validate(c, perfectAnswer(c, bestDecision(c)))).toBeNull();
  });
});

describe("number parsing", () => {
  it("accepts decimal commas, units and spaces", () => {
    expect(parseNumber("2,37")).toBe(2.37);
    expect(parseNumber(" 72.5 % ")).toBe(72.5);
    expect(parseNumber("3.15x")).toBe(3.15);
    expect(parseNumber("€1.2m")).toBe(1.2);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("abc")).toBeNull();
  });
});
