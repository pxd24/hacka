import { useEffect, useState, type ReactNode } from "react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ErrorNote, Field, OkNote, useSubmit } from "../components/Form";
import { Mark } from "../components/Logo";
import { hostedAccountsAvailable } from "../data";
import { peekInvite } from "../data/accounts";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";
import { homeFor, useAccount } from "../state/account";

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const L = {
  signIn: t("Sign in", "Prisijungti"),
  signInTitle: t("Sign in to Argent", "Prisijunkite prie Argent"),
  signInSub: t("For employees, managers and administrators of client companies.", "Klientų įmonių darbuotojams, vadovams ir administratoriams."),
  email: t("Email", "El. paštas"),
  password: t("Password", "Slaptažodis"),
  forgot: t("Forgot password?", "Pamiršote slaptažodį?"),
  sendReset: t("Send reset link", "Siųsti atkūrimo nuorodą"),
  resetSent: t("If an account exists for this email, a reset link is on its way.", "Jei tokia paskyra yra, atkūrimo nuoroda išsiųsta."),
  back: t("Back to sign in", "Grįžti į prisijungimą"),
  haveInvite: t("Have an invite code?", "Turite kvietimo kodą?"),
  createAccount: t("Create your account", "Susikurkite paskyrą"),
  justLooking: t("Just looking?", "Tik apsidairote?"),
  tryDemo: t("Try the demo without signing in", "Išbandykite demonstraciją neprisijungę"),
  offline: t("Client accounts need the hosted database, which this build does not have. The demo still works.", "Klientų paskyroms reikia internetinės duomenų bazės, kurios šioje versijoje nėra. Demonstracija veikia."),
  joinTitle: t("Join your team on Argent", "Prisijunkite prie komandos Argent platformoje"),
  joinSub: t("Use the invite code from your manager or from Argent.", "Naudokite kvietimo kodą, gautą iš vadovo arba Argent."),
  code: t("Invite code", "Kvietimo kodas"),
  check: t("Check code", "Tikrinti kodą"),
  invitedTo: t("Invite to", "Kvietimas į"),
  as: t("as", "kaip"),
  roles: { employee: t("employee", "darbuotojas"), manager: t("manager", "vadovas"), owner: t("platform owner", "platformos savininkas") } as Record<string, LocalizedText>,
  invalid: t("This invite has been used, revoked or has expired. Ask for a new one.", "Šis kvietimas jau panaudotas, atšauktas arba nebegalioja. Paprašykite naujo."),
  unknown: t("No invite found for this code.", "Tokio kvietimo kodo nėra."),
  fullName: t("Full name", "Vardas ir pavardė"),
  newPassword: t("Choose a password", "Sukurkite slaptažodį"),
  pwHint: t("At least 10 characters.", "Ne mažiau kaip 10 simbolių."),
  confirm: t("Repeat password", "Pakartokite slaptažodį"),
  mismatch: t("The passwords do not match.", "Slaptažodžiai nesutampa."),
  join: t("Create account and join", "Sukurti paskyrą ir prisijungti"),
  joinSignedIn: t("Join with this account", "Prisijungti su šia paskyra"),
  signedInAs: t("Signed in as", "Prisijungta kaip"),
  checkEmail: t("Almost done. We sent a confirmation link to your email. Open it, then sign in: your invite is applied automatically.", "Beveik baigta. Išsiuntėme patvirtinimo nuorodą el. paštu. Atidarykite ją ir prisijunkite – kvietimas bus pritaikytas automatiškai."),
  already: t("Already have an account?", "Jau turite paskyrą?"),
  resetTitle: t("Set a new password", "Nustatykite naują slaptažodį"),
  save: t("Save password", "Išsaugoti slaptažodį"),
  resetNoSession: t("This reset link is invalid or has expired. Request a new one from the sign-in page.", "Ši atkūrimo nuoroda netinkama arba nebegalioja. Paprašykite naujos prisijungimo puslapyje."),
  pendingTitle: t("Your account is not linked to a company yet", "Jūsų paskyra dar nesusieta su įmone"),
  signOut: t("Sign out", "Atsijungti"),
};

function AuthCard({ title, sub, children }: { title: string; sub?: string; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-12 sm:py-20">
      <div className="card p-6 sm:p-8">
        <Mark size={28} />
        <h1 className="font-display text-2xl sm:text-3xl mt-5">{title}</h1>
        {sub && <p className="mt-2 text-sm text-ink-muted">{sub}</p>}
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

export function LoginPage() {
  const { tx } = useI18n();
  const { account, signIn, requestPasswordReset } = useAccount();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [forgot, setForgot] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const { busy, error, run } = useSubmit();

  if (account.kind === "member" || account.kind === "owner") return <Navigate to={params.get("next") ?? homeFor(account)} replace />;
  if (account.kind === "pending") return <Navigate to="/join" replace />;
  const offline = !hostedAccountsAvailable();

  return (
    <AuthCard title={tx(forgot ? L.forgot : L.signInTitle)} sub={forgot ? undefined : tx(L.signInSub)}>
      {offline && <ErrorNote>{tx(L.offline)}</ErrorNote>}
      {forgot ? (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await requestPasswordReset(email); setResetSent(true); }); }}>
          <Field label={tx(L.email)} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <ErrorNote>{error}</ErrorNote>
          {resetSent ? <OkNote>{tx(L.resetSent)}</OkNote> : <button className="btn btn-primary w-full" disabled={busy || offline}>{tx(L.sendReset)}</button>}
          <button type="button" className="text-sm font-semibold text-slate underline" onClick={() => { setForgot(false); setResetSent(false); }}>{tx(L.back)}</button>
        </form>
      ) : (
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); void run(async () => { await signIn(email, password); navigate(params.get("next") ?? "/after-login", { replace: true }); }); }}>
          <Field label={tx(L.email)} type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Field label={tx(L.password)} type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn-primary w-full" disabled={busy || offline}>{tx(L.signIn)}</button>
          <button type="button" className="text-sm font-semibold text-slate underline" onClick={() => setForgot(true)}>{tx(L.forgot)}</button>
        </form>
      )}
      <div className="mt-8 border-t border-mist pt-5 space-y-2 text-sm">
        <p>{tx(L.haveInvite)} <Link to="/join" className="font-semibold">{tx(L.createAccount)}</Link></p>
        <p>{tx(L.justLooking)} <Link to="/demo" className="font-semibold">{tx(L.tryDemo)}</Link></p>
      </div>
    </AuthCard>
  );
}

/** Sends a signed-in person to their home once the account is known. */
export function AfterLogin() {
  const { account, loading } = useAccount();
  if (loading) return null;
  return <Navigate to={homeFor(account)} replace />;
}

export function JoinPage() {
  const { tx } = useI18n();
  const { account, signUp, redeem, signOut } = useAccount();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [code, setCode] = useState(params.get("code") ?? "");
  const [peek, setPeek] = useState<Awaited<ReturnType<typeof peekInvite>> | "none" | null>(null);
  const [f, setF] = useState({ fullName: "", email: "", password: "", confirm: "" });
  const [checkEmail, setCheckEmail] = useState(false);
  const { busy, error, run, setError } = useSubmit();
  const offline = !hostedAccountsAvailable();

  const look = (c: string) => run(async () => {
    const p = c.trim() ? await peekInvite(c.trim()) : null;
    setPeek(p ?? "none");
    if (p?.fullName) setF((x) => ({ ...x, fullName: x.fullName || p.fullName! }));
  });
  useEffect(() => { if (code && !offline) void look(code); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (account.kind === "member") return <Navigate to="/app" replace />;
  const signedIn = account.kind === "pending" || account.kind === "owner";
  const valid = peek && peek !== "none" && peek.valid;

  return (
    <AuthCard title={tx(signedIn && !valid && account.kind === "pending" ? L.pendingTitle : L.joinTitle)} sub={tx(L.joinSub)}>
      {offline && <ErrorNote>{tx(L.offline)}</ErrorNote>}
      {checkEmail ? <OkNote>{tx(L.checkEmail)}</OkNote> : (
        <div className="space-y-4">
          {signedIn && <p className="text-sm text-ink-muted">{tx(L.signedInAs)} <strong className="text-navy">{account.email}</strong> · <button className="underline" onClick={() => void signOut().then(() => location.replace("/join"))}>{tx(L.signOut)}</button></p>}
          <form className="flex gap-2 items-end" onSubmit={(e) => { e.preventDefault(); void look(code); }}>
            <div className="flex-1"><Field label={tx(L.code)} required value={code} onChange={(e) => { setCode(e.target.value.toUpperCase()); setPeek(null); }} autoComplete="off" spellCheck={false} className="field mt-1 w-full px-3 py-2.5 font-mono tracking-widest" /></div>
            <button className="btn btn-secondary" disabled={busy || offline}>{tx(L.check)}</button>
          </form>
          {peek === "none" && <ErrorNote>{tx(L.unknown)}</ErrorNote>}
          {peek && peek !== "none" && !peek.valid && <ErrorNote>{tx(L.invalid)}</ErrorNote>}
          {valid && (
            <>
              <OkNote>{tx(L.invitedTo)} <strong>{peek.company}</strong> {tx(L.as)} {tx(L.roles[peek.role] ?? L.roles.employee)}.</OkNote>
              <form className="space-y-4" onSubmit={(e) => {
                e.preventDefault();
                if (!signedIn && f.password !== f.confirm) { setError(tx(L.mismatch)); return; }
                void run(async () => {
                  if (signedIn) { await redeem(code, f.fullName); navigate("/after-login", { replace: true }); return; }
                  const r = await signUp(f.email, f.password, code, f.fullName);
                  if (r === "check-email") setCheckEmail(true); else navigate("/after-login", { replace: true });
                });
              }}>
                {peek.role !== "owner" && <Field label={tx(L.fullName)} required minLength={2} maxLength={120} autoComplete="name" value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />}
                {!signedIn && <>
                  <Field label={tx(L.email)} type="email" required autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
                  <Field label={tx(L.newPassword)} type="password" required minLength={10} autoComplete="new-password" hint={tx(L.pwHint)} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
                  <Field label={tx(L.confirm)} type="password" required minLength={10} autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} />
                </>}
                <ErrorNote>{error}</ErrorNote>
                <button className="btn btn-primary w-full" disabled={busy}>{tx(signedIn ? L.joinSignedIn : L.join)}</button>
              </form>
            </>
          )}
          {!valid && <ErrorNote>{error}</ErrorNote>}
        </div>
      )}
      {!signedIn && <p className="mt-8 border-t border-mist pt-5 text-sm">{tx(L.already)} <Link to="/login" className="font-semibold">{tx(L.signIn)}</Link></p>}
    </AuthCard>
  );
}

export function ResetPasswordPage() {
  const { tx } = useI18n();
  const { setNewPassword, account, loading } = useAccount();
  const navigate = useNavigate();
  const [pw, setPw] = useState({ a: "", b: "" });
  const { busy, error, run, setError } = useSubmit();
  if (loading) return null;
  const hasSession = account.kind !== "visitor" && account.kind !== "demo";
  return (
    <AuthCard title={tx(L.resetTitle)}>
      {!hasSession ? <ErrorNote>{tx(L.resetNoSession)}</ErrorNote> : (
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          if (pw.a !== pw.b) { setError(tx(L.mismatch)); return; }
          void run(async () => { await setNewPassword(pw.a); navigate("/after-login", { replace: true }); });
        }}>
          <Field label={tx(L.newPassword)} type="password" required minLength={10} autoComplete="new-password" hint={tx(L.pwHint)} value={pw.a} onChange={(e) => setPw({ ...pw, a: e.target.value })} />
          <Field label={tx(L.confirm)} type="password" required minLength={10} autoComplete="new-password" value={pw.b} onChange={(e) => setPw({ ...pw, b: e.target.value })} />
          <ErrorNote>{error}</ErrorNote>
          <button className="btn btn-primary w-full" disabled={busy}>{tx(L.save)}</button>
        </form>
      )}
    </AuthCard>
  );
}

/** /demo: enter the shared demo (signs out of a client account first). */
export function StartDemo() {
  const { startDemo } = useAccount();
  const navigate = useNavigate();
  useEffect(() => { void startDemo().then(() => navigate("/app", { replace: true })); }, [startDemo, navigate]);
  return <p className="p-8 text-sm text-ink-muted" role="status">…</p>;
}
