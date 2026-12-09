import type { ComponentType } from "react";
import type { Locale, LocalizedText } from "../data/types";

/** One line of feedback shown after submission, tied to the employee's answer. */
export interface FeedbackItem {
  id: string;
  label: LocalizedText;
  /** correct: right call · wrong: wrong call · missed: should have been flagged · info: context */
  status: "correct" | "partial" | "wrong" | "missed" | "info";
  /** What the employee answered, if useful to show. */
  given?: string | LocalizedText;
  /** What the right answer was, if useful to show. */
  expected?: string | LocalizedText;
  explanation: LocalizedText;
}

export interface ScoreResult {
  /** 0-100 per rubric criterion id. */
  criterionScores: Record<string, number>;
  items: FeedbackItem[];
  /** Optional extra figures to display (e.g. Brier score). */
  metrics?: { label: LocalizedText; value: string }[];
}

export interface ViewProps<C, A> {
  content: C;
  answer: A;
  setAnswer: (next: A) => void;
  locale: Locale;
  disabled: boolean;
}

/**
 * A challenge kind: the reusable part. Content (the case, figures, answer key,
 * translations) lives in data; adding a new case of an existing kind means
 * adding content only.
 */
export interface ChallengeKind<C, A> {
  /** Builds a randomised variation from the base content (seeded, reproducible). */
  prepare: (content: C, seed: number) => C;
  initialAnswer: (content: C) => A;
  /** Can the employee submit yet? Returns a reason key if not. */
  validate: (content: C, answer: A) => LocalizedText | null;
  /** Pure function of the case, the answers and the written justification. */
  score: (content: C, answer: A, explanation: string) => ScoreResult;
  /** Free-text justification is collected by the runner, not the view. */
  View: ComponentType<ViewProps<C, A>>;
}
