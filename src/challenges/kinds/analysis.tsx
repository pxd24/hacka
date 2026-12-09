import type { LocalizedText } from "../../data/types";
import { scoreExplanation } from "../explanation";
import { rng, shuffle } from "../random";
import type { ChallengeKind, FeedbackItem } from "../types";
import { CheckRow, DataRows, OptionCard, Panel, fmtEur, fmtNum } from "../ui";

// Generic financial-analysis challenge: generated figures, calculated
// metrics, statements whose truth is derived from the same figures, and a
// decision. Every answer key is computed from what the employee sees.

export type Figures = Record<string, number>;
export type Unit = "eur" | "money" | "x" | "pct" | "days";
type Text = LocalizedText | ((f: Figures) => LocalizedText);

export interface AnalysisMetric {
  id: string;
  label: LocalizedText;
  /** Definition shown next to the input. */
  hint: LocalizedText;
  unit: Unit;
  dp: number;
  /** Absolute tolerance when marking. */
  tol: number;
  compute: (f: Figures) => number;
  working: (f: Figures) => LocalizedText;
}

export interface AnalysisFinding {
  id: string;
  text: LocalizedText;
  /** Whether the statement is supported by these figures. */
  holds: (f: Figures) => boolean;
  explanation: Text;
}

export interface AnalysisContent {
  contextTitle: LocalizedText;
  context: [LocalizedText, LocalizedText][];
  tables: { title: LocalizedText; rows: { label: LocalizedText; key: string; unit: Unit; dp?: number }[] }[];
  generate: (r: () => number) => Figures;
  valid: (f: Figures) => boolean;
  metrics: AnalysisMetric[];
  findings: AnalysisFinding[];
  decisionTitle: LocalizedText;
  decisions: { id: string; label: LocalizedText; body: LocalizedText; score: number; consequence: LocalizedText }[];
  concepts: { id: string; stems: string[] }[];
  figures?: Figures;
}

export interface AnalysisAnswer {
  values: Record<string, string>;
  findings: string[];
  decision: string | null;
}

const L = {
  calc: { en: "Your calculations", lt: "Jūsų skaičiavimai" },
  calcHint: { en: "Calculate from the figures shown. Use the definitions given; a comma or a point both work as the decimal separator.", lt: "Skaičiuokite pagal pateiktus duomenis ir apibrėžimus; dešimtainis skyriklis gali būti kablelis arba taškas." },
  findings: { en: "What do the figures support?", lt: "Ką patvirtina skaičiai?" },
  findingsHint: { en: "Select every statement the figures support. Wrong selections cost points.", lt: "Pažymėkite kiekvieną teiginį, kurį patvirtina skaičiai. Klaidingi pasirinkimai mažina rezultatą." },
  needValues: { en: "Enter a number for every calculation.", lt: "Įrašykite skaičių kiekvienam skaičiavimui." },
  needDecision: { en: "Choose a decision before submitting.", lt: "Prieš pateikdami pasirinkite sprendimą." },
  needFinding: { en: "Select at least one statement.", lt: "Pažymėkite bent vieną teiginį." },
  best: { en: "Best call", lt: "Geriausias sprendimas" },
};

export const parseNumber = (s: string) => {
  const v = Number(s.trim().replace(/\s|€|%|x|m$/gi, "").replace(",", "."));
  return s.trim() === "" || !Number.isFinite(v) ? null : v;
};

export function generateAnalysisFigures(c: AnalysisContent, seed: number): Figures {
  const r = rng(seed);
  for (let tries = 0; tries < 1000; tries++) {
    const f = c.generate(r);
    if (c.valid(f)) return f;
  }
  throw new Error("Could not generate a valid case");
}

export function formatValue(v: number, unit: Unit, locale: "en" | "lt", dp = 2): string {
  switch (unit) {
    case "eur": return fmtEur(v, locale, dp);
    case "money": { const s = v.toLocaleString(locale === "lt" ? "lt-LT" : "en-GB", { minimumFractionDigits: dp, maximumFractionDigits: dp }); return locale === "lt" ? `${s} €` : `€${s}`; }
    case "x": return `${fmtNum(v, locale, dp)}x`;
    case "pct": return `${fmtNum(v, locale, dp)} %`;
    case "days": return `${fmtNum(v, locale, dp)} ${locale === "lt" ? "d." : "days"}`;
  }
}

const resolve = (t: Text, f: Figures) => (typeof t === "function" ? t(f) : t);

export const analysisKind: ChallengeKind<AnalysisContent, AnalysisAnswer> = {
  prepare: (content, seed) => ({ ...content, figures: generateAnalysisFigures(content, seed), findings: shuffle(content.findings, seed) }),

  initialAnswer: (c) => ({ values: Object.fromEntries(c.metrics.map((m) => [m.id, ""])), findings: [], decision: null }),

  validate: (c, a) =>
    c.metrics.some((m) => parseNumber(a.values[m.id] ?? "") === null) ? L.needValues
      : a.findings.length === 0 ? L.needFinding
      : !a.decision ? L.needDecision : null,

  score: (c, a, explanation) => {
    const f = c.figures!;
    const items: FeedbackItem[] = [];

    const decision = c.decisions.find((d) => d.id === a.decision);
    const best = c.decisions.reduce((m, d) => (d.score > m.score ? d : m), c.decisions[0]);
    if (decision) {
      items.push({
        id: "decision", label: decision.label,
        status: decision.score === 100 ? "correct" : decision.score > 0 ? "partial" : "wrong",
        explanation: decision.id === best.id ? decision.consequence
          : { en: `${decision.consequence.en} ${L.best.en}: ${best.label.en}. ${best.consequence.en}`, lt: `${decision.consequence.lt} ${L.best.lt}: ${best.label.lt}. ${best.consequence.lt}` },
      });
    }

    let hits = 0;
    for (const m of c.metrics) {
      const truth = m.compute(f);
      const given = parseNumber(a.values[m.id] ?? "");
      const ok = given !== null && Math.abs(given - truth) <= m.tol + 1e-9;
      if (ok) hits++;
      items.push({ id: m.id, label: m.label, status: ok ? "correct" : "wrong", given: a.values[m.id] || "–", expected: truth.toFixed(m.dp), explanation: m.working(f) });
    }

    const truthy = c.findings.filter((x) => x.holds(f));
    const tp = truthy.filter((x) => a.findings.includes(x.id)).length;
    const fp = c.findings.filter((x) => !x.holds(f) && a.findings.includes(x.id)).length;
    for (const x of c.findings) {
      const picked = a.findings.includes(x.id);
      const ex = resolve(x.explanation, f);
      if (x.holds(f)) items.push({ id: x.id, label: x.text, status: picked ? "correct" : "missed", explanation: ex });
      else if (picked) items.push({ id: x.id, label: x.text, status: "wrong", explanation: ex });
    }

    return {
      criterionScores: {
        calculation: Math.round((hits / c.metrics.length) * 100),
        analysis: truthy.length ? Math.max(0, Math.round(((tp - 0.5 * fp) / truthy.length) * 100)) : 100,
        decision: decision?.score ?? 0,
        explanation: scoreExplanation(explanation, c.concepts).score,
      },
      items,
      metrics: [
        { label: { en: "Calculations correct", lt: "Teisingi skaičiavimai" }, value: `${hits}/${c.metrics.length}` },
        { label: { en: "Supported statements found", lt: "Rasti pagrįsti teiginiai" }, value: `${tp}/${truthy.length}` },
        { label: { en: "Unsupported statements selected", lt: "Pažymėti nepagrįsti teiginiai" }, value: String(fp) },
      ],
    };
  },

  View: ({ content: c, answer: a, setAnswer, locale, disabled }) => {
    const tx = (t: LocalizedText) => t[locale];
    const f = c.figures!;
    const toggle = (id: string, on: boolean) => (on ? [...new Set([...a.findings, id])] : a.findings.filter((x) => x !== id));
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Panel title={tx(c.contextTitle)}><DataRows rows={c.context.map(([k, v]) => [tx(k), tx(v)])} /></Panel>
          {c.tables.map((t, i) => (
            <Panel key={i} title={tx(t.title)}>
              <DataRows rows={t.rows.map((r) => [tx(r.label), formatValue(f[r.key], r.unit, locale, r.dp ?? (r.unit === "days" ? 0 : 2))])} />
            </Panel>
          ))}
        </div>
        <div className="space-y-6">
          <Panel title={tx(L.calc)}>
            <p className="text-sm text-ink-muted">{tx(L.calcHint)}</p>
            <div className="mt-4 space-y-3">
              {c.metrics.map((m) => (
                <div key={m.id} className="rounded-[var(--radius-control)] border border-mist p-4">
                  <label htmlFor={`m-${m.id}`} className="text-sm font-semibold text-navy">{tx(m.label)}</label>
                  <p id={`h-${m.id}`} className="text-xs text-ink-muted mt-0.5">{tx(m.hint)}</p>
                  <input id={`m-${m.id}`} aria-describedby={`h-${m.id}`} inputMode="decimal" disabled={disabled}
                    className="field mt-2 w-32 px-3 py-2 font-mono"
                    value={a.values[m.id] ?? ""} onChange={(e) => setAnswer({ ...a, values: { ...a.values, [m.id]: e.target.value } })} />
                </div>
              ))}
            </div>
          </Panel>
          <Panel title={tx(L.findings)}>
            <p className="text-sm text-ink-muted">{tx(L.findingsHint)}</p>
            <div className="mt-4 space-y-2">
              {c.findings.map((x) => (
                <CheckRow key={x.id} disabled={disabled} checked={a.findings.includes(x.id)} onChange={(on) => setAnswer({ ...a, findings: toggle(x.id, on) })}>
                  {tx(x.text)}
                </CheckRow>
              ))}
            </div>
          </Panel>
          <Panel title={tx(c.decisionTitle)}>
            <div className="space-y-2" role="radiogroup" aria-label={tx(c.decisionTitle)}>
              {c.decisions.map((d) => (
                <OptionCard key={d.id} name="analysis-decision" value={d.id} disabled={disabled} checked={a.decision === d.id}
                  onChange={(v) => setAnswer({ ...a, decision: v })} title={tx(d.label)} body={tx(d.body)} />
              ))}
            </div>
          </Panel>
        </div>
      </div>
    );
  },
};
