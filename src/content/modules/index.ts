import type { ChallengeDef, LocalizedText, ModuleDef, SpecialisationId } from "../../data/types";
import { riskModule } from "./risk";
import { corporateModule } from "./corporate";
import { investmentModule } from "./investment";
import { retailModule } from "./retail";

const t = (en: string, lt: string): LocalizedText => ({ en, lt });

/** A module that is planned but not built. Shown locked; never playable. */
const soon = (id: string, specialisation: SpecialisationId, code: string, title: LocalizedText, summary: LocalizedText): ModuleDef =>
  ({ id, specialisation, code, title, summary, status: "coming_soon", challenges: [] });

export const modules: ModuleDef[] = [
  investmentModule,
  riskModule,
  retailModule,
  corporateModule,
  soon("risk-market-abuse", "risk", "05", t("Market Abuse Surveillance", "Piktnaudžiavimo rinka stebėsena"),
    t("Review trading alerts for insider dealing and manipulation patterns.", "Peržiūrėkite prekybos įspėjimus dėl prekybos vidaus informacija ir manipuliavimo."))
];

export const allChallenges: ChallengeDef[] = modules.flatMap((m) => m.challenges);

export const findModule = (id: string) => modules.find((m) => m.id === id);
export const findChallenge = (id: string) => allChallenges.find((c) => c.id === id);

/** Weighted 0-100 total from rubric criterion scores. */
export function weightedScore(challenge: ChallengeDef, criterionScores: Record<string, number>): number {
  return Math.round(challenge.rubric.reduce((s, r) => s + r.weight * (criterionScores[r.id] ?? 0), 0));
}

/** XP is proportional to the score: accuracy earns XP, speed does not. */
export const xpFor = (challenge: ChallengeDef, score: number) => Math.round((challenge.xp * score) / 100);
