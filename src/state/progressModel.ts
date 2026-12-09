import { allChallenges, modules, xpFor } from "../content/modules";
import { rng } from "../challenges/random";
import type { Attempt, ChallengeDef, Employee, LocalizedText, SpecialisationId } from "../data/types";

// Pure progress maths shared by the employee and manager dashboards.
// Learning analytics only: nothing here produces employment recommendations.

const t = (en: string, lt: string): LocalizedText => ({ en, lt });

export const SIM_PREFIX = "sim-";
export const isSimulated = (a: Attempt) => a.id.startsWith(SIM_PREFIX);

export const challengeSpec = (c: ChallengeDef): SpecialisationId =>
  modules.find((m) => m.id === c.moduleId)!.specialisation;

/** Best attempt per challenge. */
export function bestByChallenge(attempts: Attempt[]): Map<string, Attempt> {
  const best = new Map<string, Attempt>();
  for (const a of attempts) {
    const b = best.get(a.challengeId);
    if (!b || a.score > b.score) best.set(a.challengeId, a);
  }
  return best;
}

/** XP counts each challenge's best result once, so repeating an attempt only adds the improvement. */
export const totalXp = (attempts: Attempt[]) => [...bestByChallenge(attempts).values()].reduce((s, a) => s + a.xpAwarded, 0);

const LEVELS = [0, 150, 400, 750, 1200, 1800, 2500, 3300];
export const LEVEL_NAMES: LocalizedText[] = [
  t("Trainee", "Stažuotojas"), t("Associate", "Jaunesnysis specialistas"), t("Analyst", "Analitikas"), t("Senior Analyst", "Vyresnysis analitikas"),
  t("Specialist", "Specialistas"), t("Senior Specialist", "Vyresnysis specialistas"), t("Expert", "Ekspertas"), t("Principal", "Vadovaujantis ekspertas"),
];
export function levelOf(xp: number) {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1]) i++;
  const next = LEVELS[i + 1] ?? null;
  return { level: i + 1, name: LEVEL_NAMES[i], floor: LEVELS[i], next, progress: next ? (xp - LEVELS[i]) / (next - LEVELS[i]) : 1 };
}

const day = (iso: string) => iso.slice(0, 10);
/** Consecutive days with at least one attempt, ending today or yesterday. */
export function streakOf(attempts: Attempt[], today = new Date()): number {
  const days = new Set(attempts.map((a) => day(a.submittedAt)));
  const d = new Date(today);
  if (!days.has(day(d.toISOString()))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(day(d.toISOString()))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Average best score over attempted challenges of one specialisation. */
export function competency(attempts: Attempt[], spec: SpecialisationId) {
  const challenges = allChallenges.filter((c) => challengeSpec(c) === spec && !c.optional);
  const best = bestByChallenge(attempts);
  const scores = challenges.map((c) => best.get(c.id)?.score).filter((s): s is number => s !== undefined);
  return { score: scores.length ? Math.round(scores.reduce((s, v) => s + v, 0) / scores.length) : null, attempted: scores.length, total: challenges.length };
}

export interface Badge { id: string; icon: string; label: LocalizedText; description: LocalizedText; earned: boolean }
export function badgesOf(attempts: Attempt[], today = new Date()): Badge[] {
  const best = bestByChallenge(attempts);
  const crit = (challengeId: string, id: string) => attempts.some((a) => a.challengeId === challengeId && (a.criterionScores[id] ?? 0) >= 100);
  const specs = new Set([...best.keys()].map((id) => challengeSpec(allChallenges.find((c) => c.id === id)!)));
  return [
    { id: "first", icon: "◆", label: t("First steps", "Pirmieji žingsniai"), description: t("Complete any challenge", "Atlikite bet kurį iššūkį"), earned: attempts.length > 0 },
    { id: "eye", icon: "◎", label: t("Sharp eye", "Akylas"), description: t("Score 90+ on the AML red flag case", "Surinkite 90+ PPTFP rizikos požymių užduotyje"), earned: (best.get("risk-aml-redflags")?.score ?? 0) >= 90 },
    { id: "numbers", icon: "∑", label: t("Numbers person", "Skaičių žmogus"), description: t("Get every calculation right in a challenge", "Atlikite visus skaičiavimus teisingai"), earned: attempts.some((a) => (a.criterionScores.calculation ?? 0) >= 100) },
    { id: "discipline", icon: "⚖", label: t("Disciplined", "Drausmingas"), description: t("Rebalance perfectly in the 2022 simulation", "Tobulai perbalansuokite 2022 m. simuliacijoje"), earned: crit("inv-rebalance-2022", "rebalance") },
    { id: "conduct", icon: "✓", label: t("Customer first", "Klientas pirmiau"), description: t("Finish the customer conversation without a single conduct issue", "Užbaikite pokalbį su klientu be jokių elgesio pažeidimų"), earned: crit("retail-first-home", "conduct") },
    { id: "calibrated", icon: "◐", label: t("Well calibrated", "Gerai kalibruotas"), description: t("Score 80+ on calibration in the prediction market", "Surinkite 80+ už kalibravimą prognozių rinkoje"), earned: attempts.some((a) => a.challengeId === "risk-forecast-market" && (a.criterionScores.calibration ?? 0) >= 80) },
    { id: "allround", icon: "✦", label: t("All-rounder", "Universalus"), description: t("Complete a challenge in all four specialisations", "Atlikite iššūkį visose keturiose specializacijose"), earned: specs.size >= 4 },
    { id: "streak", icon: "↗", label: t("On a roll", "Įsivažiavęs"), description: t("Practise three days in a row", "Mokykitės tris dienas iš eilės"), earned: streakOf(attempts, today) >= 3 },
  ];
}

/** Next challenge: unfinished work in the home specialisation first, then anything below the pass mark, then the rest. */
export function recommendNext(attempts: Attempt[], home: SpecialisationId | null, enabled: SpecialisationId[], passMark: number): ChallengeDef | null {
  const best = bestByChallenge(attempts);
  const pool = allChallenges.filter((c) => enabled.includes(challengeSpec(c)));
  const order = (c: ChallengeDef) => (challengeSpec(c) === home ? 0 : 1) + (c.optional ? 2 : 0);
  const sorted = [...pool].sort((a, b) => order(a) - order(b));
  return sorted.find((c) => !best.has(c.id)) ?? sorted.find((c) => (best.get(c.id)?.score ?? 0) < passMark) ?? null;
}

export interface CriterionGap { id: string; label: LocalizedText; average: number; samples: number }
/** Team-level averages per rubric criterion (latest attempt per person and challenge). */
export function criterionGaps(attempts: Attempt[]): CriterionGap[] {
  const latest = new Map<string, Attempt>();
  for (const a of attempts) {
    const k = `${a.employeeId}|${a.challengeId}`;
    const p = latest.get(k);
    if (!p || a.submittedAt > p.submittedAt) latest.set(k, a);
  }
  const acc = new Map<string, { label: LocalizedText; sum: number; n: number }>();
  for (const a of latest.values()) {
    const ch = allChallenges.find((c) => c.id === a.challengeId);
    if (!ch) continue;
    for (const r of ch.rubric) {
      const v = a.criterionScores[r.id];
      if (v === undefined) continue;
      const e = acc.get(r.id) ?? { label: r.label, sum: 0, n: 0 };
      e.sum += v; e.n++;
      acc.set(r.id, e);
    }
  }
  return [...acc.entries()].map(([id, e]) => ({ id, label: e.label, average: Math.round(e.sum / e.n), samples: e.n }))
    .sort((a, b) => a.average - b.average);
}

/** Deterministic, clearly labelled demo history for the colleagues of the demo user. */
export function simulatedHistory(employees: Employee[], specOfDept: Record<string, SpecialisationId>, skipEmployeeId: string | null, today = new Date()): Attempt[] {
  const out: Attempt[] = [];
  for (const e of employees) {
    if (e.id === skipEmployeeId || e.role !== "employee") continue;
    const r = rng([...e.id].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7));
    const ability = 55 + r() * 30;
    const home = specOfDept[e.departmentId];
    for (const c of allChallenges) {
      const own = challengeSpec(c) === home;
      if (r() > (own ? 0.95 : 0.35)) continue;
      const tries = 1 + Math.floor(r() * 2);
      for (let k = 0; k < tries; k++) {
        const base = Math.max(20, Math.min(100, ability + (own ? 8 : -6) + k * 6 + (r() - 0.5) * 24));
        const criterionScores = Object.fromEntries(c.rubric.map((x) => [x.id, Math.round(Math.max(0, Math.min(100, base + (r() - 0.5) * 40)))]));
        const score = Math.round(c.rubric.reduce((s, x) => s + x.weight * criterionScores[x.id], 0));
        const when = new Date(today);
        when.setDate(when.getDate() - Math.floor(r() * 27) - 1 + k);
        out.push({
          id: `${SIM_PREFIX}${e.id}-${c.id}-${k}`, bankId: e.bankId, employeeId: e.id, challengeId: c.id,
          startedAt: when.toISOString(), submittedAt: when.toISOString(), answers: { simulated: true },
          criterionScores, score, xpAwarded: xpFor(c, score),
        });
      }
    }
  }
  return out;
}
