// Core domain types shared by the UI, the data layer and /api.

export type Locale = "en" | "lt";
export type LocalizedText = Record<Locale, string>;

export type Role = "employee" | "manager" | "admin";

export type SpecialisationId = "investment" | "risk" | "retail" | "corporate";

export interface Bank {
  id: string;
  /** Fictional bank name. Never a real institution. */
  name: string;
  shortName: string;
  primaryColor: string;
  accentColor: string;
  /** Scenario terminology overrides, e.g. { customer: "client" }. */
  terminology: Record<string, LocalizedText>;
  enabledSpecialisations: SpecialisationId[];
  /** Demo banks are shared and read-only; client companies are private. */
  isDemo?: boolean;
  /** Score at which a challenge counts as passed (client companies). */
  passMark?: number;
  welcome?: LocalizedText;
}

export interface Department {
  id: string;
  bankId: string;
  name: LocalizedText;
  specialisation: SpecialisationId;
}

export interface Employee {
  id: string;
  bankId: string;
  departmentId: string;
  fullName: string;
  title: LocalizedText;
  role: Role;
  joinedOn: string; // ISO date
  /** Client companies: false once removed (seat freed). */
  active?: boolean;
  email?: string;
}

// ---- Data-driven learning content ------------------------------------------

export interface RubricCriterion {
  id: string;
  label: LocalizedText;
  /** Relative weight; criterion weights in a challenge sum to 1. */
  weight: number;
}

export interface ChallengeDef<TContent = unknown> {
  id: string;
  moduleId: string;
  /** Selects the interactive component that renders `content`. */
  kind: string;
  title: LocalizedText;
  brief: LocalizedText;
  xp: number;
  estimatedMinutes: number;
  timeLimitSec?: number;
  requiresExplanation: boolean;
  optional?: boolean;
  rubric: RubricCriterion[];
  content: TContent;
}

export interface ModuleDef {
  id: string;
  specialisation: SpecialisationId;
  code: string; // e.g. "01"
  title: LocalizedText;
  summary: LocalizedText;
  status: "available" | "coming_soon";
  /** Short teaching notes shown before and alongside the challenges. */
  learning?: { title: LocalizedText; body: LocalizedText }[];
  challenges: ChallengeDef[];
}

// ---- Results ---------------------------------------------------------------

export interface Attempt {
  id: string;
  bankId: string;
  employeeId: string;
  challengeId: string;
  startedAt: string;
  submittedAt: string;
  /** Raw answers as submitted, kept for attempt history and re-scoring. */
  answers: unknown;
  explanation?: string;
  /** 0-100 per rubric criterion, computed from `answers`. */
  criterionScores: Record<string, number>;
  /** Weighted 0-100 total. */
  score: number;
  xpAwarded: number;
}
