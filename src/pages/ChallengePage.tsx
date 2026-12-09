import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Container } from "../components/Layout";
import { getSupervisorFeedback } from "../ai/client";
import type { SupervisorFeedback } from "../ai/contract";
import { EXPLANATION_MIN_CHARS, explanationRuleText } from "../challenges/explanation";
import { newSeed } from "../challenges/random";
import { challengeKinds } from "../challenges/registry";
import type { FeedbackItem, ScoreResult } from "../challenges/types";
import { localizeDecimals } from "../challenges/ui";
import { allChallenges, findChallenge, findModule, weightedScore, xpFor } from "../content/modules";
import { repository } from "../data";
import type { ChallengeDef, LocalizedText } from "../data/types";
import { useI18n } from "../i18n";
import type { MessageKey } from "../i18n/en";
import { useDemo } from "../state/demo";
import { useMyAttempts } from "../state/progress";

type Phase = "intro" | "active" | "result";

const statusStyle: Record<FeedbackItem["status"], string> = {
  correct: "badge-correct", partial: "badge-gold", wrong: "badge-wrong", missed: "badge-wrong", info: "badge-neutral",
};

function useCountdown(seconds: number | undefined, running: boolean, onExpire: () => void) {
  const [left, setLeft] = useState(seconds ?? 0);
  const expired = useRef(false);
  const cb = useRef(onExpire);
  cb.current = onExpire;
  useEffect(() => { setLeft(seconds ?? 0); expired.current = false; }, [seconds, running]);
  useEffect(() => {
    if (!seconds || !running) return;
    const end = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const s = Math.max(0, Math.round((end - Date.now()) / 1000));
      setLeft(s);
      if (s === 0 && !expired.current) { expired.current = true; cb.current(); }
    }, 500);
    return () => clearInterval(id);
  }, [seconds, running]);
  return left;
}

export function ChallengePage() {
  const { challengeId = "" } = useParams();
  const challenge = findChallenge(challengeId);
  const { t } = useI18n();
  if (!challenge) {
    return <Container><h1 className="font-display text-3xl">{t("ch.notFound")}</h1><Link to="/app" className="btn btn-secondary mt-4">{t("mod.back")}</Link></Container>;
  }
  // Remount on challenge change so all state resets.
  return <ChallengeRunner key={challenge.id} challenge={challenge} />;
}

function ChallengeRunner({ challenge }: { challenge: ChallengeDef }) {
  const { t, tx, locale } = useI18n();
  const { bank, employeeId } = useDemo();
  const { attempts, best, reload } = useMyAttempts();
  const kind = challengeKinds[challenge.kind];
  const mod = findModule(challenge.moduleId);

  const [phase, setPhase] = useState<Phase>("intro");
  const [seed, setSeed] = useState(newSeed);
  const content = useMemo(() => kind.prepare(challenge.content, seed), [kind, challenge.content, seed]);
  const [answer, setAnswer] = useState(() => kind.initialAnswer(content));
  const [explanation, setExplanation] = useState("");
  const [startedAt, setStartedAt] = useState("");
  const [error, setError] = useState<LocalizedText | null>(null);
  const [result, setResult] = useState<{ score: number; xp: number; detail: ScoreResult; timedOut: boolean } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [supervisor, setSupervisor] = useState<SupervisorFeedback | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  const history = attempts.filter((a) => a.challengeId === challenge.id);

  const start = () => {
    const s = newSeed();
    const prepared = kind.prepare(challenge.content, s);
    setSeed(s);
    setAnswer(kind.initialAnswer(prepared));
    setExplanation("");
    setError(null);
    setResult(null);
    setSupervisor(null);
    setSaveError(null);
    setStartedAt(new Date().toISOString());
    setPhase("active");
    if (fullscreen && document.fullscreenEnabled) void document.documentElement.requestFullscreen().catch(() => {});
    window.scrollTo({ top: 0 });
  };

  const submit = async (timedOut = false) => {
    if (!timedOut) {
      const invalid = kind.validate(content, answer)
        ?? (challenge.requiresExplanation && explanation.trim().length < EXPLANATION_MIN_CHARS
          ? { en: `Write a justification of at least ${EXPLANATION_MIN_CHARS} characters.`, lt: `Parašykite bent ${EXPLANATION_MIN_CHARS} simbolių pagrindimą.` }
          : null);
      if (invalid) { setError(invalid); return; }
    }
    setSubmitting(true);
    const detail = kind.score(content, answer, explanation);
    const score = weightedScore(challenge, detail.criterionScores);
    const xp = xpFor(challenge, score);
    setResult({ score, xp, detail, timedOut });
    setPhase("result");
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    window.scrollTo({ top: 0 });

    if (bank && employeeId) {
      try {
        await repository.saveAttempt({
          id: crypto.randomUUID(), bankId: bank.id, employeeId, challengeId: challenge.id,
          startedAt, submittedAt: new Date().toISOString(),
          answers: { seed, answer, timedOut }, explanation: explanation || undefined,
          criterionScores: detail.criterionScores, score, xpAwarded: xp,
        });
        await reload();
      } catch (e) {
        setSaveError(e instanceof Error ? e.message : String(e));
      }
    }

    const next = nextActivities(challenge, (id) => best(id)?.score ?? (id === challenge.id ? score : null));
    getSupervisorFeedback({
      locale, challengeId: challenge.id, challengeTitle: tx(challenge.title),
      criteria: challenge.rubric.map((r) => ({ id: r.id, label: tx(r.label), score: detail.criterionScores[r.id] ?? 0, weight: r.weight })),
      totalScore: score, explanation,
      nextActivities: next.map((c) => ({ id: c.id, title: tx(c.title) })),
    }).then(setSupervisor);
    setSubmitting(false);
  };

  const left = useCountdown(challenge.timeLimitSec, phase === "active", () => void submit(true));
  const View = kind.View;

  return (
    <Container>
      {mod && <Link to={`/app/module/${mod.id}`} className="text-sm font-semibold no-underline">← {t("ch.back")}</Link>}
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          {mod && <p className="eyebrow">{tx(mod.title)}</p>}
          <h1 className="font-display text-3xl sm:text-4xl mt-2">{tx(challenge.title)}</h1>
        </div>
        {phase === "active" && challenge.timeLimitSec && (
          <p className={`card px-4 py-2 font-mono text-lg ${left < 120 ? "text-seal" : "text-navy"}`} role="timer" aria-live={left < 60 ? "assertive" : "off"}>
            <span className="sr-only">{t("ch.timeLeft")}: </span>
            {String(Math.floor(left / 60)).padStart(2, "0")}:{String(left % 60).padStart(2, "0")}
          </p>
        )}
      </div>

      {phase === "intro" && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="space-y-6">
            <p className="text-lg leading-relaxed">{tx(challenge.brief)}</p>
            <section className="card p-5 sm:p-6">
              <h2 className="font-semibold text-navy">{t("ch.howScored")}</h2>
              <ul className="mt-3 space-y-2 text-sm">
                {challenge.rubric.map((r) => (
                  <li key={r.id} className="flex justify-between gap-4 border-b border-mist pb-2"><span>{tx(r.label)}</span><span className="font-semibold text-navy">{Math.round(r.weight * 100)}%</span></li>
                ))}
              </ul>
              {challenge.requiresExplanation && <p className="mt-3 text-xs text-ink-muted">{tx(explanationRuleText)}</p>}
            </section>
          </div>
          <div className="space-y-6">
            <section className="card p-5 sm:p-6">
              <h2 className="font-semibold text-navy">{t("ch.integrity")}</h2>
              <ul className="mt-3 space-y-2 text-sm list-disc pl-5">
                <li>{t("ch.integrity.variation")}</li>
                {challenge.requiresExplanation && <li>{t("ch.integrity.explain")}</li>}
                <li>{t("ch.integrity.accuracy")}</li>
                {challenge.timeLimitSec && <li>{t("ch.integrity.timed", { n: challenge.timeLimitSec / 60 })}</li>}
              </ul>
              <label className="mt-4 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={fullscreen} onChange={(e) => setFullscreen(e.target.checked)} className="accent-[var(--color-navy)]" />
                {t("ch.fullscreen")}
              </label>
              <button type="button" className="btn btn-primary mt-5 w-full" onClick={start}>{t("ch.start")}</button>
            </section>
            {history.length > 0 && (
              <section className="card p-5 sm:p-6">
                <h2 className="font-semibold text-navy">{t("ch.history")}</h2>
                <ul className="mt-3 space-y-1 text-sm">
                  {history.slice(0, 5).map((a) => (
                    <li key={a.id} className="flex justify-between"><span className="text-ink-muted">{new Date(a.submittedAt).toLocaleString(locale === "lt" ? "lt-LT" : "en-GB")}</span><span className="font-semibold">{a.score}/100</span></li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        </div>
      )}

      {phase === "active" && (
        <div className="mt-6 space-y-6">
          <View content={content} answer={answer} setAnswer={(a: unknown) => { setAnswer(a); setError(null); }} locale={locale} disabled={submitting} />
          {challenge.requiresExplanation && (
            <section className="card p-5 sm:p-6">
              <label htmlFor="explanation" className="font-semibold text-navy">{t("ch.explanation")}</label>
              <p className="text-sm text-ink-muted mt-1">{t("ch.explanationHint")}</p>
              <textarea id="explanation" rows={5} className="field mt-3 w-full p-3 text-sm" value={explanation}
                onChange={(e) => { setExplanation(e.target.value); setError(null); }} />
              <p className="mt-1 text-xs text-ink-muted">{t("ch.chars", { n: explanation.trim().length })} · {tx(explanationRuleText)}</p>
            </section>
          )}
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" className="btn btn-primary" onClick={() => void submit()} disabled={submitting}>
              {submitting ? t("ch.submitting") : t("ch.submit")}
            </button>
            {error && <p role="alert" className="text-sm text-seal">{tx(error)}</p>}
          </div>
        </div>
      )}

      {phase === "result" && result && (
        <ResultView challenge={challenge} result={result} saveError={saveError} supervisor={supervisor} onRetry={start} />
      )}
    </Container>
  );
}

function nextActivities(current: ChallengeDef, scoreOf: (id: string) => number | null): ChallengeDef[] {
  const sameModule = allChallenges.filter((c) => c.moduleId === current.moduleId && c.id !== current.id);
  const notMastered = sameModule.filter((c) => (scoreOf(c.id) ?? 0) < 80);
  const others = allChallenges.filter((c) => c.moduleId !== current.moduleId);
  return [...notMastered.filter((c) => !c.optional), ...notMastered.filter((c) => c.optional), ...others];
}

function ResultView({ challenge, result, saveError, supervisor, onRetry }: {
  challenge: ChallengeDef; result: { score: number; xp: number; detail: ScoreResult; timedOut: boolean };
  saveError: string | null; supervisor: SupervisorFeedback | null; onRetry: () => void;
}) {
  const { t, tx: rawTx, locale } = useI18n();
  const tx = (v: LocalizedText) => localizeDecimals(rawTx(v), locale);
  const asText = (v: string | LocalizedText) => localizeDecimals(typeof v === "string" ? v : rawTx(v), locale);
  const next = supervisor?.nextActivityId ? findChallenge(supervisor.nextActivityId) : null;
  const band = result.score >= 80 ? "text-ledger" : result.score >= 50 ? "text-gold-ink" : "text-seal";

  return (
    <div className="mt-6 space-y-6">
      {result.timedOut && <p role="status" className="card p-4 text-sm text-seal">{t("ch.timeUp")}</p>}
      {saveError && <p role="alert" className="card p-4 text-sm text-seal">{t("ch.saveError")} {saveError}</p>}

      <section className="card p-6 sm:p-8 grid gap-8 md:grid-cols-[auto_1fr] items-center">
        <div className="text-center md:pr-8 md:border-r border-mist">
          <p className="eyebrow">{t("ch.score")}</p>
          <p className={`font-display text-6xl ${band}`}>{result.score}<span className="text-2xl text-ink-muted">/100</span></p>
          <p className="mt-2 badge badge-gold">{t("ch.xp", { n: result.xp })}</p>
        </div>
        <div>
          <h2 className="font-semibold text-navy">{t("ch.breakdown")}</h2>
          <ul className="mt-3 space-y-3">
            {challenge.rubric.map((r) => {
              const s = result.detail.criterionScores[r.id] ?? 0;
              return (
                <li key={r.id}>
                  <div className="flex justify-between text-sm"><span>{tx(r.label)} <span className="text-ink-muted">({Math.round(r.weight * 100)}%)</span></span><span className="font-semibold text-navy">{s}/100</span></div>
                  <div className="mt-1 h-2 rounded-full bg-mist overflow-hidden"><div className={`h-full rounded-full ${s >= 80 ? "bg-ledger" : s >= 50 ? "bg-gold" : "bg-seal"}`} style={{ width: `${s}%` }} /></div>
                </li>
              );
            })}
          </ul>
          {result.detail.metrics && (
            <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-2 text-sm">
              {result.detail.metrics.map((m, i) => <div key={i}><dt className="text-ink-muted">{tx(m.label)}</dt><dd className="font-semibold text-navy">{localizeDecimals(m.value, locale)}</dd></div>)}
            </dl>
          )}
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section className="card p-5 sm:p-6">
          <h2 className="font-semibold text-navy">{t("ch.feedback")}</h2>
          <ul className="mt-4 divide-y divide-mist">
            {result.detail.items.map((it, idx) => (
              <li key={`${idx}-${it.id}`} className="py-4 first:pt-0">
                <div className="flex gap-3 items-start">
                  <span className={`badge ${statusStyle[it.status]} shrink-0`}>{t(`ch.status.${it.status}` as MessageKey)}</span>
                  <p className="font-medium text-navy text-sm">{tx(it.label)}</p>
                </div>
                {(it.given || it.expected) && (
                  <p className="mt-2 text-xs text-ink-muted">
                    {it.given && <>{t("ch.youAnswered")}: <span className="font-mono text-ink">{asText(it.given)}</span></>}
                    {it.given && it.expected && " · "}
                    {it.expected && <>{t("ch.correctAnswer")}: <span className="font-mono text-ink">{asText(it.expected)}</span></>}
                  </p>
                )}
                <p className="mt-2 text-sm leading-relaxed">{tx(it.explanation)}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="space-y-6">
          <section className="card p-5 sm:p-6" aria-busy={!supervisor}>
            <h2 className="font-semibold text-navy">{t("ch.supervisor")}</h2>
            {!supervisor ? <p className="mt-3 text-sm text-ink-muted">{t("app.loading")}</p> : (
              <>
                <p className="mt-1 text-xs text-ink-muted">{supervisor.source === "model" ? t("ch.supervisor.model") : t("ch.supervisor.deterministic")}</p>
                <p className="mt-3 text-sm leading-relaxed">{supervisor.summary}</p>
                {supervisor.strengths.length > 0 && (<><h3 className="mt-4 text-sm font-semibold text-ledger">{t("ch.strengths")}</h3><ul className="mt-1 text-sm list-disc pl-5">{supervisor.strengths.map((s) => <li key={s}>{s}</li>)}</ul></>)}
                {supervisor.weaknesses.length > 0 && (<><h3 className="mt-4 text-sm font-semibold text-seal">{t("ch.weaknesses")}</h3><ul className="mt-1 text-sm list-disc pl-5">{supervisor.weaknesses.map((s) => <li key={s}>{s}</li>)}</ul></>)}
                <p className="mt-4 text-sm">{supervisor.suggestion}</p>
              </>
            )}
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="font-semibold text-navy">{t("ch.next")}</h2>
            {next && <Link to={`/app/challenge/${next.id}`} className="btn btn-primary mt-3 w-full">{tx(next.title)}</Link>}
            <button type="button" className="btn btn-secondary mt-3 w-full" onClick={onRetry}>{t("mod.retry")}</button>
            <Link to={`/app/module/${challenge.moduleId}`} className="btn btn-secondary mt-3 w-full">{t("ch.back")}</Link>
          </section>
        </div>
      </div>
    </div>
  );
}
