import type { LocalizedText } from "../../data/types";
import { scoreExplanation } from "../explanation";
import { pick, rng, round } from "../random";
import type { ChallengeKind, FeedbackItem } from "../types";
import { DataRows, OptionCard, Panel, fmtEur, fmtNum } from "../ui";

// Covenant breach triage. Figures are generated per attempt from a seed,
// then the answer key is computed from those same figures, so the key is
// always consistent with what the employee sees.

export interface CovenantFigures {
  ebitda: number; da: number; ebit: number; interest: number;
  claimedAddback: number; permittedAddback: number;
  totalDebt: number; cash: number; netDebt: number; undrawnRcf: number;
}

export interface CovenantKey { icr: number; nde: number; liquidity: number; reportedIcr: number }

export interface CovenantContent {
  borrower: [LocalizedText, LocalizedText][];
  minIcr: number;          // e.g. 2.5
  maxNde: number;          // e.g. 3.5
  minLiquidity: number;    // €m
  addbackCapPct: number;   // permitted one-off add-backs, % of EBITDA
  decisions: { id: string; label: LocalizedText; body: LocalizedText; score: number; consequence: LocalizedText }[];
  concepts: { id: string; stems: string[] }[];
  figures?: CovenantFigures;
  key?: CovenantKey;
}

type Status = "ok" | "breach" | null;
export interface CovenantAnswer {
  icr: string; nde: string; liquidity: string;
  status: { icr: Status; nde: Status; liquidity: Status };
  adjustmentIssue: boolean | null;
  decision: string | null;
}

export function computeKey(f: CovenantFigures): CovenantKey {
  return {
    icr: round((f.ebit + f.permittedAddback) / f.interest, 2),
    nde: round(f.netDebt / f.ebitda, 2),
    liquidity: round(f.cash + f.undrawnRcf, 2),
    reportedIcr: round((f.ebit + f.claimedAddback) / f.interest, 2),
  };
}

/** Programmatic check that a generated case teaches what it is meant to. */
export function isValidCase(c: CovenantContent, f: CovenantFigures): boolean {
  const k = computeKey(f);
  return k.icr < c.minIcr - 0.03 && k.icr >= c.minIcr - 0.35   // genuine but modest ICR breach
    && k.reportedIcr >= c.minIcr                                // borrower's own figure looks compliant
    && f.claimedAddback > f.permittedAddback                    // because of an over-cap add-back
    && k.nde <= c.maxNde - 0.15 && k.liquidity >= c.minLiquidity + 0.3
    && Math.abs(f.ebit - (f.ebitda - f.da)) < 1e-9 && Math.abs(f.netDebt - (f.totalDebt - f.cash)) < 1e-9;
}

export function generateFigures(c: CovenantContent, seed: number): CovenantFigures {
  const r = rng(seed);
  for (let tries = 0; tries < 500; tries++) {
    const ebitda = pick(r, 5.4, 7.8, 0.1);
    const da = round(ebitda * pick(r, 0.24, 0.32, 0.01), 2);
    const ebit = round(ebitda - da, 2);
    const targetIcr = pick(r, 2.2, 2.44, 0.01);
    const interest = round(ebit / targetIcr, 2);
    const cap = round(ebitda * c.addbackCapPct / 100, 2);
    const claimed = round(Math.max(cap + 0.05, c.minIcr * interest - ebit + pick(r, 0.04, 0.2, 0.01)), 2);
    const cash = pick(r, 1.6, 3.2, 0.1);
    const netDebt = round(ebitda * pick(r, 2.7, 3.25, 0.01), 1);
    const f: CovenantFigures = {
      ebitda, da, ebit, interest, claimedAddback: claimed, permittedAddback: Math.min(claimed, cap),
      totalDebt: round(netDebt + cash, 1), cash, netDebt, undrawnRcf: 0.5,
    };
    f.netDebt = round(f.totalDebt - f.cash, 1);
    if (isValidCase(c, f)) return f;
  }
  throw new Error("Could not generate a valid covenant case");
}

const parse = (s: string) => {
  const n = Number(s.replace(",", ".").replace(/[^\d.-]/g, ""));
  return s.trim() === "" || Number.isNaN(n) ? null : n;
};

const L = {
  borrower: { en: "Borrower", lt: "Skolininkas" },
  terms: { en: "Facility agreement: financial covenants", lt: "Kredito sutartis: finansiniai kovenantai" },
  cert: { en: "Quarterly compliance certificate (submitted by borrower, last 12 months)", lt: "Ketvirtinis atitikties sertifikatas (pateikė skolininkas, paskutiniai 12 mėn.)" },
  work: { en: "Your calculations", lt: "Jūsų skaičiavimai" },
  workHint: { en: "Recalculate each covenant from the certificate figures and the agreement's definitions. Do not copy the borrower's ratio.", lt: "Perskaičiuokite kiekvieną kovenantą pagal sertifikato duomenis ir sutarties apibrėžimus. Nekopijuokite skolininko rodiklio." },
  ok: { en: "Compliant", lt: "Atitinka" },
  breach: { en: "Breach", lt: "Pažeista" },
  adj: { en: "Is the borrower's adjusted EBIT acceptable under the agreement?", lt: "Ar skolininko koreguotas EBIT priimtinas pagal sutartį?" },
  adjYes: { en: "Yes, acceptable", lt: "Taip, priimtinas" },
  adjNo: { en: "No, the add-back exceeds the permitted cap", lt: "Ne, koregavimas viršija leistiną ribą" },
  decision: { en: "Your decision", lt: "Jūsų sprendimas" },
  incomplete: { en: "Enter all three figures, mark each covenant, answer the adjustment question and choose a decision.", lt: "Įveskite visus tris skaičius, įvertinkite kiekvieną kovenantą, atsakykite į koregavimo klausimą ir pasirinkite sprendimą." },
};

const statusText = (value: string, s: Status): LocalizedText => ({
  en: `${value} · ${s === "ok" ? L.ok.en : s === "breach" ? L.breach.en : "–"}`,
  lt: `${value} · ${s === "ok" ? L.ok.lt : s === "breach" ? L.breach.lt : "–"}`,
});

const covenantLabel = (id: "icr" | "nde" | "liquidity"): LocalizedText => ({
  icr: { en: "Interest Coverage Ratio (x)", lt: "Palūkanų padengimo rodiklis (x)" },
  nde: { en: "Net Debt / EBITDA (x)", lt: "Grynoji skola / EBITDA (x)" },
  liquidity: { en: "Liquidity (€m)", lt: "Likvidumas (mln. €)" },
}[id]);

export const covenantKind: ChallengeKind<CovenantContent, CovenantAnswer> = {
  prepare: (c, seed) => {
    const figures = generateFigures(c, seed);
    return { ...c, figures, key: computeKey(figures) };
  },

  initialAnswer: () => ({ icr: "", nde: "", liquidity: "", status: { icr: null, nde: null, liquidity: null }, adjustmentIssue: null, decision: null }),

  validate: (_c, a) =>
    [a.icr, a.nde, a.liquidity].some((v) => parse(v) === null) || Object.values(a.status).some((s) => s === null) || a.adjustmentIssue === null || !a.decision
      ? L.incomplete : null,

  score: (c, a, explanation) => {
    const k = c.key!, f = c.figures!;
    const ids = ["icr", "nde", "liquidity"] as const;
    const tol = { icr: 0.02, nde: 0.02, liquidity: 0.05 };
    const truthStatus = { icr: k.icr >= c.minIcr ? "ok" : "breach", nde: k.nde <= c.maxNde ? "ok" : "breach", liquidity: k.liquidity >= c.minLiquidity ? "ok" : "breach" } as const;
    const items: FeedbackItem[] = [];

    let calcHits = 0, statusHits = 0;
    for (const id of ids) {
      const given = parse(a[id]);
      const ok = given !== null && Math.abs(given - k[id]) <= tol[id];
      if (ok) calcHits++;
      const st = a.status[id] === truthStatus[id];
      if (st) statusHits++;
      const working: Record<typeof id, LocalizedText> = {
        icr: {
          en: `(EBIT ${f.ebit.toFixed(2)} + permitted add-back ${f.permittedAddback.toFixed(2)}) ÷ interest ${f.interest.toFixed(2)} = ${k.icr.toFixed(2)}x vs minimum ${c.minIcr.toFixed(2)}x. The add-back is capped at ${c.addbackCapPct}% of EBITDA (${f.permittedAddback.toFixed(2)}), not the ${f.claimedAddback.toFixed(2)} the borrower used.`,
          lt: `(EBIT ${f.ebit.toFixed(2)} + leistinas koregavimas ${f.permittedAddback.toFixed(2)}) ÷ palūkanos ${f.interest.toFixed(2)} = ${k.icr.toFixed(2)}x, kai minimumas ${c.minIcr.toFixed(2)}x. Koregavimas ribojamas ${c.addbackCapPct}% EBITDA (${f.permittedAddback.toFixed(2)}), o ne ${f.claimedAddback.toFixed(2)}, kaip naudojo skolininkas.`,
        },
        nde: {
          en: `Net debt (${f.totalDebt.toFixed(1)} − cash ${f.cash.toFixed(1)} = ${f.netDebt.toFixed(1)}) ÷ EBITDA ${f.ebitda.toFixed(1)} = ${k.nde.toFixed(2)}x vs maximum ${c.maxNde.toFixed(2)}x.`,
          lt: `Grynoji skola (${f.totalDebt.toFixed(1)} − grynieji ${f.cash.toFixed(1)} = ${f.netDebt.toFixed(1)}) ÷ EBITDA ${f.ebitda.toFixed(1)} = ${k.nde.toFixed(2)}x, kai maksimumas ${c.maxNde.toFixed(2)}x.`,
        },
        liquidity: {
          en: `Cash ${f.cash.toFixed(1)} + undrawn revolving facility ${f.undrawnRcf.toFixed(1)} = €${k.liquidity.toFixed(2)}m vs minimum €${c.minLiquidity.toFixed(1)}m.`,
          lt: `Grynieji ${f.cash.toFixed(1)} + nepanaudota kredito linija ${f.undrawnRcf.toFixed(1)} = ${k.liquidity.toFixed(2)} mln. €, kai minimumas ${c.minLiquidity.toFixed(1)} mln. €.`,
        },
      };
      items.push({
        id, label: covenantLabel(id),
        status: ok && st ? "correct" : ok || st ? "partial" : "wrong",
        given: statusText(a[id] || "–", a.status[id]),
        expected: statusText(k[id].toFixed(2), truthStatus[id]),
        explanation: working[id],
      });
    }
    const adjOk = a.adjustmentIssue === true;
    items.push({
      id: "adjustment", label: L.adj, status: adjOk ? "correct" : "wrong",
      explanation: {
        en: `The certificate reports ${k.reportedIcr.toFixed(2)}x by adding back ${f.claimedAddback.toFixed(2)} of one-off costs. The agreement caps such add-backs at ${c.addbackCapPct}% of EBITDA, so the certificate overstates compliance. Always recalculate rather than accept the borrower's figure.`,
        lt: `Sertifikate nurodyta ${k.reportedIcr.toFixed(2)}x, pridėjus ${f.claimedAddback.toFixed(2)} vienkartinių išlaidų. Sutartis tokius koregavimus riboja ${c.addbackCapPct}% EBITDA, todėl sertifikatas pervertina atitiktį. Visada perskaičiuokite, o ne priimkite skolininko skaičių.`,
      },
    });

    const decision = c.decisions.find((d) => d.id === a.decision);
    if (decision) items.unshift({ id: "decision", label: decision.label, status: decision.score === 100 ? "correct" : decision.score > 0 ? "partial" : "wrong", explanation: decision.consequence });
    const exp = scoreExplanation(explanation, c.concepts);

    return {
      criterionScores: {
        calculation: Math.round((calcHits / 3) * 100),
        assessment: Math.round(((statusHits + (adjOk ? 1 : 0)) / 4) * 100),
        decision: decision?.score ?? 0,
        explanation: exp.score,
      },
      items,
      metrics: [
        { label: { en: "Correct ICR", lt: "Teisingas ICR" }, value: `${k.icr.toFixed(2)}x` },
        { label: { en: "Borrower-reported ICR", lt: "Skolininko nurodytas ICR" }, value: `${k.reportedIcr.toFixed(2)}x` },
      ],
    };
  },

  View: ({ content: c, answer: a, setAnswer, locale, disabled }) => {
    const tx = (t: LocalizedText) => t[locale];
    const f = c.figures!, k = c.key!;
    const n = (v: number, dp = 2) => fmtNum(v, locale, dp);
    const ids = ["icr", "nde", "liquidity"] as const;
    return (
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <Panel title={tx(L.borrower)}><DataRows rows={c.borrower.map(([x, y]) => [tx(x), tx(y)])} /></Panel>
          <Panel title={tx(L.terms)}>
            <DataRows rows={[
              [tx({ en: "Interest Coverage Ratio", lt: "Palūkanų padengimo rodiklis" }), `≥ ${n(c.minIcr)}x`],
              [tx({ en: "Definition", lt: "Apibrėžimas" }), tx({ en: `(EBIT + permitted one-off add-backs) ÷ interest expense. One-off add-backs are capped at ${c.addbackCapPct}% of EBITDA.`, lt: `(EBIT + leistini vienkartiniai koregavimai) ÷ palūkanų sąnaudos. Vienkartiniai koregavimai ribojami ${c.addbackCapPct}% EBITDA.` })],
              [tx({ en: "Net Debt / EBITDA", lt: "Grynoji skola / EBITDA" }), `≤ ${n(c.maxNde)}x`],
              [tx({ en: "Definition", lt: "Apibrėžimas" }), tx({ en: "(Total financial debt − cash) ÷ EBITDA", lt: "(Visa finansinė skola − grynieji pinigai) ÷ EBITDA" })],
              [tx({ en: "Minimum liquidity", lt: "Minimalus likvidumas" }), `≥ ${fmtEur(c.minLiquidity, locale)}`],
              [tx({ en: "Definition", lt: "Apibrėžimas" }), tx({ en: "Cash + undrawn committed revolving facility", lt: "Grynieji pinigai + nepanaudota įsipareigota kredito linija" })],
            ]} /></Panel>
          <Panel title={tx(L.cert)}>
            <DataRows rows={[
              ["EBITDA", fmtEur(f.ebitda, locale, 2)],
              [tx({ en: "Depreciation & amortisation", lt: "Nusidėvėjimas ir amortizacija" }), fmtEur(f.da, locale, 2)],
              ["EBIT", fmtEur(f.ebit, locale, 2)],
              [tx({ en: "One-off restructuring costs added back", lt: "Pridėtos vienkartinės restruktūrizavimo išlaidos" }), fmtEur(f.claimedAddback, locale, 2)],
              [tx({ en: "Interest expense", lt: "Palūkanų sąnaudos" }), fmtEur(f.interest, locale, 2)],
              [tx({ en: "Total financial debt", lt: "Visa finansinė skola" }), fmtEur(f.totalDebt, locale)],
              [tx({ en: "Cash", lt: "Grynieji pinigai" }), fmtEur(f.cash, locale)],
              [tx({ en: "Undrawn revolving facility", lt: "Nepanaudota kredito linija" }), fmtEur(f.undrawnRcf, locale)],
              [tx({ en: "Borrower's reported ICR", lt: "Skolininko nurodytas ICR" }), `${n(k.reportedIcr)}x`],
              [tx({ en: "Borrower's statement", lt: "Skolininko pareiškimas" }), tx({ en: "“All financial covenants are complied with.”", lt: "„Visi finansiniai kovenantai vykdomi.“" })],
            ]} />
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title={tx(L.work)}>
            <p className="text-sm text-ink-muted">{tx(L.workHint)}</p>
            <div className="mt-4 space-y-4">
              {ids.map((id) => (
                <fieldset key={id} className="rounded-[var(--radius-control)] border border-mist p-4" disabled={disabled}>
                  <legend className="px-1 text-sm font-semibold text-navy">{tx(covenantLabel(id))}</legend>
                  <div className="flex flex-wrap items-center gap-3">
                    <input inputMode="decimal" aria-label={tx(covenantLabel(id))} className="field w-28 px-3 py-2 font-mono"
                      value={a[id]} onChange={(e) => setAnswer({ ...a, [id]: e.target.value })} />
                    {(["ok", "breach"] as const).map((s) => (
                      <label key={s} className={`badge cursor-pointer !px-3 !py-1.5 border ${a.status[id] === s ? (s === "ok" ? "border-ledger bg-ledger-soft text-ledger" : "border-seal bg-seal-soft text-seal") : "border-mist bg-white text-ink-muted"}`}>
                        <input type="radio" className="sr-only" name={`st-${id}`} checked={a.status[id] === s}
                          onChange={() => setAnswer({ ...a, status: { ...a.status, [id]: s } })} />
                        {tx(L[s])}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
              <fieldset className="rounded-[var(--radius-control)] border border-mist p-4 space-y-2" disabled={disabled}>
                <legend className="px-1 text-sm font-semibold text-navy">{tx(L.adj)}</legend>
                <OptionCard name="adj" value="no" checked={a.adjustmentIssue === false} onChange={() => setAnswer({ ...a, adjustmentIssue: false })} title={tx(L.adjYes)} disabled={disabled} />
                <OptionCard name="adj" value="yes" checked={a.adjustmentIssue === true} onChange={() => setAnswer({ ...a, adjustmentIssue: true })} title={tx(L.adjNo)} disabled={disabled} />
              </fieldset>
            </div>
          </Panel>
          <Panel title={tx(L.decision)}>
            <div className="space-y-2" role="radiogroup" aria-label={tx(L.decision)}>
              {c.decisions.map((d) => (
                <OptionCard key={d.id} name="cov-decision" value={d.id} disabled={disabled} checked={a.decision === d.id}
                  onChange={(v) => setAnswer({ ...a, decision: v })} title={tx(d.label)} body={tx(d.body)} />
              ))}
            </div>
          </Panel>
        </div>
      </div>
    );
  },
};
