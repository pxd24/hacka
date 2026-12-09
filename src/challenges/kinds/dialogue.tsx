import type { LocalizedText } from "../../data/types";
import { scoreExplanation } from "../explanation";
import { rng, shuffle } from "../random";
import type { ChallengeKind, FeedbackItem } from "../types";
import { DataRows, Panel } from "../ui";

// Deterministic branching customer conversation. Every reply carries explicit
// points per criterion (negative for cross-selling, pressure or misleading
// statements); scores are points earned ÷ the best achievable on any path.

export interface DialogueOption {
  id: string;
  text: LocalizedText;
  next: string | null;
  points: Record<string, number>;
  feedback: LocalizedText;
}
export interface DialogueNode { id: string; customer: LocalizedText; options: DialogueOption[] }

export interface DialogueContent {
  profileTitle: LocalizedText;
  profile: [LocalizedText, LocalizedText][];
  customerName: string;
  start: string;
  nodes: DialogueNode[];
  /** Criteria scored from dialogue points (explanation is scored separately). */
  criteria: string[];
  concepts: { id: string; stems: string[] }[];
}

export interface DialogueAnswer { path: { node: string; option: string }[] }

const L = {
  profile: { en: "What you know", lt: "Ką žinote" },
  conversation: { en: "Conversation", lt: "Pokalbis" },
  you: { en: "You", lt: "Jūs" },
  choose: { en: "Choose your reply", lt: "Pasirinkite atsakymą" },
  done: { en: "The conversation has ended. Write your justification below and submit.", lt: "Pokalbis baigtas. Žemiau parašykite pagrindimą ir pateikite." },
  unfinished: { en: "Finish the conversation before submitting.", lt: "Prieš pateikdami užbaikite pokalbį." },
  undo: { en: "Undo last reply", lt: "Atšaukti paskutinį atsakymą" },
};

const nodeMap = (c: DialogueContent) => new Map(c.nodes.map((n) => [n.id, n]));

/** Best achievable points per criterion over all complete paths. */
export function maxPoints(c: DialogueContent): Record<string, number> {
  const map = nodeMap(c);
  const memo = new Map<string, Record<string, number>>();
  const best = (id: string | null): Record<string, number> => {
    const zero = Object.fromEntries(c.criteria.map((k) => [k, 0]));
    if (!id) return zero;
    if (memo.has(id)) return memo.get(id)!;
    const node = map.get(id)!;
    const out = { ...zero };
    for (const k of c.criteria) {
      out[k] = Math.max(...node.options.map((o) => (o.points[k] ?? 0) + best(o.next)[k]));
    }
    memo.set(id, out);
    return out;
  };
  return best(c.start);
}

export function currentNode(c: DialogueContent, a: DialogueAnswer): DialogueNode | null {
  const map = nodeMap(c);
  if (a.path.length === 0) return map.get(c.start) ?? null;
  const last = a.path[a.path.length - 1];
  const next = map.get(last.node)?.options.find((o) => o.id === last.option)?.next ?? null;
  return next ? map.get(next) ?? null : null;
}

export const dialogueKind: ChallengeKind<DialogueContent, DialogueAnswer> = {
  prepare: (c, seed) => {
    const r = rng(seed);
    return { ...c, nodes: c.nodes.map((n) => ({ ...n, options: shuffle(n.options, Math.floor(r() * 2 ** 31)) })) };
  },
  initialAnswer: () => ({ path: [] }),
  validate: (c, a) => (a.path.length === 0 || currentNode(c, a) !== null ? L.unfinished : null),

  score: (c, a, explanation) => {
    const map = nodeMap(c);
    const max = maxPoints(c);
    const got = Object.fromEntries(c.criteria.map((k) => [k, 0]));
    const items: FeedbackItem[] = [];
    for (const step of a.path) {
      const node = map.get(step.node)!;
      const opt = node.options.find((o) => o.id === step.option)!;
      for (const k of c.criteria) got[k] += opt.points[k] ?? 0;
      const total = Object.values(opt.points).reduce((s, v) => s + v, 0);
      const bestTotal = Math.max(...node.options.map((o) => Object.values(o.points).reduce((s, v) => s + v, 0)));
      items.push({
        id: `${node.id}-${opt.id}`, label: node.customer,
        status: total === bestTotal ? "correct" : total > 0 ? "partial" : "wrong",
        given: opt.text, explanation: opt.feedback,
      });
    }
    const criterionScores: Record<string, number> = Object.fromEntries(
      c.criteria.map((k) => [k, max[k] > 0 ? Math.max(0, Math.min(100, Math.round((got[k] / max[k]) * 100))) : 100]),
    );
    criterionScores.explanation = scoreExplanation(explanation, c.concepts).score;
    const crossSells = a.path.filter((s) => (map.get(s.node)!.options.find((o) => o.id === s.option)!.points.conduct ?? 0) < 0).length;
    return {
      criterionScores, items,
      metrics: [{ label: { en: "Replies that harmed conduct", lt: "Elgesio taisykles pažeidę atsakymai" }, value: String(crossSells) }],
    };
  },

  View: ({ content: c, answer: a, setAnswer, locale, disabled }) => {
    const tx = (t: LocalizedText) => t[locale];
    const map = nodeMap(c);
    const node = currentNode(c, a);
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel title={tx(c.profileTitle)}><DataRows rows={c.profile.map(([k, v]) => [tx(k), tx(v)])} /></Panel>
        <Panel title={tx(L.conversation)} aside={a.path.length > 0 && !disabled ? (
          <button type="button" className="text-sm font-semibold text-slate underline" onClick={() => setAnswer({ path: a.path.slice(0, -1) })}>{tx(L.undo)}</button>
        ) : undefined}>
          <ol className="space-y-3" aria-live="polite">
            {a.path.map((s, i) => {
              const n = map.get(s.node)!;
              const o = n.options.find((x) => x.id === s.option)!;
              return (
                <li key={i} className="space-y-2">
                  <p className="max-w-[85%] rounded-2xl rounded-bl-sm bg-mist px-4 py-3 text-sm"><span className="block text-xs font-semibold text-ink-muted">{c.customerName}</span>{tx(n.customer)}</p>
                  <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-navy text-white px-4 py-3 text-sm"><span className="block text-xs font-semibold text-silver">{tx(L.you)}</span>{tx(o.text)}</p>
                </li>
              );
            })}
            {node && (
              <li>
                <p className="max-w-[85%] rounded-2xl rounded-bl-sm bg-mist px-4 py-3 text-sm"><span className="block text-xs font-semibold text-ink-muted">{c.customerName}</span>{tx(node.customer)}</p>
              </li>
            )}
          </ol>
          {node ? (
            <div className="mt-5 space-y-2" role="group" aria-labelledby="reply-heading">
              <p id="reply-heading" className="text-sm font-semibold text-navy">{tx(L.choose)}</p>
              {node.options.map((o) => (
                <button key={o.id} type="button" disabled={disabled} data-option={o.id}
                  className="block w-full text-left rounded-[var(--radius-control)] border border-mist bg-white p-4 text-sm text-ink hover:border-navy hover:bg-parchment transition-colors disabled:opacity-60"
                  onClick={() => setAnswer({ path: [...a.path, { node: node.id, option: o.id }] })}>
                  {tx(o.text)}
                </button>
              ))}
            </div>
          ) : (
            <p className="mt-5 text-sm text-ledger font-semibold" role="status">{tx(L.done)}</p>
          )}
        </Panel>
      </div>
    );
  },
};
