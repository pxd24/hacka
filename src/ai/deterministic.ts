import type { AiProvider, SupervisorFeedback, SupervisorRequest } from "./contract";

// Rule-based supervisor used when no model is configured. Its output is
// derived only from the rubric scores in the request, so it can never
// contradict what the employee actually did.

const STRONG = 80;
const WEAK = 60;

const copy = {
  en: {
    summary: (t: string, s: number) => `You scored ${s}/100 on "${t}".`,
    band: (s: number) =>
      s >= STRONG ? "Solid professional judgement overall." : s >= WEAK ? "A workable result with clear gaps to close." : "Several key judgements need another look.",
    strength: (l: string, s: number) => `${l}: ${s}/100`,
    weakness: (l: string, s: number) => `${l}: ${s}/100`,
    suggestFocus: (l: string) => `Focus next on "${l}": review the explanation for that part and retry the challenge.`,
    suggestKeep: "Try a harder variation to test whether the result holds under different figures.",
    noExplanation: "No written justification was given. Explaining a decision is part of the assessment.",
  },
  lt: {
    summary: (t: string, s: number) => `Jūsų rezultatas užduotyje „${t}“: ${s}/100.`,
    band: (s: number) =>
      s >= STRONG ? "Bendrai – tvirtas profesinis vertinimas." : s >= WEAK ? "Priimtinas rezultatas, tačiau yra aiškių spragų." : "Keletą svarbių sprendimų verta peržiūrėti.",
    strength: (l: string, s: number) => `${l}: ${s}/100`,
    weakness: (l: string, s: number) => `${l}: ${s}/100`,
    suggestFocus: (l: string) => `Toliau sutelkite dėmesį į „${l}“: peržiūrėkite šios dalies paaiškinimą ir pakartokite užduotį.`,
    suggestKeep: "Išbandykite sudėtingesnę versiją ir patikrinkite, ar rezultatas išlieka su kitais skaičiais.",
    noExplanation: "Sprendimas nebuvo pagrįstas raštu. Sprendimo paaiškinimas yra vertinimo dalis.",
  },
} as const;

export function deterministicFeedback(req: SupervisorRequest): SupervisorFeedback {
  const c = copy[req.locale] ?? copy.en;
  const sorted = [...req.criteria].sort((a, b) => a.score - b.score);
  const weaknesses = sorted.filter((x) => x.score < WEAK).map((x) => c.weakness(x.label, x.score));
  const strengths = [...sorted].reverse().filter((x) => x.score >= STRONG).map((x) => c.strength(x.label, x.score));
  if (!req.explanation?.trim()) weaknesses.push(c.noExplanation);

  const weakest = sorted[0];
  return {
    source: "deterministic",
    summary: `${c.summary(req.challengeTitle, req.totalScore)} ${c.band(req.totalScore)}`,
    strengths,
    weaknesses,
    suggestion: weakest && weakest.score < STRONG ? c.suggestFocus(weakest.label) : c.suggestKeep,
    nextActivityId: req.nextActivities[0]?.id ?? null,
  };
}

export const deterministicProvider: AiProvider = {
  source: "deterministic",
  supervisorFeedback: async (req) => deterministicFeedback(req),
};
