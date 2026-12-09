import type { LocalizedText } from "../../data/types";
import { scoreExplanation } from "../explanation";
import { shuffle } from "../random";
import type { ChallengeKind, FeedbackItem } from "../types";
import { CheckRow, DataRows, OptionCard, Panel } from "../ui";

// AML / sanctions case review: read the file, investigate, flag, decide.

export interface RedFlagContent {
  documents: { id: string; title: LocalizedText; rows: [LocalizedText, LocalizedText][] }[];
  investigations: { id: string; label: LocalizedText; finding: LocalizedText; key: boolean; why: LocalizedText }[];
  flags: { id: string; text: LocalizedText; isRedFlag: boolean; explanation: LocalizedText }[];
  decisions: { id: string; label: LocalizedText; body: LocalizedText; score: number; consequence: LocalizedText }[];
  concepts: { id: string; stems: string[] }[];
}

export interface RedFlagAnswer {
  flagged: string[];
  investigated: string[];
  decision: string | null;
}

const L = {
  file: { en: "Case file", lt: "Bylos dokumentai" },
  investigate: { en: "Investigate", lt: "Tyrimas" },
  investigateHint: { en: "Run the checks you consider necessary before deciding.", lt: "Prieš priimdami sprendimą atlikite, jūsų nuomone, būtinus patikrinimus." },
  run: { en: "Run check", lt: "Atlikti" },
  flags: { en: "Red flags", lt: "Rizikos požymiai" },
  flagsHint: { en: "Select every statement that is a genuine red flag. Wrong selections cost points.", lt: "Pažymėkite kiekvieną teiginį, kuris yra tikras rizikos požymis. Klaidingi pasirinkimai mažina rezultatą." },
  decision: { en: "Your decision", lt: "Jūsų sprendimas" },
  needDecision: { en: "Choose a decision before submitting.", lt: "Prieš pateikdami pasirinkite sprendimą." },
  needFlag: { en: "Select at least one red flag.", lt: "Pažymėkite bent vieną rizikos požymį." },
  flagged: { en: "Flagged", lt: "Pažymėta" },
  notFlagged: { en: "Not flagged", lt: "Nepažymėta" },
  checkDone: { en: "Check run", lt: "Patikrinimas atliktas" },
  checkSkipped: { en: "Check not run", lt: "Patikrinimas neatliktas" },
};

export const redFlagKind: ChallengeKind<RedFlagContent, RedFlagAnswer> = {
  prepare: (content, seed) => ({ ...content, flags: shuffle(content.flags, seed) }),

  initialAnswer: () => ({ flagged: [], investigated: [], decision: null }),

  validate: (_c, a) => (!a.decision ? L.needDecision : a.flagged.length === 0 ? L.needFlag : null),

  score: (c, a, explanation) => {
    const truth = c.flags.filter((f) => f.isRedFlag);
    const tp = truth.filter((f) => a.flagged.includes(f.id)).length;
    const fp = c.flags.filter((f) => !f.isRedFlag && a.flagged.includes(f.id)).length;
    const flagScore = Math.max(0, Math.round(((tp - 0.5 * fp) / truth.length) * 100));

    const keyChecks = c.investigations.filter((i) => i.key);
    const invScore = Math.round((keyChecks.filter((i) => a.investigated.includes(i.id)).length / keyChecks.length) * 100);

    const decision = c.decisions.find((d) => d.id === a.decision);
    const best = c.decisions.reduce((m, d) => (d.score > m.score ? d : m), c.decisions[0]);
    const exp = scoreExplanation(explanation, c.concepts);

    const items: FeedbackItem[] = [];
    if (decision) {
      items.push({
        id: "decision",
        label: decision.label,
        status: decision.score === 100 ? "correct" : decision.score > 0 ? "partial" : "wrong",
        explanation: decision.id === best.id ? decision.consequence : { en: `${decision.consequence.en} Best call: ${best.label.en}. ${best.consequence.en}`, lt: `${decision.consequence.lt} Geriausias sprendimas: ${best.label.lt}. ${best.consequence.lt}` },
      });
    }
    for (const f of c.flags) {
      const picked = a.flagged.includes(f.id);
      if (f.isRedFlag) items.push({ id: f.id, label: f.text, status: picked ? "correct" : "missed", explanation: f.explanation });
      else if (picked) items.push({ id: f.id, label: f.text, status: "wrong", explanation: f.explanation });
    }
    for (const i of keyChecks) {
      items.push({ id: i.id, label: i.label, status: a.investigated.includes(i.id) ? "correct" : "missed", explanation: i.why });
    }

    return {
      criterionScores: { flags: flagScore, investigation: invScore, decision: decision?.score ?? 0, explanation: exp.score },
      items,
      metrics: [
        { label: { en: "Red flags found", lt: "Rasti požymiai" }, value: `${tp}/${truth.length}` },
        { label: { en: "False positives", lt: "Klaidingi požymiai" }, value: String(fp) },
      ],
    };
  },

  View: ({ content: c, answer: a, setAnswer, locale, disabled }) => {
    const tx = (t: LocalizedText) => t[locale];
    const toggle = (list: string[], id: string, on: boolean) => (on ? [...new Set([...list, id])] : list.filter((x) => x !== id));
    return (
      <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div className="space-y-6">
          <Panel title={tx(L.file)}>
            <div className="space-y-6">
              {c.documents.map((d) => (
                <div key={d.id}>
                  <h4 className="eyebrow">{tx(d.title)}</h4>
                  <div className="mt-2"><DataRows rows={d.rows.map(([k, v]) => [tx(k), tx(v)])} /></div>
                </div>
              ))}
            </div>
          </Panel>
          <Panel title={tx(L.investigate)}>
            <p className="text-sm text-ink-muted">{tx(L.investigateHint)}</p>
            <ul className="mt-4 space-y-3">
              {c.investigations.map((inv) => {
                const done = a.investigated.includes(inv.id);
                return (
                  <li key={inv.id} className="rounded-[var(--radius-control)] border border-mist p-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-navy">{tx(inv.label)}</span>
                      {!done && (
                        <button type="button" className="btn btn-secondary !min-h-9 !px-3 text-sm" disabled={disabled}
                          onClick={() => setAnswer({ ...a, investigated: [...a.investigated, inv.id] })}>
                          {tx(L.run)}
                        </button>
                      )}
                    </div>
                    {done && <p className="mt-2 text-sm bg-parchment rounded-md p-3" role="status">{tx(inv.finding)}</p>}
                  </li>
                );
              })}
            </ul>
          </Panel>
        </div>
        <div className="space-y-6">
          <Panel title={tx(L.flags)}>
            <p className="text-sm text-ink-muted">{tx(L.flagsHint)}</p>
            <div className="mt-4 space-y-2">
              {c.flags.map((f) => (
                <CheckRow key={f.id} disabled={disabled} checked={a.flagged.includes(f.id)}
                  onChange={(on) => setAnswer({ ...a, flagged: toggle(a.flagged, f.id, on) })}>
                  {tx(f.text)}
                </CheckRow>
              ))}
            </div>
          </Panel>
          <Panel title={tx(L.decision)}>
            <div className="space-y-2" role="radiogroup" aria-label={tx(L.decision)}>
              {c.decisions.map((d) => (
                <OptionCard key={d.id} name="aml-decision" value={d.id} disabled={disabled}
                  checked={a.decision === d.id} onChange={(v) => setAnswer({ ...a, decision: v })}
                  title={tx(d.label)} body={tx(d.body)} />
              ))}
            </div>
          </Panel>
        </div>
      </div>
    );
  },
};
