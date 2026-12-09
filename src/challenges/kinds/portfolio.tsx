import type { LocalizedText } from "../../data/types";
import { scoreExplanation } from "../explanation";
import { shuffle } from "../random";
import type { ChallengeKind, FeedbackItem } from "../types";
import { DataRows, OptionCard, Panel, fmtNum } from "../ui";

// Two-stage portfolio simulation on a real historical period.
// Stage 1: allocate with only the information available at the start date.
// Stage 2: the period's returns are revealed; value the portfolio, explain
// what happened, handle the client and rebalance.
// The return achieved is shown but never scored: one year's outcome is
// largely luck. Scores come from mandate discipline and judgement.

export type Weights = Record<string, number>;

export interface PortfolioAsset {
  id: string;
  label: LocalizedText;
  /** Approximate total return over the period, in %. */
  ret: number;
  source: string;
}

export interface PortfolioContent {
  client: [LocalizedText, LocalizedText][];
  event: { title: LocalizedText; asOf: LocalizedText; facts: [LocalizedText, LocalizedText][]; period: LocalizedText };
  assets: PortfolioAsset[];
  strategic: Weights;
  limits: Record<string, [number, number]>;
  startValue: number; // €m
  insight: { question: LocalizedText; options: { id: string; label: LocalizedText; correct: boolean; explanation: LocalizedText }[] };
  clientCall: { title: LocalizedText; prompt: LocalizedText; decisions: { id: string; label: LocalizedText; body: LocalizedText; score: number; consequence: LocalizedText }[] };
  concepts: { id: string; stems: string[] }[];
  disclaimer: LocalizedText;
}

export interface PortfolioAnswer {
  stage: 1 | 2;
  initial: Weights;
  value: string;
  insight: string | null;
  decision: string | null;
  rebalanced: Weights;
}

const L = {
  mandate: { en: "Client mandate", lt: "Kliento įgaliojimas" },
  allocate: { en: "Your allocation", lt: "Jūsų paskirstymas" },
  allocateHint: { en: "Set weights that add up to 100%. The mandate limits are shown for each asset class.", lt: "Nustatykite svorius, kurių suma lygi 100 %. Prie kiekvienos turto klasės nurodytos įgaliojimo ribos." },
  limit: { en: "Limit", lt: "Riba" },
  strategic: { en: "Strategic", lt: "Strateginis" },
  total: { en: "Total", lt: "Iš viso" },
  lock: { en: "Lock allocation and move to the end of the period", lt: "Užfiksuoti paskirstymą ir pereiti į laikotarpio pabaigą" },
  lockHint: { en: "Once locked, the allocation cannot be changed.", lt: "Užfiksuoto paskirstymo pakeisti nebegalima." },
  results: { en: "What happened", lt: "Kas įvyko" },
  asset: { en: "Asset class", lt: "Turto klasė" },
  weight: { en: "Your weight", lt: "Jūsų svoris" },
  ret: { en: "Return", lt: "Grąža" },
  contribution: { en: "Contribution", lt: "Įnašas" },
  valueQ: { en: "Portfolio value at the end of the period (€m)", lt: "Portfelio vertė laikotarpio pabaigoje (mln. €)" },
  valueHint: { en: "Start value × (1 + Σ weight × return). Work it out from the table.", lt: "Pradinė vertė × (1 + Σ svoris × grąža). Apskaičiuokite pagal lentelę." },
  rebalance: { en: "Rebalance for the new year", lt: "Perbalansavimas naujiems metams" },
  rebalanceHint: { en: "The sliders start at the weights your portfolio drifted to. Apply the mandate's rebalancing rule.", lt: "Slankikliai prasideda nuo svorių, iki kurių pasislinko jūsų portfelis. Taikykite įgaliojime nustatytą perbalansavimo taisyklę." },
  needTotal: { en: "Weights must add up to exactly 100%.", lt: "Svorių suma turi būti lygiai 100 %." },
  needStage: { en: "Lock your allocation first.", lt: "Pirmiausia užfiksuokite paskirstymą." },
  needAll: { en: "Answer every question in stage 2: portfolio value, explanation of the year and your response to the client.", lt: "Atsakykite į visus 2 etapo klausimus: portfelio vertė, metų paaiškinimas ir atsakymas klientui." },
  notScored: { en: "not scored", lt: "nevertinama" },
  sources: { en: "Sources", lt: "Šaltiniai" },
};

const sum = (w: Weights) => Object.values(w).reduce((s, v) => s + v, 0);

/** Portfolio return over the period, in %. */
export const portfolioReturn = (w: Weights, assets: PortfolioAsset[]) =>
  assets.reduce((s, a) => s + ((w[a.id] ?? 0) / 100) * a.ret, 0);

/** Weights after market moves, rounded to whole percents that still sum to 100. */
export function driftedWeights(w: Weights, assets: PortfolioAsset[]): Weights {
  const growth = 1 + portfolioReturn(w, assets) / 100;
  const raw = assets.map((a) => ({ id: a.id, v: ((w[a.id] ?? 0) * (1 + a.ret / 100)) / growth }));
  const out: Weights = Object.fromEntries(raw.map((x) => [x.id, Math.floor(x.v)]));
  let rest = 100 - sum(out);
  for (const x of [...raw].sort((p, q) => (q.v % 1) - (p.v % 1))) { if (rest-- <= 0) break; out[x.id]++; }
  return out;
}

/** Asset classes outside their mandate limits. */
export const breaches = (w: Weights, c: Pick<PortfolioContent, "assets" | "limits">) =>
  c.assets.filter((a) => (w[a.id] ?? 0) < c.limits[a.id][0] || (w[a.id] ?? 0) > c.limits[a.id][1]);

/** Half the sum of absolute differences: the percentage of the portfolio away from target. */
export const distance = (a: Weights, b: Weights) => Object.keys(b).reduce((s, k) => s + Math.abs((a[k] ?? 0) - b[k]), 0) / 2;

const parse = (s: string) => {
  const v = Number(s.trim().replace(/\s|€|m$/gi, "").replace(",", "."));
  return s.trim() === "" || !Number.isFinite(v) ? null : v;
};

export const portfolioKind: ChallengeKind<PortfolioContent, PortfolioAnswer> = {
  prepare: (c, seed) => ({ ...c, insight: { ...c.insight, options: shuffle(c.insight.options, seed) } }),

  initialAnswer: (c) => ({ stage: 1, initial: { ...c.strategic }, value: "", insight: null, decision: null, rebalanced: { ...c.strategic } }),

  validate: (_c, a) =>
    a.stage !== 2 ? L.needStage
      : parse(a.value) === null || !a.insight || !a.decision ? L.needAll
      : sum(a.rebalanced) !== 100 ? L.needTotal : null,

  score: (c, a, explanation) => {
    const items: FeedbackItem[] = [];
    const strategicTxt = c.assets.map((x) => `${x.id === c.assets[0].id ? "" : " / "}${c.strategic[x.id]}`).join("");

    // Mandate compliance, both allocations.
    const allocScore = (w: Weights) => Math.max(0, 100 - 50 * breaches(w, c).length);
    for (const [label, w] of [[{ en: "Initial allocation", lt: "Pradinis paskirstymas" }, a.initial], [{ en: "Rebalanced allocation", lt: "Perbalansuotas paskirstymas" }, a.rebalanced]] as const) {
      const b = breaches(w, c);
      items.push({
        id: `limits-${label.en}`, label: { en: `${label.en}: mandate limits`, lt: `${label.lt}: įgaliojimo ribos` }, status: b.length ? "wrong" : "correct",
        given: c.assets.map((x) => `${w[x.id]}`).join(" / "),
        explanation: b.length
          ? { en: `Outside limits: ${b.map((x) => `${x.label.en} ${w[x.id]}% (limit ${c.limits[x.id][0]}–${c.limits[x.id][1]}%)`).join("; ")}. A mandate limit is a contractual obligation to the client, not a guideline.`,
              lt: `Viršytos ribos: ${b.map((x) => `${x.label.lt} ${w[x.id]} % (riba ${c.limits[x.id][0]}–${c.limits[x.id][1]} %)`).join("; ")}. Įgaliojimo riba – sutartinis įsipareigojimas klientui, o ne rekomendacija.` }
          : { en: "Every asset class is inside its mandate limits.", lt: "Visos turto klasės neviršija įgaliojimo ribų." },
      });
    }
    const compliance = Math.round((allocScore(a.initial) + allocScore(a.rebalanced)) / 2);

    // Valuation.
    const r = portfolioReturn(a.initial, c.assets);
    const trueValue = c.startValue * (1 + r / 100);
    const given = parse(a.value);
    const valueOk = given !== null && Math.abs(given - trueValue) <= 0.1;
    items.push({
      id: "value", label: L.valueQ, status: valueOk ? "correct" : "wrong", given: a.value || "–", expected: trueValue.toFixed(2),
      explanation: {
        en: `${c.startValue} × (1 + ${c.assets.map((x) => `${a.initial[x.id]}% × ${x.ret}%`).join(" + ")}) = ${c.startValue} × (1 ${r >= 0 ? "+" : "−"} ${Math.abs(r).toFixed(2)}%) = €${trueValue.toFixed(2)}m.`,
        lt: `${c.startValue} × (1 + ${c.assets.map((x) => `${a.initial[x.id]} % × ${x.ret} %`).join(" + ")}) = ${c.startValue} × (1 ${r >= 0 ? "+" : "−"} ${Math.abs(r).toFixed(2)} %) = ${trueValue.toFixed(2)} mln. €.`,
      },
    });

    // Rebalancing discipline.
    const d = distance(a.rebalanced, c.strategic);
    const drift = driftedWeights(a.initial, c.assets);
    const rebalance = Math.max(0, Math.min(100, Math.round(100 - 10 * Math.max(0, d - 2))));
    items.push({
      id: "rebalance", label: L.rebalance, status: rebalance >= 80 ? "correct" : rebalance > 0 ? "partial" : "wrong",
      given: c.assets.map((x) => `${a.rebalanced[x.id]}`).join(" / "), expected: strategicTxt,
      explanation: {
        en: `Your portfolio drifted to ${c.assets.map((x) => drift[x.id]).join(" / ")}. The mandate says to rebalance to strategic weights each year end; your allocation was ${d.toFixed(0)} percentage points away from them. Rebalancing after a fall means buying what has become cheap, which is uncomfortable and usually right.`,
        lt: `Jūsų portfelis pasislinko iki ${c.assets.map((x) => drift[x.id]).join(" / ")}. Įgaliojime nustatyta kiekvienų metų pabaigoje grįžti prie strateginių svorių; jūsų paskirstymas nuo jų skyrėsi ${d.toFixed(0)} procentiniais punktais. Perbalansuoti po kritimo reiškia pirkti tai, kas atpigo – tai nemalonu, bet dažniausiai teisinga.`,
      },
    });

    // Insight into what happened.
    const opt = c.insight.options.find((o) => o.id === a.insight);
    const right = c.insight.options.find((o) => o.correct)!;
    items.push({ id: "insight", label: c.insight.question, status: opt?.correct ? "correct" : "wrong", given: opt?.label, expected: right.label, explanation: opt?.correct ? right.explanation : { en: `${opt?.explanation.en ?? ""} ${right.explanation.en}`, lt: `${opt?.explanation.lt ?? ""} ${right.explanation.lt}` } });

    // Client handling.
    const dec = c.clientCall.decisions.find((x) => x.id === a.decision);
    if (dec) items.unshift({ id: "decision", label: dec.label, status: dec.score === 100 ? "correct" : dec.score > 0 ? "partial" : "wrong", explanation: dec.consequence });

    const bench = portfolioReturn(c.strategic, c.assets);
    const pct = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;
    return {
      criterionScores: {
        compliance, calculation: valueOk ? 100 : 0, rebalance,
        insight: opt?.correct ? 100 : 0, decision: dec?.score ?? 0,
        explanation: scoreExplanation(explanation, c.concepts).score,
      },
      items,
      metrics: [
        { label: { en: `Your return (${L.notScored.en})`, lt: `Jūsų grąža (${L.notScored.lt})` }, value: pct(r) },
        { label: { en: `Strategic benchmark (${L.notScored.en})`, lt: `Strateginis lyginamasis indeksas (${L.notScored.lt})` }, value: pct(bench) },
        { label: { en: "End value (€m)", lt: "Galutinė vertė (mln. €)" }, value: trueValue.toFixed(2) },
      ],
    };
  },

  View: ({ content: c, answer: a, setAnswer, locale, disabled }) => {
    const tx = (t: LocalizedText) => t[locale];
    const pct = (v: number, dp = 1) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmtNum(Math.abs(v), locale, dp)} %`;
    const total = (w: Weights) => sum(w);

    const sliders = (field: "initial" | "rebalanced") => {
      const w = a[field];
      const t = total(w);
      return (
        <div className="space-y-4">
          {c.assets.map((x) => {
            const [lo, hi] = c.limits[x.id];
            const out = w[x.id] < lo || w[x.id] > hi;
            const id = `${field}-${x.id}`;
            return (
              <div key={x.id}>
                <div className="flex justify-between gap-3 text-sm">
                  <label htmlFor={id} className="font-medium text-navy">{tx(x.label)}</label>
                  <span className={`font-mono font-semibold ${out ? "text-seal" : "text-navy"}`}>{w[x.id]}%</span>
                </div>
                <input id={id} type="range" min={0} max={100} step={1} value={w[x.id]} disabled={disabled}
                  aria-valuetext={`${w[x.id]}%`} onChange={(e) => setAnswer({ ...a, [field]: { ...w, [x.id]: Number(e.target.value) } })}
                  className="w-full accent-[var(--color-navy)]" />
                <p className="text-xs text-ink-muted">{tx(L.limit)}: {lo}–{hi}% · {tx(L.strategic)}: {c.strategic[x.id]}%{out && <span className="text-seal"> · {locale === "lt" ? "už ribų" : "outside limit"}</span>}</p>
              </div>
            );
          })}
          <p className={`text-sm font-semibold ${t === 100 ? "text-ledger" : "text-seal"}`} role="status" aria-live="polite">
            {tx(L.total)}: {t}%{t !== 100 && ` (${t > 100 ? "−" : "+"}${Math.abs(100 - t)})`}
          </p>
        </div>
      );
    };

    const info = (
      <div className="space-y-6">
        <Panel title={tx(c.event.title)} aside={<span className="badge badge-neutral whitespace-nowrap">{tx(c.event.asOf)}</span>}>
          <DataRows rows={c.event.facts.map(([k, v]) => [tx(k), tx(v)])} />
        </Panel>
        <Panel title={tx(L.mandate)}><DataRows rows={c.client.map(([k, v]) => [tx(k), tx(v)])} /></Panel>
        <p className="text-xs text-ink-muted">{tx(c.disclaimer)}</p>
      </div>
    );

    if (a.stage === 1) {
      return (
        <div className="grid gap-6 lg:grid-cols-2">
          {info}
          <Panel title={tx(L.allocate)}>
            <p className="text-sm text-ink-muted mb-4">{tx(L.allocateHint)}</p>
            {sliders("initial")}
            <button type="button" className="btn btn-primary mt-6 w-full" disabled={disabled || total(a.initial) !== 100}
              onClick={() => { setAnswer({ ...a, stage: 2, rebalanced: driftedWeights(a.initial, c.assets) }); window.scrollTo({ top: 0 }); }}>
              {tx(L.lock)}
            </button>
            <p className="mt-2 text-xs text-ink-muted">{total(a.initial) === 100 ? tx(L.lockHint) : tx(L.needTotal)}</p>
          </Panel>
        </div>
      );
    }

    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Panel title={tx(L.results)} aside={<span className="badge badge-neutral whitespace-nowrap">{tx(c.event.period)}</span>}>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-ink-muted border-b border-mist">
                  <th className="py-2 font-normal">{tx(L.asset)}</th><th className="py-2 font-normal text-right">{tx(L.weight)}</th>
                  <th className="py-2 font-normal text-right">{tx(L.ret)}</th>
                </tr></thead>
                <tbody>
                  {c.assets.map((x) => (
                    <tr key={x.id} className="border-b border-mist">
                      <td className="py-2">{tx(x.label)}</td>
                      <td className="py-2 text-right font-mono">{a.initial[x.id]}%</td>
                      <td className={`py-2 text-right font-mono ${x.ret < 0 ? "text-seal" : "text-ledger"}`}>{pct(x.ret)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-xs text-ink-muted">{tx(L.sources)}: {c.assets.map((x) => x.source).join("; ")}.</p>
          </Panel>
          <Panel title={tx(L.valueQ)}>
            <p id="value-hint" className="text-sm text-ink-muted">{tx(L.valueHint)}</p>
            <input aria-label={tx(L.valueQ)} aria-describedby="value-hint" inputMode="decimal" className="field mt-3 w-36 px-3 py-2 font-mono"
              disabled={disabled} value={a.value} onChange={(e) => setAnswer({ ...a, value: e.target.value })} />
          </Panel>
          <Panel title={tx(c.insight.question)}>
            <div className="space-y-2" role="radiogroup" aria-label={tx(c.insight.question)}>
              {c.insight.options.map((o) => (
                <OptionCard key={o.id} name="insight" value={o.id} disabled={disabled} checked={a.insight === o.id} onChange={(v) => setAnswer({ ...a, insight: v })} title={tx(o.label)} />
              ))}
            </div>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title={tx(c.clientCall.title)}>
            <p className="text-sm leading-relaxed bg-parchment rounded-md p-3">{tx(c.clientCall.prompt)}</p>
            <div className="mt-4 space-y-2" role="radiogroup" aria-label={tx(c.clientCall.title)}>
              {c.clientCall.decisions.map((d) => (
                <OptionCard key={d.id} name="client-call" value={d.id} disabled={disabled} checked={a.decision === d.id} onChange={(v) => setAnswer({ ...a, decision: v })} title={tx(d.label)} body={tx(d.body)} />
              ))}
            </div>
          </Panel>
          <Panel title={tx(L.rebalance)}>
            <p className="text-sm text-ink-muted mb-4">{tx(L.rebalanceHint)}</p>
            {sliders("rebalanced")}
          </Panel>
          <Panel title={tx(L.mandate)}><DataRows rows={c.client.map(([k, v]) => [tx(k), tx(v)])} /></Panel>
        </div>
      </div>
    );
  },
};
