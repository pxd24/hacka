import { useCallback, useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { Container } from "../components/Layout";
import { CopyButton, ErrorNote, Field, SeatBar, useSubmit } from "../components/Form";
import { createInvite, getSeatLimits, inviteLink, inviteStatus, listInvites, removeMember, revokeInvite, type Invite, type SeatRole } from "../data/accounts";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";
import { useAccount } from "../state/account";
import { useDemo } from "../state/demo";
import { useTeam } from "../state/team";

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const L = {
  title: t("People and accounts", "Žmonės ir paskyros"),
  seats: t("Accounts", "Paskyros"),
  seatsBody: t("Members plus open invites, counted separately for managers and employees. To change a limit, contact Argent.", "Nariai ir aktyvūs kvietimai, skaičiuojami atskirai vadovams ir darbuotojams. Norėdami pakeisti limitą, susisiekite su Argent."),
  full: t("All accounts are in use. Revoke an invite, remove a member or ask Argent for more accounts.", "Visos paskyros panaudotos. Atšaukite kvietimą, pašalinkite narį arba paprašykite Argent daugiau paskyrų."),
  roleFull: t("no accounts left", "paskyrų neliko"),
  managers: t("Managers", "Vadovai"),
  employees: t("Employees", "Darbuotojai"),
  invite: t("Invite someone", "Pakviesti žmogų"),
  name: t("Name", "Vardas ir pavardė"),
  email: t("Email (optional, locks the invite to it)", "El. paštas (neprivaloma, kvietimas bus tik jam)"),
  jobTitle: t("Job title (optional)", "Pareigos (neprivaloma)"),
  dept: t("Department", "Skyrius"),
  role: t("Role", "Vaidmuo"),
  employee: t("Employee", "Darbuotojas"),
  manager: t("Manager", "Vadovas"),
  create: t("Create invite link", "Sukurti kvietimo nuorodą"),
  ready: t("Send this link to them. It works once and expires in 14 days.", "Nusiųskite šią nuorodą. Ji veikia vieną kartą ir galioja 14 dienų."),
  copy: t("Copy link", "Kopijuoti nuorodą"),
  copied: t("Copied", "Nukopijuota"),
  open: t("Open invites", "Aktyvūs kvietimai"),
  noOpen: t("No open invites.", "Aktyvių kvietimų nėra."),
  revoke: t("Revoke", "Atšaukti"),
  members: t("Members", "Nariai"),
  remove: t("Remove", "Pašalinti"),
  confirmRemove: t("Remove this person? They lose access immediately and their seat is freed. Their past results stay in team analytics.", "Pašalinti šį žmogų? Jis iškart neteks prieigos, o vieta atsilaisvins. Ankstesni rezultatai liks komandos analitikoje."),
  you: t("you", "jūs"),
  expires: t("expires", "galioja iki"),
};

export function PeoplePage() {
  const { tx, locale } = useI18n();
  const { account } = useAccount();
  const { bank, isDemo, employeeId } = useDemo();
  const { employees, departments, reload } = useTeam();
  const [limits, setLimits] = useState<Record<SeatRole, number>>({ employee: 0, manager: 0 });
  const [invites, setInvites] = useState<Invite[]>([]);
  const [f, setF] = useState({ name: "", email: "", title: "", dept: "", role: "employee" as "employee" | "manager" });
  const [link, setLink] = useState<string | null>(null);
  const { busy, error, run } = useSubmit();

  const load = useCallback(async () => {
    if (!bank || isDemo) return;
    const [l, i] = await Promise.all([getSeatLimits(bank.id), listInvites(bank.id)]);
    setLimits(l); setInvites(i);
  }, [bank, isDemo]);
  useEffect(() => { void load(); }, [load]);

  if (isDemo || account.kind !== "member" || account.role === "employee") return <Navigate to="/app" replace />;

  const open = invites.filter((i) => inviteStatus(i) === "open");
  const roleOf = (r: string): SeatRole => (r === "employee" ? "employee" : "manager");
  const usedBy = (role: SeatRole) => employees.filter((e) => roleOf(e.role) === role).length + open.filter((i) => i.role === role).length;
  const left = (role: SeatRole) => usedBy(role) < limits[role];
  const role: SeatRole = left(f.role) ? f.role : left("employee") ? "employee" : "manager";
  const fmt = (iso: string) => new Date(iso).toLocaleDateString(locale === "lt" ? "lt-LT" : "en-GB", { day: "numeric", month: "short" });

  return (
    <Container>
      <p className="eyebrow">{bank?.name}</p>
      <h1 className="font-display text-3xl sm:text-4xl mt-1">{tx(L.title)}</h1>

      <section className="mt-6 card p-5">
        <p className="font-semibold text-navy text-sm">{tx(L.seats)}</p>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <SeatBar label={tx(L.managers)} used={usedBy("manager")} limit={limits.manager} />
          <SeatBar label={tx(L.employees)} used={usedBy("employee")} limit={limits.employee} />
        </div>
        <p className="mt-3 text-xs text-ink-muted">{tx(L.seatsBody)}</p>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <section className="card p-6">
          <h2 className="font-semibold text-navy">{tx(L.invite)}</h2>
          {!left("employee") && !left("manager") ? <p className="mt-3 text-sm text-seal">{tx(L.full)}</p> : (
            <form className="mt-4 space-y-3" onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                const code = await createInvite(bank!.id, role, { departmentId: f.dept || departments[0]?.id, fullName: f.name, email: f.email, title: f.title });
                setLink(inviteLink(code)); setF({ ...f, name: "", email: "", title: "" }); await load();
              });
            }}>
              <Field label={tx(L.name)} required minLength={2} maxLength={120} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
              <Field label={tx(L.email)} type="email" maxLength={200} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
              <Field label={tx(L.jobTitle)} maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-sm"><span className="font-medium text-navy">{tx(L.dept)}</span>
                  <select className="field mt-1 w-full px-3 py-2.5" value={f.dept || departments[0]?.id || ""} onChange={(e) => setF({ ...f, dept: e.target.value })}>
                    {departments.map((d) => <option key={d.id} value={d.id}>{tx(d.name)}</option>)}
                  </select>
                </label>
                <label className="block text-sm"><span className="font-medium text-navy">{tx(L.role)}</span>
                  <select className="field mt-1 w-full px-3 py-2.5" value={role} onChange={(e) => setF({ ...f, role: e.target.value as SeatRole })}>
                    <option value="employee" disabled={!left("employee")}>{tx(L.employee)}{!left("employee") && ` (${tx(L.roleFull)})`}</option>
                    <option value="manager" disabled={!left("manager")}>{tx(L.manager)}{!left("manager") && ` (${tx(L.roleFull)})`}</option>
                  </select>
                </label>
              </div>
              <ErrorNote>{error}</ErrorNote>
              <button className="btn btn-primary w-full" disabled={busy}>{tx(L.create)}</button>
            </form>
          )}
          {link && (
            <div className="mt-4 rounded-md bg-ledger-soft p-3 text-sm">
              <p className="text-ledger">{tx(L.ready)}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2"><code className="break-all bg-white rounded px-2 py-1 text-xs">{link}</code><CopyButton text={link} label={tx(L.copy)} done={tx(L.copied)} /></div>
            </div>
          )}
        </section>

        <div className="space-y-6 min-w-0">
          <section className="card p-6">
            <h2 className="font-semibold text-navy">{tx(L.open)} · {open.length}</h2>
            {open.length === 0 ? <p className="mt-3 text-sm text-ink-muted">{tx(L.noOpen)}</p> : (
              <ul className="mt-3 divide-y divide-mist text-sm">
                {open.map((i) => (
                  <li key={i.code} className="py-2 flex flex-wrap items-center gap-3">
                    <span className="flex-1 min-w-32 truncate">{i.fullName ?? i.email ?? i.code} <span className="text-ink-muted">· {tx(i.role === "manager" ? L.manager : L.employee)} · {tx(L.expires)} {fmt(i.expiresAt)}</span></span>
                    <CopyButton text={inviteLink(i.code)} label={tx(L.copy)} done={tx(L.copied)} />
                    <button className="text-xs font-semibold text-seal underline" onClick={() => void run(async () => { await revokeInvite(i.code); await load(); })}>{tx(L.revoke)}</button>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section className="card p-6">
            <h2 className="font-semibold text-navy">{tx(L.members)} · {employees.length}</h2>
            <ul className="mt-3 divide-y divide-mist text-sm">
              {employees.map((e) => {
                const d = departments.find((x) => x.id === e.departmentId);
                return (
                  <li key={e.id} className="py-2 flex flex-wrap items-center gap-3">
                    <span className="flex-1 min-w-32">
                      <span className="font-medium text-navy">{e.fullName}</span>{e.id === employeeId && <span className="ml-1 badge badge-gold">{tx(L.you)}</span>}
                      <span className="block text-xs text-ink-muted">{tx(e.role === "employee" ? L.employee : L.manager)}{d && ` · ${tx(d.name)}`}{e.email && ` · ${e.email}`}</span>
                    </span>
                    {e.id !== employeeId && (
                      <button className="text-xs font-semibold text-seal underline" onClick={() => {
                        if (!window.confirm(tx(L.confirmRemove))) return;
                        void run(async () => { await removeMember(e.id); await Promise.all([reload(), load()]); });
                      }}>{tx(L.remove)}</button>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>
      </div>
    </Container>
  );
}
