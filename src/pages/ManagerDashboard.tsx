import { useMemo } from "react";
import { Container } from "../components/Layout";
import { allChallenges } from "../content/modules";
import { specialisations } from "../content/specialisations";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";
import { useDemo } from "../state/demo";
import { challengeSpec, competency, criterionGaps, isSimulated, levelOf, totalXp } from "../state/progressModel";
import { useTeam } from "../state/team";

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const L = {
  title: t("Team learning overview", "Komandos mokymosi apžvalga"),
  responsible: t("Learning analytics, not performance management", "Mokymosi analitika, ne veiklos vertinimas"),
  responsibleBody: t("These figures come from practice simulations. Use them to plan coaching and training. Do not use them as the basis for hiring, dismissal, promotion or pay decisions. Scores reflect performance on specific exercises, not a person's overall ability, and the platform cannot detect every form of outside help.", "Šie duomenys gauti iš praktinių simuliacijų. Naudokite juos ugdymui ir mokymams planuoti. Nenaudokite jų kaip pagrindo sprendimams dėl įdarbinimo, atleidimo, paaukštinimo ar atlyginimo. Rezultatai atspindi konkrečias užduotis, o ne bendrus asmens gebėjimus, o platforma negali aptikti visų pašalinės pagalbos formų."),
  demoNote: t("In the demo, the team is you: your own attempts as the demo employee appear here.", "Demonstracijoje komanda esate jūs: čia rodomi jūsų, kaip demonstracinio darbuotojo, bandymai."),
  learners: t("Learners", "Besimokantieji"),
  active: t("Active in last 30 days", "Aktyvūs per 30 dienų"),
  attempts: t("Attempts (30 days)", "Bandymai (30 d.)"),
  avg: t("Average best score", "Geriausių rezultatų vidurkis"),
  passRate: t("Challenges passed", "Įveikti iššūkiai"),
  heat: t("Competency by person", "Kompetencija pagal asmenį"),
  heatHint: t("Average best score on required challenges attempted. Empty means not started.", "Atliktų privalomų iššūkių geriausių rezultatų vidurkis. Tuščia – nepradėta."),
  person: t("Person", "Asmuo"),
  level: t("Level", "Lygis"),
  gaps: t("Team skill gaps", "Komandos įgūdžių spragos"),
  gapsHint: t("Rubric criteria with the lowest team average, using each person's latest attempt per challenge.", "Vertinimo kriterijai su mažiausiu komandos vidurkiu, pagal kiekvieno asmens naujausią bandymą."),
  suggestion: t("Suggested focus", "Siūlomas dėmesys"),
  suggestText: t("Plan a team session on the lowest criterion and ask people to retry the challenges that test it.", "Suplanuokite komandos užsiėmimą silpniausiam kriterijui ir paprašykite pakartoti jį tikrinančius iššūkius."),
  samples: t("results", "rezultatai"),
  history: t("Attempt history", "Bandymų istorija"),
  noData: t("No attempts yet.", "Bandymų dar nėra."),
  you: t("demo user", "demonstracinis naudotojas"),
  sim: t("simulated", "simuliuota"),
};

export function ManagerDashboard() {
  const { tx, locale } = useI18n();
  const { bank, config, employeeId, isDemo } = useDemo();
  const { employees, departments, attempts } = useTeam();
  const passMark = config?.passMark ?? 70;
  const enabled = bank?.enabledSpecialisations ?? [];

  const people = employees;
  const inScope = useMemo(() => attempts.filter((a) => {
    const c = allChallenges.find((x) => x.id === a.challengeId);
    return c && people.some((p) => p.id === a.employeeId) && enabled.includes(challengeSpec(c));
  }), [attempts, people, enabled]);

  const cutoff = Date.now() - 30 * 86400000;
  const recent = inScope.filter((a) => new Date(a.submittedAt).getTime() >= cutoff);
  const bests = people.flatMap((p) => {
    const m = new Map<string, number>();
    for (const a of inScope.filter((x) => x.employeeId === p.id)) m.set(a.challengeId, Math.max(m.get(a.challengeId) ?? 0, a.score));
    return [...m.values()];
  });
  const avg = bests.length ? Math.round(bests.reduce((s, v) => s + v, 0) / bests.length) : null;
  const passed = bests.filter((s) => s >= passMark).length;
  const gaps = criterionGaps(inScope).slice(0, 6);
  const specs = specialisations.filter((s) => enabled.includes(s.id));
  const cell = (v: number | null) => v === null ? "bg-white text-ink-muted" : v >= passMark ? "bg-ledger-soft text-ledger" : v >= 50 ? "bg-gold-soft text-gold-ink" : "bg-seal-soft text-seal";
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale === "lt" ? "lt-LT" : "en-GB", { day: "numeric", month: "short" });

  return (
    <Container>
      <p className="eyebrow">{bank?.name}</p>
      <h1 className="font-display text-3xl sm:text-4xl mt-1">{tx(L.title)}</h1>

      <aside className="mt-6 card p-5 border-l-4 border-l-gold" role="note">
        <h2 className="font-semibold text-navy">{tx(L.responsible)}</h2>
        <p className="mt-1 text-sm leading-relaxed">{tx(L.responsibleBody)}</p>
        {isDemo && <p className="mt-2 text-xs text-ink-muted">{tx(L.demoNote)}</p>}
      </aside>


      <dl className="mt-6 grid gap-4 grid-cols-2 lg:grid-cols-4">
        {[
          [L.learners, `${new Set(recent.map((a) => a.employeeId)).size}/${people.length}`, L.active],
          [L.attempts, String(recent.length), null],
          [L.avg, avg === null ? "–" : `${avg}/100`, null],
          [L.passRate, `${passed}/${bests.length}`, null],
        ].map(([label, value, sub], i) => (
          <div key={i} className="card p-5">
            <dt className="text-sm text-ink-muted">{tx(label as LocalizedText)}</dt>
            <dd className="font-display text-3xl text-navy mt-1">{value as string}</dd>
            {sub && <p className="text-xs text-ink-muted">{tx(sub as LocalizedText)}</p>}
          </div>
        ))}
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="card min-w-0 p-5 sm:p-6">
          <h2 className="font-semibold text-navy">{tx(L.heat)}</h2>
          <p className="text-xs text-ink-muted mt-1">{tx(L.heatHint)}</p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm border-separate border-spacing-1">
              <thead>
                <tr className="text-left text-ink-muted">
                  <th className="font-normal">{tx(L.person)}</th>
                  <th className="font-normal">{tx(L.level)}</th>
                  {specs.map((s) => <th key={s.id} className="font-normal text-center min-w-20">{tx(s.name).split(" ")[0]}</th>)}
                </tr>
              </thead>
              <tbody>
                {people.map((p) => {
                  const mine = attempts.filter((a) => a.employeeId === p.id);
                  const d = departments.find((x) => x.id === p.departmentId);
                  return (
                    <tr key={p.id}>
                      <td className="py-1 pr-2">
                        <p className="font-medium text-navy">{p.fullName}{p.id === employeeId && <span className="ml-1 badge badge-gold">{tx(L.you)}</span>}</p>
                        <p className="text-xs text-ink-muted">{d && tx(d.name)}</p>
                      </td>
                      <td className="text-center font-display">{levelOf(totalXp(mine)).level}</td>
                      {specs.map((s) => {
                        const c = competency(mine, s.id).score;
                        return <td key={s.id} className={`text-center rounded-md font-semibold py-2 ${cell(c)}`}>{c ?? "·"}</td>;
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card p-5 sm:p-6">
          <h2 className="font-semibold text-navy">{tx(L.gaps)}</h2>
          <p className="text-xs text-ink-muted mt-1">{tx(L.gapsHint)}</p>
          {gaps.length === 0 ? <p className="mt-4 text-sm text-ink-muted">{tx(L.noData)}</p> : (
            <>
              <ul className="mt-4 space-y-3">
                {gaps.map((g) => (
                  <li key={g.id}>
                    <div className="flex justify-between text-sm"><span>{tx(g.label)}</span><span className="font-semibold text-navy">{g.average} <span className="text-xs font-normal text-ink-muted">({g.samples} {tx(L.samples)})</span></span></div>
                    <div className="mt-1 h-2 rounded-full bg-mist overflow-hidden"><div className={`h-full rounded-full ${g.average >= passMark ? "bg-ledger" : g.average >= 50 ? "bg-gold" : "bg-seal"}`} style={{ width: `${g.average}%` }} /></div>
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-md bg-parchment p-3 text-sm">
                <p className="font-semibold text-navy">{tx(L.suggestion)}: {tx(gaps[0].label)}</p>
                <p className="mt-1 text-ink-muted">{tx(L.suggestText)}</p>
              </div>
            </>
          )}
        </section>
      </div>

      <section className="mt-6 card p-5 sm:p-6">
        <h2 className="font-semibold text-navy">{tx(L.history)}</h2>
        <div className="mt-3 divide-y divide-mist">
          {people.map((p) => {
            const list = inScope.filter((a) => a.employeeId === p.id).sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));
            return (
              <details key={p.id} className="py-3 group">
                <summary className="cursor-pointer list-none flex justify-between gap-3 text-sm">
                  <span className="font-medium text-navy">{p.fullName}</span>
                  <span className="text-ink-muted">{list.length} <span aria-hidden className="inline-block group-open:rotate-90 transition-transform">›</span></span>
                </summary>
                {list.length === 0 ? <p className="mt-2 text-sm text-ink-muted">{tx(L.noData)}</p> : (
                  <ul className="mt-2 space-y-1 text-sm">
                    {list.slice(0, 12).map((a) => {
                      const c = allChallenges.find((x) => x.id === a.challengeId)!;
                      return (
                        <li key={a.id} className="flex justify-between gap-3">
                          <span className="truncate">{tx(c.title)}{isSimulated(a) && <span className="ml-2 text-xs text-ink-muted">({tx(L.sim)})</span>}</span>
                          <span className="shrink-0 text-ink-muted">{fmtDate(a.submittedAt)} · <strong className={a.score >= passMark ? "text-ledger" : "text-gold-ink"}>{a.score}</strong></span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </details>
            );
          })}
        </div>
      </section>
    </Container>
  );
}
