import { Link } from "react-router-dom";
import { Container } from "../components/Layout";
import { Mark, brand } from "../components/Logo";
import { seedBanks } from "../data/local/seed";
import { AccessRequestForm, AccountsSection } from "./LandingSections";
import { specialisations } from "../content/specialisations";
import { useI18n } from "../i18n";
import type { MessageKey } from "../i18n/en";

function Check({ ok }: { ok: boolean }) {
  return (
    <span className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${ok ? "bg-ledger-soft text-ledger" : "bg-seal-soft text-seal"}`} aria-hidden>
      {ok ? "✓" : "!"}
    </span>
  );
}

/** Static illustration of a scored challenge. Not interactive. */
function ResultPreview() {
  const { t } = useI18n();
  const rows: [MessageKey, boolean][] = [["home.preview.row1", true], ["home.preview.row2", true], ["home.preview.row3", false]];
  const score = 86;
  return (
    <figure className="card p-5 sm:p-6 text-ink" aria-label={t("home.preview.label")}>
      <figcaption className="flex items-center justify-between gap-3">
        <span className="eyebrow">{t("home.preview.label")}</span>
        <span className="badge badge-gold">{t("home.preview.xp")}</span>
      </figcaption>
      <div className="mt-4 flex items-end justify-between gap-4">
        <p className="font-display text-xl text-navy leading-tight">{t("home.preview.challenge")}</p>
        <p className="text-right">
          <span className="block text-xs text-ink-muted">{t("home.preview.score")}</span>
          <span className="font-display text-4xl text-navy">{score}</span>
          <span className="text-ink-muted">/100</span>
        </p>
      </div>
      <div className="mt-3 h-1.5 rounded-full bg-mist overflow-hidden" aria-hidden>
        <div className="h-full rounded-full bg-gold" style={{ width: `${score}%` }} />
      </div>
      <ul className="mt-5 space-y-3 text-sm">
        {rows.map(([k, ok]) => (
          <li key={k} className="flex gap-3"><Check ok={ok} /><span>{t(k)}</span></li>
        ))}
      </ul>
    </figure>
  );
}

export function Landing() {
  const { t, tx } = useI18n();
  const banks = seedBanks;

  return (
    <>
      {/* Hero */}
      <section className="text-white relative overflow-hidden" style={{ background: brand.navy }}>
        <div className="absolute -right-24 -bottom-10 opacity-[0.08] pointer-events-none" aria-hidden><Mark size={420} onDark /></div>
        <Container className="relative grid gap-12 lg:grid-cols-[1.15fr_1fr] items-center py-16 sm:py-24">
          <div>
            <p className="eyebrow !text-silver">{t("home.hero.eyebrow")}</p>
            <h1 className="font-display !text-white text-4xl sm:text-5xl lg:text-[3.5rem] leading-[1.08] mt-4">{t("home.hero.title")}</h1>
            <p className="mt-6 text-lg text-white/80 max-w-xl leading-relaxed">{t("home.hero.lead")}</p>
            <p className="mt-3 text-silver font-medium">{t("app.tagline")}</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link to="/demo" className="btn btn-on-dark">{t("home.hero.ctaEmployee")}</Link>
              <a href="#access" className="btn btn-ghost-dark">{t("home.hero.ctaManager")}</a>
            </div>
          </div>
          <div className="lg:pl-6"><ResultPreview /></div>
        </Container>
      </section>

      {/* Problem */}
      <section className="py-16 sm:py-24">
        <Container>
          <p className="eyebrow">{t("home.problem.eyebrow")}</p>
          <h2 className="font-display text-3xl sm:text-4xl mt-3 max-w-3xl leading-tight">{t("home.problem.title")}</h2>
          <div className="mt-12 grid gap-px bg-mist rounded-[var(--radius-card)] overflow-hidden border border-mist md:grid-cols-3">
            {(["c1", "c2", "c3"] as const).map((c, i) => (
              <div key={c} className={`p-6 sm:p-8 ${i === 2 ? "bg-navy text-white/85" : "bg-white"}`}>
                <h3 className={`text-lg font-semibold ${i === 2 ? "!text-white" : ""}`}>{t(`home.problem.${c}.title`)}</h3>
                <p className="mt-3 leading-relaxed">{t(`home.problem.${c}.body`)}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      {/* Specialisations */}
      <section id="product" className="scroll-mt-20 py-16 sm:py-24 bg-white border-y border-mist">
        <Container>
          <p className="eyebrow">{t("home.paths.eyebrow")}</p>
          <h2 className="font-display text-3xl sm:text-4xl mt-3">{t("home.paths.title")}</h2>
          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {specialisations.map((s, i) => (
              <article key={s.id} className="flex flex-col rounded-[var(--radius-card)] border border-mist bg-parchment p-6">
                <span className="font-display text-gold-ink text-sm">0{i + 1}</span>
                <h3 className="mt-2 text-lg font-semibold leading-snug">{tx(s.name)}</h3>
                <p className="mt-3 text-sm leading-relaxed flex-1">{tx(s.description)}</p>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {s.skills.map((sk) => <li key={sk.en} className="badge badge-neutral">{tx(sk)}</li>)}
                </ul>
                <p className="mt-5 pt-4 border-t border-mist text-xs text-ink-muted">
                  {t("home.paths.launch")}: <span className="font-semibold text-navy">{tx(s.launchModule)}</span>
                </p>
              </article>
            ))}
          </div>
        </Container>
      </section>

      {/* How it works */}
      <section className="py-16 sm:py-24">
        <Container>
          <p className="eyebrow">{t("home.how.eyebrow")}</p>
          <h2 className="font-display text-3xl sm:text-4xl mt-3">{t("home.how.title")}</h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {(["s1", "s2", "s3", "s4"] as const).map((s, i) => (
              <li key={s} className="border-t-2 border-navy pt-5">
                <span className="font-display text-3xl text-silver">{i + 1}</span>
                <h3 className="mt-2 font-semibold text-lg">{t(`home.how.${s}.title`)}</h3>
                <p className="mt-2 text-sm leading-relaxed">{t(`home.how.${s}.body`)}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>

      {/* For banks */}
      <section id="banks" className="scroll-mt-20 py-16 sm:py-24 bg-white border-y border-mist">
        <Container className="grid gap-12 lg:grid-cols-2 items-center">
          <div>
            <p className="eyebrow">{t("home.banks.eyebrow")}</p>
            <h2 className="font-display text-3xl sm:text-4xl mt-3 leading-tight">{t("home.banks.title")}</h2>
            <p className="mt-5 leading-relaxed">{t("home.banks.body")}</p>
            <ul className="mt-6 space-y-3">
              {(["p1", "p2", "p3"] as const).map((p) => (
                <li key={p} className="flex gap-3"><Check ok /><span>{t(`home.banks.${p}`)}</span></li>
              ))}
            </ul>
          </div>
          <ul className="grid gap-4">
            {banks.map((b) => {
              const active = false;
              return (
                <li key={b.id} className={`card p-5 flex items-center gap-4 ${active ? "ring-2 ring-navy" : ""}`}>
                  <span className="h-12 w-12 rounded-lg grid place-items-center text-white font-display text-xl" style={{ background: b.primaryColor }} aria-hidden>
                    {b.shortName[0]}
                  </span>
                  <span className="flex-1">
                    <span className="block font-semibold text-navy">{b.name}</span>
                    <span className="flex gap-1.5 mt-1.5" aria-hidden>
                      <span className="h-2 w-8 rounded-full" style={{ background: b.primaryColor }} />
                      <span className="h-2 w-8 rounded-full" style={{ background: b.accentColor }} />
                    </span>
                  </span>
                  {active && <span className="badge badge-gold">✓</span>}
                </li>
              );
            })}
          </ul>
        </Container>
      </section>

      <AccountsSection />

      {/* Principles */}
      <section className="py-16 sm:py-24">
        <Container>
          <p className="eyebrow">{t("home.principles.eyebrow")}</p>
          <div className="mt-6 grid gap-8 md:grid-cols-3">
            {(["p1", "p2", "p3"] as const).map((p) => (
              <div key={p}>
                <h3 className="font-display text-xl">{t(`home.principles.${p}.title`)}</h3>
                <p className="mt-2 leading-relaxed">{t(`home.principles.${p}.body`)}</p>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <AccessRequestForm />

      {/* CTA */}
      <section className="pb-16 sm:pb-24">
        <Container>
          <div style={{ background: brand.navy }} className="rounded-[var(--radius-card)] text-white p-8 sm:p-12 flex flex-col md:flex-row md:items-center gap-6 justify-between">
            <div>
              <h2 className="font-display !text-white text-3xl">{t("home.cta.title")}</h2>
              <p className="mt-2 text-white/80">{t("home.cta.body")}</p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/demo" className="btn btn-on-dark">{t("home.hero.ctaEmployee")}</Link>
              <a href="#access" className="btn btn-ghost-dark">{t("home.hero.ctaManager")}</a>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
