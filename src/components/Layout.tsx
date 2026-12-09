import type { ReactNode } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useI18n } from "../i18n";
import { useDemo } from "../state/demo";
import { useAccount } from "../state/account";
import type { Locale, LocalizedText } from "../data/types";
import { Logo } from "./Logo";

const navClass = ({ isActive }: { isActive: boolean }) =>
  `px-3 py-2 rounded-[var(--radius-control)] text-sm font-semibold whitespace-nowrap no-underline transition-colors ${
    isActive ? "bg-mist text-navy" : "text-slate hover:text-navy hover:bg-mist/60"
  }`;

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const L = {
  training: t("My training", "Mano mokymai"),
  team: t("Team", "Komanda"),
  people: t("People", "Žmonės"),
  studio: t("Studio", "Studija"),
  owner: t("Owner board", "Savininko skydelis"),
  demo: t("Demo", "Demo"),
  exitDemo: t("Exit demo", "Išeiti iš demo"),
  signIn: t("Sign in", "Prisijungti"),
  signOut: t("Sign out", "Atsijungti"),
  tryDemo: t("Try the demo", "Išbandyti demo"),
  openApp: t("Open workspace", "Atidaryti darbo erdvę"),
  product: t("Product", "Produktas"),
  forBanks: t("For banks", "Bankams"),
  request: t("Request access", "Prieigos užklausa"),
  privacy: t("Privacy Policy", "Privatumo politika"),
  footer: t("Demo banks, people, companies and cases are fictional and for training only. Simulation scores support learning and are never a basis for employment decisions.", "Demonstraciniai bankai, žmonės, įmonės ir atvejai išgalvoti ir skirti tik mokymui. Simuliacijų rezultatai skirti mokymuisi ir niekada nenaudojami sprendimams dėl darbo."),
};

/** Standard page width and padding for app screens. */
export function Container({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`}>{children}</div>;
}

function LanguageSelect() {
  const { t: tk, locale, setLocale } = useI18n();
  return (
    <>
      <label className="sr-only" htmlFor="lang-select">{tk("nav.language")}</label>
      <select id="lang-select" value={locale} onChange={(e) => setLocale(e.target.value as Locale)} className="field text-sm px-2 py-2">
        <option value="en">EN</option>
        <option value="lt">LT</option>
      </select>
    </>
  );
}

function Footer() {
  const { tx } = useI18n();
  return (
    <footer className="border-t border-mist bg-white">
      <Container className="py-6 flex flex-col sm:flex-row gap-3 sm:items-center justify-between text-xs text-ink-muted">
        <Logo size={22} />
        <p className="max-w-2xl">{tx(L.footer)}</p>
        <Link to="/privacy" className="shrink-0 underline">{tx(L.privacy)}</Link>
      </Container>
    </footer>
  );
}

function SkipLink() {
  const { t: tk } = useI18n();
  return <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 btn btn-primary">{tk("app.skipToContent")}</a>;
}

/** Public pages: landing, sign-in, join, owner board. */
export function SiteLayout() {
  const { tx } = useI18n();
  const { account, signOut } = useAccount();
  const onLanding = useLocation().pathname === "/";
  const signedIn = account.kind === "member" || account.kind === "owner" || account.kind === "pending";
  const isOwner = account.kind === "owner" || (account.kind === "member" && account.isOwner);
  return (
    <div className="min-h-screen flex flex-col">
      <SkipLink />
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-mist">
        <Container className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
          <Link to="/" className="no-underline" aria-label="Argent"><Logo size={30} /></Link>
          {onLanding && (
            <nav aria-label="Main" className="hidden md:flex gap-1">
              <a href="#product" className="px-3 py-2 text-sm font-semibold text-slate no-underline hover:text-navy">{tx(L.product)}</a>
              <a href="#banks" className="px-3 py-2 text-sm font-semibold text-slate no-underline hover:text-navy">{tx(L.forBanks)}</a>
              <a href="#access" className="px-3 py-2 text-sm font-semibold text-slate no-underline hover:text-navy">{tx(L.request)}</a>
            </nav>
          )}
          <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
            {isOwner && <Link to="/owner" className="btn btn-secondary !py-2">{tx(L.owner)}</Link>}
            {account.kind === "member" && <Link to="/app" className="btn btn-secondary !py-2">{tx(L.openApp)}</Link>}
            {signedIn
              ? <button className="btn btn-secondary !py-2" onClick={() => void signOut().then(() => location.replace("/"))}>{tx(L.signOut)}</button>
              : <>
                  <Link to="/login" className="btn btn-secondary !py-2">{tx(L.signIn)}</Link>
                  <Link to="/demo" className="btn btn-primary !py-2">{tx(L.tryDemo)}</Link>
                </>}
            <LanguageSelect />
          </div>
        </Container>
      </header>
      <main id="main" className="flex-1"><Outlet /></main>
      <Footer />
    </div>
  );
}

/** The workspace (demo or client company). */
export function Layout() {
  const { t: tk, tx } = useI18n();
  const { banks, bank, setBankId, dataMode, fallbackReason, loading, error, isDemo } = useDemo();
  const { account, isManager, signOut } = useAccount();
  const isOwner = account.kind === "member" && account.isOwner;

  return (
    <div className="min-h-screen flex flex-col">
      <SkipLink />
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-mist">
        <Container className="flex flex-wrap items-center gap-x-5 gap-y-2 py-3">
          <Link to="/" className="no-underline" aria-label="Argent"><Logo size={30} /></Link>

          {bank && (
            <span className="hidden md:inline-flex items-center gap-2 pl-5 border-l border-mist text-sm text-ink-muted">
              <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--color-bank)" }} aria-hidden />
              {bank.name}
              {isDemo && <span className="badge badge-gold">{tx(L.demo)}</span>}
            </span>
          )}

          <nav aria-label={tk("nav.main")} className="flex gap-1 order-last w-full md:order-none md:w-auto md:ml-2 overflow-x-auto [scrollbar-width:none]">
            <NavLink to="/app" end className={navClass}>{tx(L.training)}</NavLink>
            {isManager && <NavLink to="/app/team" className={navClass}>{tx(L.team)}</NavLink>}
            {isManager && !isDemo && <NavLink to="/app/people" className={navClass}>{tx(L.people)}</NavLink>}
            {isManager && <NavLink to="/app/studio" className={navClass}>{tx(L.studio)}</NavLink>}
            {isOwner && <NavLink to="/owner" className={navClass}>{tx(L.owner)}</NavLink>}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            {isDemo && banks.length > 1 && (
              <>
                <label className="sr-only" htmlFor="bank-select">{tk("nav.bank")}</label>
                <select id="bank-select" value={bank?.id ?? ""} onChange={(e) => setBankId(e.target.value)} className="field text-sm px-2 py-2 max-w-48" disabled={loading}>
                  {banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                </select>
              </>
            )}
            <LanguageSelect />
            <button className="btn btn-secondary !py-2 !px-3 text-sm" onClick={() => void signOut().then(() => location.replace("/"))}>
              {tx(isDemo ? L.exitDemo : L.signOut)}
            </button>
          </div>
        </Container>
        <div className="h-0.5" style={{ background: "var(--color-bank)" }} aria-hidden />
      </header>

      {!loading && isDemo && dataMode === "demo" && (
        <div className="bg-gold-soft text-ink text-xs border-b border-mist">
          <Container className="py-1.5">
            <strong className="text-navy">{tk("app.dataMode.demo")}.</strong>{" "}
            {fallbackReason ? tk("app.dataMode.fallbackHint", { reason: fallbackReason }) : tk("app.dataMode.demoHint")}
          </Container>
        </div>
      )}

      <main id="main" className="flex-1 py-8">
        {error ? (
          <Container><p role="alert" className="card p-4 text-sm text-seal">{tk("app.loadError")} {error}</p></Container>
        ) : loading || !bank ? (
          <Container><p className="py-8 text-sm text-ink-muted" aria-live="polite">{tk("app.loading")}</p></Container>
        ) : (
          <Outlet />
        )}
      </main>
      <Footer />
    </div>
  );
}
