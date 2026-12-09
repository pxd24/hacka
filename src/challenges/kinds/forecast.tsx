import type { LocalizedText } from "../../data/types";
import type { ChallengeKind, FeedbackItem } from "../types";
import { Panel } from "../ui";

// Simulated risk prediction market. Virtual positions only: no money, no
// stakes. Scored with the Brier score, a proper scoring rule: your expected
// score is best when you report your honest probability, so extreme bets are
// never rewarded for their own sake.

export interface ForecastQuestion {
  id: string;
  asOf: LocalizedText;
  text: LocalizedText;
  outcome: boolean;
  resolution: LocalizedText;
  source: string;
}

export interface ForecastContent { questions: ForecastQuestion[] }
export interface ForecastAnswer { p: Record<string, number> } // probability of YES, 1-99

export const brier = (q: ForecastQuestion[], p: Record<string, number>) =>
  q.reduce((s, x) => s + ((p[x.id] ?? 50) / 100 - (x.outcome ? 1 : 0)) ** 2, 0) / q.length;

const L = {
  yes: { en: "Probability of YES", lt: "TAIP tikimybė" },
  position: { en: "Virtual position", lt: "Virtuali pozicija" },
  neutral: { en: "No view (50%)", lt: "Neutrali (50 %)" },
  asOf: { en: "As of", lt: "Data" },
  intro: {
    en: "Answer as if it were the date shown: these are historical events replayed for practice. Move each slider to your honest probability. Virtual points only, no money involved.",
    lt: "Atsakykite taip, lyg būtų nurodyta data: tai istoriniai įvykiai, atkuriami praktikai. Nustatykite kiekvieną slankiklį ties savo tikrąja tikimybe. Tik virtualūs taškai, jokių pinigų.",
  },
};

export const forecastKind: ChallengeKind<ForecastContent, ForecastAnswer> = {
  prepare: (c) => c,
  initialAnswer: (c) => ({ p: Object.fromEntries(c.questions.map((q) => [q.id, 50])) }),
  validate: () => null,

  score: (c, a) => {
    const n = c.questions.length;
    const bs = brier(c.questions, a.p);
    let side = 0, confidentMisses = 0;
    const items: FeedbackItem[] = c.questions.map((q) => {
      const p = a.p[q.id] ?? 50;
      const right = p === 50 ? 0.5 : (p > 50) === q.outcome ? 1 : 0;
      side += right;
      const wrongConfident = right === 0 && (p >= 80 || p <= 20);
      if (wrongConfident) confidentMisses++;
      const qb = (p / 100 - (q.outcome ? 1 : 0)) ** 2;
      return {
        id: q.id, label: q.text,
        status: right === 1 ? (qb <= 0.09 ? "correct" : "partial") : right === 0.5 ? "partial" : "wrong",
        given: `${p}%`,
        expected: q.outcome ? { en: "Happened (YES)", lt: "Įvyko (TAIP)" } : { en: "Did not happen (NO)", lt: "Neįvyko (NE)" },
        explanation: {
          en: `${q.resolution.en} Your Brier contribution: ${qb.toFixed(3)}.${wrongConfident ? " A confident forecast on the wrong side is penalised heavily." : ""} Source: ${q.source}.`,
          lt: `${q.resolution.lt} Jūsų Brier dalis: ${qb.toFixed(3)}.${wrongConfident ? " Užtikrinta prognozė neteisinga kryptimi baudžiama griežtai." : ""} Šaltinis: ${q.source}.`,
        },
      };
    });
    return {
      criterionScores: {
        calibration: Math.max(0, Math.round(100 * (1 - bs / 0.25))),
        accuracy: Math.round((side / n) * 100),
        risk: Math.round(100 * (1 - confidentMisses / n)),
      },
      items,
      metrics: [
        { label: { en: "Your Brier score (lower is better)", lt: "Jūsų Brier balas (mažesnis – geresnis)" }, value: bs.toFixed(3) },
        { label: { en: "Always 50% would score", lt: "Visada 50 % gautų" }, value: "0.250" },
      ],
    };
  },

  View: ({ content: c, answer: a, setAnswer, locale, disabled }) => {
    const tx = (t: LocalizedText) => t[locale];
    return (
      <div className="space-y-4">
        <p className="text-sm text-ink-muted max-w-3xl">{tx(L.intro)}</p>
        {c.questions.map((q, i) => {
          const p = a.p[q.id] ?? 50;
          const id = `fc-${q.id}`;
          return (
            <Panel key={q.id} title={<span><span className="text-gold-ink font-display mr-2">{i + 1}.</span>{tx(q.text)}</span>}
              aside={<span className="badge badge-neutral whitespace-nowrap">{tx(L.asOf)}: {tx(q.asOf)}</span>}>
              <div className="grid sm:grid-cols-[1fr_auto] gap-4 items-center">
                <div>
                  <label htmlFor={id} className="text-sm text-ink-muted">{tx(L.yes)}</label>
                  <input id={id} type="range" min={1} max={99} step={1} value={p} disabled={disabled}
                    onChange={(e) => setAnswer({ p: { ...a.p, [q.id]: Number(e.target.value) } })}
                    className="w-full accent-[var(--color-navy)]" aria-valuetext={`${p}%`} aria-label={`${i + 1}. ${tx(L.yes)}`} />
                </div>
                <p className="text-right min-w-40">
                  <span className="font-display text-3xl text-navy">{p}%</span>
                  <span className="block text-xs text-ink-muted">
                    {tx(L.position)}: {p === 50 ? tx(L.neutral) : p > 50 ? `YES ${p}%` : `NO ${100 - p}%`}
                  </span>
                </p>
              </div>
            </Panel>
          );
        })}
      </div>
    );
  },
};
