import { Link, useParams } from "react-router-dom";
import { Container } from "../components/Layout";
import { findModule } from "../content/modules";
import { specialisations } from "../content/specialisations";
import { useI18n } from "../i18n";
import { useMyAttempts } from "../state/progress";

export function ModulePage() {
  const { moduleId = "" } = useParams();
  const { t, tx } = useI18n();
  const { best } = useMyAttempts();
  const mod = findModule(moduleId);

  if (!mod || mod.status !== "available") {
    return (
      <Container>
        <h1 className="font-display text-3xl">{t("mod.notFound")}</h1>
        <Link to="/app" className="btn btn-secondary mt-4">{t("mod.back")}</Link>
      </Container>
    );
  }

  const spec = specialisations.find((s) => s.id === mod.specialisation)!;
  const required = mod.challenges.filter((c) => !c.optional);
  const done = required.filter((c) => best(c.id)).length;

  return (
    <Container>
      <Link to="/app" className="text-sm font-semibold no-underline">← {t("mod.back")}</Link>

      <header className="mt-4 grid gap-6 lg:grid-cols-[1fr_auto] items-end">
        <div>
          <p className="eyebrow">{tx(spec.name)} · {mod.code}</p>
          <h1 className="font-display text-3xl sm:text-4xl mt-2">{tx(mod.title)}</h1>
          <p className="mt-3 max-w-3xl leading-relaxed">{tx(mod.summary)}</p>
        </div>
        <div className="card p-4 min-w-64">
          <p className="text-sm text-ink-muted">{t("mod.progress", { done, total: required.length })}</p>
          <div className="mt-2 h-2 rounded-full bg-mist overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={required.length} aria-valuenow={done}>
            <div className="h-full bg-gold rounded-full transition-all" style={{ width: `${(done / required.length) * 100}%` }} />
          </div>
        </div>
      </header>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="font-display text-2xl">{t("mod.challenges")}</h2>
          <ol className="mt-4 space-y-4">
            {mod.challenges.map((c, i) => {
              const b = best(c.id);
              return (
                <li key={c.id} className="card p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-gold-ink">{String.fromCharCode(65 + i)}</span>
                    <h3 className="font-semibold text-lg">{tx(c.title)}</h3>
                    {c.optional && <span className="badge badge-neutral">{t("mod.optional")}</span>}
                  </div>
                  <p className="mt-2 text-sm leading-relaxed">{tx(c.brief)}</p>
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                    <span className="badge badge-neutral">{t("mod.minutes", { n: c.estimatedMinutes })}</span>
                    {c.timeLimitSec && <span className="badge badge-neutral">{t("mod.timed", { n: c.timeLimitSec / 60 })}</span>}
                    <span className="badge badge-gold">{c.xp} XP</span>
                    <span className="ml-auto text-ink-muted">
                      {b ? <>{t("mod.best")}: <strong className="text-navy">{b.score}/100</strong></> : t("mod.notStarted")}
                    </span>
                  </div>
                  <Link to={`/app/challenge/${c.id}`} className="btn btn-primary mt-4">{b ? t("mod.retry") : t("mod.start")}</Link>
                </li>
              );
            })}
          </ol>
        </section>

        {mod.learning && (
          <aside>
            <h2 className="font-display text-2xl">{t("mod.learning")}</h2>
            <div className="mt-4 space-y-3">
              {mod.learning.map((n, i) => (
                <details key={i} className="card p-5 group" open={i === 0}>
                  <summary className="font-semibold text-navy cursor-pointer list-none flex justify-between gap-3">
                    {tx(n.title)}<span className="text-silver group-open:rotate-45 transition-transform" aria-hidden>+</span>
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed">{tx(n.body)}</p>
                </details>
              ))}
            </div>
          </aside>
        )}
      </div>
    </Container>
  );
}
