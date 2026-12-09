import type { LocalizedText } from "../data/types";

/**
 * Transparent, rule-based check of a written justification. It is NOT an AI
 * judgement of quality; the UI says so. Rule:
 *   - empty or under 40 characters: 0
 *   - 40+ characters: 40 points
 *   - +30 for each distinct key concept mentioned (max 60)
 * Key concepts are matched as lowercase word stems in English or Lithuanian.
 */
export const EXPLANATION_MIN_CHARS = 40;

export interface ExplanationScore {
  score: number;
  matched: string[];
}

export function scoreExplanation(text: string | undefined, concepts: { id: string; stems: string[] }[]): ExplanationScore {
  const s = (text ?? "").trim().toLowerCase();
  if (s.length < EXPLANATION_MIN_CHARS) return { score: 0, matched: [] };
  const matched = concepts.filter((c) => c.stems.some((stem) => s.includes(stem.toLowerCase()))).map((c) => c.id);
  return { score: Math.min(100, 40 + 30 * matched.length), matched };
}

export const explanationRuleText: LocalizedText = {
  en: "Rule-based check, not AI grading: at least 40 characters earns 40 points; each key concept you mention earns 30 more (up to 100).",
  lt: "Taisyklėmis pagrįstas patikrinimas, o ne DI vertinimas: bent 40 simbolių – 40 taškų; už kiekvieną paminėtą pagrindinę sąvoką – dar 30 (iki 100).",
};
