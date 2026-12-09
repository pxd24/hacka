import { describe, expect, it } from "vitest";
import { deterministicFeedback } from "./deterministic";
import type { SupervisorRequest } from "./contract";

const base: SupervisorRequest = {
  locale: "en",
  challengeId: "c1",
  challengeTitle: "Covenant Breach Triage",
  criteria: [
    { id: "calc", label: "Calculation", score: 100, weight: 0.5 },
    { id: "decision", label: "Decision", score: 40, weight: 0.5 },
  ],
  totalScore: 70,
  explanation: "ICR fell below 2.5x, so a waiver is needed.",
  nextActivities: [{ id: "next-1", title: "Credit Decision" }],
};

describe("deterministic supervisor", () => {
  it("derives strengths and weaknesses from the rubric scores", () => {
    const f = deterministicFeedback(base);
    expect(f.source).toBe("deterministic");
    expect(f.summary).toContain("70/100");
    expect(f.strengths).toEqual(["Calculation: 100/100"]);
    expect(f.weaknesses).toEqual(["Decision: 40/100"]);
    expect(f.suggestion).toContain("Decision");
    expect(f.nextActivityId).toBe("next-1");
  });

  it("flags a missing explanation", () => {
    const f = deterministicFeedback({ ...base, explanation: "  " });
    expect(f.weaknesses.some((w) => w.includes("justification"))).toBe(true);
  });

  it("answers in Lithuanian", () => {
    expect(deterministicFeedback({ ...base, locale: "lt" }).summary).toContain("Jūsų rezultatas");
  });
});
