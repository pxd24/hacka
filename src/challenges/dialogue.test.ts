import { describe, expect, it } from "vitest";
import { retailModule } from "../content/modules/retail";
import { weightedScore } from "../content/modules";
import { currentNode, dialogueKind, maxPoints, type DialogueAnswer, type DialogueContent } from "./kinds/dialogue";

const def = retailModule.challenges.find((c) => c.kind === "dialogue")!;
const content = def.content as DialogueContent;
const total = (p: Record<string, number>) => Object.values(p).reduce((s, v) => s + v, 0);

/** Walk the conversation choosing by a rule. */
function walk(c: DialogueContent, choose: (opts: DialogueContent["nodes"][number]["options"]) => string): DialogueAnswer {
  const a: DialogueAnswer = { path: [] };
  for (let node = currentNode(c, a); node; node = currentNode(c, a)) a.path.push({ node: node.id, option: choose(node.options) });
  return a;
}
const explanation = "Asked about her needs and income first, checked affordability with a rate rise, kept an emergency buffer and avoided cross-selling.";

describe("customer dialogue", () => {
  const c = dialogueKind.prepare(content, 7);

  it("has a reachable end on every path and positive best scores", () => {
    const max = maxPoints(c);
    for (const k of c.criteria) expect(max[k]).toBeGreaterThan(0);
    const ids = new Set(c.nodes.map((n) => n.id));
    for (const n of c.nodes) for (const o of n.options) if (o.next) expect(ids.has(o.next)).toBe(true);
  });

  it("scores the best reply at every step as 100", () => {
    const a = walk(c, (opts) => opts.reduce((m, o) => (total(o.points) > total(m.points) ? o : m)).id);
    const r = dialogueKind.score(c, a, explanation);
    expect(weightedScore(def, r.criterionScores)).toBe(100);
    expect(r.metrics?.[0].value).toBe("0");
  });

  it("makes cross-selling and pressure score badly on conduct", () => {
    const a = walk(c, (opts) => opts.reduce((m, o) => ((o.points.conduct ?? 0) < (m.points.conduct ?? 0) ? o : m)).id);
    const r = dialogueKind.score(c, a, explanation);
    expect(r.criterionScores.conduct).toBe(0);
    expect(weightedScore(def, r.criterionScores)).toBeLessThan(40);
  });

  it("will not submit an unfinished conversation", () => {
    expect(dialogueKind.validate(c, { path: [] })).not.toBeNull();
    expect(dialogueKind.validate(c, { path: [{ node: c.start, option: c.nodes[0].options[0].id }] })).not.toBeNull();
  });

  it("shuffles reply order per seed without changing content", () => {
    const a = dialogueKind.prepare(content, 1).nodes[0].options.map((o) => o.id);
    const b = dialogueKind.prepare(content, 1).nodes[0].options.map((o) => o.id);
    expect(a).toEqual(b);
    expect([...a].sort()).toEqual(content.nodes[0].options.map((o) => o.id).sort());
  });
});
