import { Link } from "react-router-dom";
import { Container } from "../components/Layout";
import { allChallenges, findModule, modules } from "../content/modules";
import { specialisations } from "../content/specialisations";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";
import { useDemo } from "../state/demo";
import { badgesOf, competency, isSimulated, levelOf, recommendNext, streakOf, totalXp } from "../state/progressModel";
import { useTeam } from "../state/team";

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const L = {
  welcome: t("Welcome back", "Sveiki sugrįžę"),
  level: t("Level", "Lygis"),
  toNext: t("XP to next level", "XP iki kito lygio"),
  maxLevel: t("Top level reached", "Pasiektas aukščiausias lygis"),
  streak: t("Day streak", "Dienų serija"),
  badges: t("Badges", "Ženkleliai"),
  next: t("Recommended next", "Rekomenduojama toliau"),
  nextWhy: t("Chosen from your specialisation first, then anything below your bank's pass mark.", "Pirmiausia parenkama iš jūsų specializacijos, tada – kas žemiau banko nustatytos ribos."),
  allDone: t("You have passed every available challenge. Try one again to beat your best.", "Įveikėte visus galimus iššūkius. Pabandykite pagerinti savo rezultatą."),
  start: t("Start", "Pradėti"),
  skills: t("Competency by specialisation", "Kompetencija pagal specializaciją"),
  skillsHint: t("Average of your best scores on the required challenges you have attempted.", "Jūsų geriausių rezultatų vidurkis atliktuose privalomuose iššūkiuose."),
  notStarted: t("Not started", "Nepradėta"),
  of: t("of", "iš"),
  attempted: t("attempted", "atlikta"),
  modules: t("Your learning modules", "Jūsų mokymosi moduliai"),
  open: t("Open module", "Atidaryti modulį"),
  soon: t("Coming soon", "Netrukus"),
  passed: t("passed", "įveikta"),
  board: t("Leaderboard", "Lyderių lentelė"),
  boardNote: t("XP counts each challenge's best result once. In a client workspace your colleagues appear here.", "XP skaičiuojami tik už geriausią kiekvieno iššūkio rezultatą. Klientų erdvėje čia matysite kolegas."),
  boardNoteClient: t("XP counts each challenge's best result once. Colleagues see totals only, never your answers.", "XP skaičiuojami tik už geriausią kiekvieno iššūkio rezultatą. Kolegos mato tik sumas, bet ne jūsų atsakymus."),
  you: t("you", "jūs"),
  recent: t("Your recent attempts", "Jūsų naujausi bandymai"),
  none: t("No attempts yet. Start with the recommended challenge above.", "Bandymų dar nėra. Pradėkite nuo rekomenduojamo iššūkio."),
  xpRule: t("XP rewards accuracy, not speed. Scores are for learning; they are not used for employment decisions.", "XP suteikiami už tikslumą, ne greitį. Rezultatai skirti mokymuisi ir nenaudojami sprendimams dėl darbo."),
};

export function EmployeeDashboard() {
  const { tx, locale } = useI18n();
  const { bank, config, employeeId, isDemo } = useDemo();
  const { employees, departments, attempts, specOfDept, me, xpOf } = useTeam();
  const mine = attempts.filter((a) => a.employeeId === employeeId);
  const xp = totalXp(mine);
  const lvl = levelOf(xp);
  const streak = streakOf(mine);
  const badges = badgesOf(mine);
  const passMark = config?.passMark ?? 70;
  const enabled = bank?.enabledSpecialisations ?? [];
  const dept = departments.find((d) => d.id === me?.departmentId);
  const home = me ? specOfDept[me.departmentId] ?? null : null;
  const next = recommendNext(mine, home, enabled, passMark);
  const nextModule = next ? findModule(next.moduleId) : null;
  const welcome = config ? tx(config.welcome) : "";
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale === "lt" ? "lt-LT" : "en-GB", { day: "numeric", month: "short" });

  const board = employees.filter((e) => !isDemo || e.role === "employee")
    .map((e) => ({ e, xp: xpOf(e.id) }))
    .sort((a, b) => b.xp - a.xp);

  return (
    <Container>
      {/* Header */}
      <section className="card p-6 sm:p-8 grid gap-6 md:grid-cols-[1fr_auto] items-center bg-navy text-white border-0">
        <div>
          <p className="eyebrow !text-silver">{tx(L.welcome)}</p>
          <h1 className="font-display text-3xl sm:text-4xl !text-white mt-1">{me?.fullName ?? "…"}</h1>
          {me && <p className="mt-1 text-silver">{tx(me.title)}{dept && ` · ${tx(dept.name)}`}</p>}
          {welcome && <p className="mt-4 max-w-2xl text-white/90">{welcome}</p>}
        </div>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div><p className="text-xs uppercase tracking-wider text-silver">{tx(L.level)}</p><p className="font-display text-4xl text-gold">{lvl.level}</p><p className="text-xs text-silver">{tx(lvl.name)}</p></div>
          <div><p className="text-xs uppercase tracking-wider text-silver">XP</p><p className="font-display text-4xl">{xp}</p></div>
          <div><p className="text-xs uppercase tracking-wider text-silver">{tx(L.streak)}</p><p className="font-display text-4xl">{streak}</p></div>
        </div>
        <div className="md:col-span-2">
          <div className="h-2 rounded-full bg-white/15 overflow-hidden" role="progressbar" aria-label={tx(L.toNext)} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(lvl.progress * 100)}>
            <div className="h-full bg-gold rounded-full" style={{ width: `${lvl.progress * 100}%` }} />
          </div>
          <p className="mt-1 text-xs text-silver">{lvl.next ? `${lvl.next - xp} ${tx(L.toNext)}` : tx(L.maxLevel)}</p>
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {/* Recommended */}
          <section className="card p-6 border-l-4" style={{ borderLeftColor: "var(--color-bank)" }}>
            <p className="eyebrow">{tx(L.next)}</p>
            {next && nextModule ? (
              <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl">{tx(next.title)}</h2>
                  <p className="text-sm text-ink-muted mt-1">{tx(nextModule.title)} · {next.estimatedMinutes} min · {next.xp} XP</p>
                  <p className="text-xs text-ink-muted mt-2">{tx(L.nextWhy)}</p>
                </div>
                <Link to={`/app/challenge/${next.id}`} className="btn btn-primary">{tx(L.start)}</Link>
              </div>
            ) : <p className="mt-2 text-sm">{tx(L.allDone)}</p>}
          </section>

          {/* Competency */}
          <section className="card p-6">
            <h2 className="font-semibold text-navy">{tx(L.skills)}</h2>
            <p className="text-xs text-ink-muted mt-1">{tx(L.skillsHint)}</p>
            <ul className="mt-4 space-y-4">
              {specialisations.filter((s) => enabled.includes(s.id)).map((s) => {
                const c = competency(mine, s.id);
                return (
                  <li key={s.id}>
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="font-medium">{tx(s.name)}</span>
                      <span className="text-ink-muted">{c.score === null ? tx(L.notStarted) : <><strong className="text-navy">{c.score}</strong>/100 · {c.attempted} {tx(L.of)} {c.total} {tx(L.attempted)}</>}</span>
                    </div>
                    <div className="mt-1 h-2 rounded-full bg-mist overflow-hidden"><div className={`h-full rounded-full ${c.score === null ? "" : c.score >= passMark ? "bg-ledger" : "bg-gold"}`} style={{ width: `${c.score ?? 0}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Modules */}
          <section>
            <h2 className="font-display text-2xl">{tx(L.modules)}</h2>
            <ul className="mt-4 grid gap-4 sm:grid-cols-2">
              {modules.filter((m) => enabled.includes(m.specialisation)).map((m) => {
                const spec = specialisations.find((s) => s.id === m.specialisation)!;
                const open = m.status === "available";
                const req = m.challenges.filter((c) => !c.optional);
                const done = req.filter((c) => mine.some((a) => a.challengeId === c.id && a.score >= passMark)).length;
                return (
                  <li key={m.id} className={`card p-5 flex flex-col ${open ? "" : "opacity-70"}`}>
                    <p className="eyebrow">{tx(spec.name)}</p>
                    <h3 className="mt-2 font-semibold text-lg">{m.code} · {tx(m.title)}</h3>
                    <p className="mt-2 text-sm flex-1">{tx(m.summary)}</p>
                    {open ? (
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <Link to={`/app/module/${m.id}`} className="btn btn-primary">{tx(L.open)}</Link>
                        <span className="text-xs text-ink-muted">{done}/{req.length} {tx(L.passed)}</span>
                      </div>
                    ) : <span className="badge badge-neutral mt-4 self-start">🔒 {tx(L.soon)}</span>}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="space-y-6">
          {/* Leaderboard */}
          <section className="card p-6">
            <h2 className="font-semibold text-navy">{tx(L.board)} · {bank?.shortName}</h2>
            <ol className="mt-4 space-y-1">
              {board.map((row, i) => {
                const isMe = row.e.id === employeeId;
                return (
                  <li key={row.e.id} className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm ${isMe ? "bg-gold-soft font-semibold" : ""}`}>
                    <span className={`w-6 text-center font-display ${i < 3 ? "text-gold-ink" : "text-ink-muted"}`}>{i + 1}</span>
                    <span className="flex-1 truncate">{row.e.fullName}{isMe && ` (${tx(L.you)})`}</span>
                    <span className="font-mono">{row.xp} XP</span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 text-xs text-ink-muted">{tx(isDemo ? L.boardNote : L.boardNoteClient)}</p>
          </section>

          {/* Badges */}
          <section className="card p-6">
            <h2 className="font-semibold text-navy">{tx(L.badges)} · {badges.filter((b) => b.earned).length}/{badges.length}</h2>
            <ul className="mt-4 grid grid-cols-2 gap-3">
              {badges.map((b) => (
                <li key={b.id} className={`rounded-[var(--radius-control)] border p-3 ${b.earned ? "border-gold bg-gold-soft" : "border-mist opacity-60"}`} title={tx(b.description)}>
                  <span className={`text-xl ${b.earned ? "text-gold-ink" : "text-silver"}`} aria-hidden>{b.icon}</span>
                  <p className="text-sm font-semibold text-navy">{tx(b.label)}</p>
                  <p className="text-xs text-ink-muted">{tx(b.description)}</p>
                  <span className="sr-only">{b.earned ? "✓" : "–"}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Recent */}
          <section className="card p-6">
            <h2 className="font-semibold text-navy">{tx(L.recent)}</h2>
            {mine.filter((a) => !isSimulated(a)).length === 0 ? <p className="mt-3 text-sm text-ink-muted">{tx(L.none)}</p> : (
              <ul className="mt-3 divide-y divide-mist text-sm">
                {[...mine].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)).slice(0, 6).map((a) => {
                  const c = allChallenges.find((x) => x.id === a.challengeId);
                  return (
                    <li key={a.id} className="py-2 flex justify-between gap-3">
                      <Link to={`/app/challenge/${a.challengeId}`} className="truncate">{c ? tx(c.title) : a.challengeId}</Link>
                      <span className="shrink-0 text-ink-muted">{fmtDate(a.submittedAt)} · <strong className={a.score >= passMark ? "text-ledger" : "text-gold-ink"}>{a.score}</strong></span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          <p className="text-xs text-ink-muted">{tx(L.xpRule)}</p>
        </div>
      </div>
    </Container>
  );
}
