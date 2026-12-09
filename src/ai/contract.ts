// The AI integration interface. Both the browser and /api depend only on these
// types, so a real model can replace the deterministic provider without any
// UI change. See README "AI integration".

import type { Locale } from "../data/types";

export interface SupervisorRequest {
  locale: Locale;
  challengeId: string;
  challengeTitle: string;
  /** Rubric results already computed from the employee's answers (0-100). */
  criteria: { id: string; label: string; score: number; weight: number }[];
  totalScore: number;
  explanation?: string;
  /** Candidate next activities, best first; the supervisor picks one. */
  nextActivities: { id: string; title: string }[];
}

export interface SupervisorFeedback {
  /** Who produced this. The UI labels deterministic output honestly. */
  source: "deterministic" | "model";
  summary: string;
  strengths: string[];
  weaknesses: string[];
  suggestion: string;
  nextActivityId: string | null;
}

export interface AiProvider {
  readonly source: SupervisorFeedback["source"];
  supervisorFeedback(req: SupervisorRequest): Promise<SupervisorFeedback>;
}
