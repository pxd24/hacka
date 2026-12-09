import { useCallback, useEffect, useState } from "react";
import { Container } from "../components/Layout";
import { CopyButton, ErrorNote, Field, OkNote, SeatBar, useSubmit } from "../components/Form";
import {
  createCompany, createInvite, inviteLink, inviteStatus, listAccessRequests, listCompanies, listInvites, revokeInvite, seatsInUse, updateBank,
  type AccessRequest, type Company, type Invite,
} from "../data/accounts";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const L = {
  eyebrow: t("Platform owner", "Platformos savininkas"),
  title: t("Owner board", "Savininko skydelis"),
  clientBanks: t("Client banks", "Klientų bankai"),
  demoBanks: t("Demo banks", "Demonstraciniai bankai"),
  demoHint: t("Used by the public demo. You can rename and recolour them; they have no accounts or seat limits.", "Naudojami viešoje demonstracijoje. Galite juos pervadinti ir pakeisti spalvas; jie neturi paskyrų ar vietų limitų."),
  mgrAccounts: t("Manager accounts in use", "Naudojamos vadovų paskyros"),
  empAccounts: t("Employee accounts in use", "Naudojamos darbuotojų paskyros"),
  requests: t("Access requests", "Prieigos užklausos"),
  none: t("No client banks yet. Add the first one.", "Klientų bankų dar nėra. Pridėkite pirmąjį."),
  managersN: t("managers", "vadovai"),
  employeesN: t("employees", "darbuotojai"),
  openInv: t("open invites", "aktyvūs kvietimai"),
  managers: t("Managers", "Vadovai"),
  employees: t("Employees", "Darbuotojai"),
  demo: t("Demo", "Demo"),
  edit: t("Edit", "Redaguoti"),
  close: t("Close", "Uždaryti"),
  editBank: t("Bank details", "Banko duomenys"),
  save: t("Save changes", "Išsaugoti pakeitimus"),
  saved: t("Saved.", "Išsaugota."),
  inviteManager: t("Invite a manager", "Pakviesti vadovą"),
  managerName: t("Manager's name (optional)", "Vadovo vardas (neprivaloma)"),
  managerEmail: t("Manager's email (optional, locks the invite to it)", "Vadovo el. paštas (neprivaloma, kvietimas bus tik jam)"),
  create: t("Create invite", "Sukurti kvietimą"),
  noManagerSeats: t("All manager accounts are in use. Raise the manager limit first.", "Visos vadovų paskyros panaudotos. Pirmiausia padidinkite vadovų limitą."),
  inviteReady: t("Invite created. Send this link to the manager; it works once and expires in 14 days.", "Kvietimas sukurtas. Nusiųskite šią nuorodą vadovui; ji veikia vieną kartą ir galioja 14 dienų."),
  copy: t("Copy link", "Kopijuoti nuorodą"),
  copied: t("Copied", "Nukopijuota"),
  invites: t("Invites", "Kvietimai"),
  revoke: t("Revoke", "Atšaukti"),
  status: { open: t("open", "aktyvus"), used: t("used", "panaudotas"), revoked: t("revoked", "atšauktas"), expired: t("expired", "nebegalioja") } as Record<string, LocalizedText>,
  addBank: t("Add a bank", "Pridėti banką"),
  name: t("Bank name", "Banko pavadinimas"),
  short: t("Short name", "Trumpas pavadinimas"),
  primary: t("Primary colour", "Pagrindinė spalva"),
  accent: t("Accent colour", "Akcento spalva"),
  managerSeats: t("Manager accounts", "Vadovų paskyros"),
  employeeSeats: t("Employee accounts", "Darbuotojų paskyros"),
  seatHint: t("Each limit counts members plus open invites of that role. Managers invite employees; only you can change the limits.", "Kiekvienas limitas apima to vaidmens narius ir aktyvius kvietimus. Vadovai kviečia darbuotojus; limitus keičiate tik jūs."),
  addBtn: t("Add bank", "Pridėti banką"),
  added: t("Bank added. Next: open it with Edit and invite its first manager.", "Bankas pridėtas. Toliau: atidarykite jį (Redaguoti) ir pakvieskite pirmąjį vadovą."),
  noRequests: t("No requests yet.", "Užklausų dar nėra."),
  team: t("team", "komanda"),
};

const fmt = (iso: string, locale: string) => new Date(iso).toLocaleDateString(locale === "lt" ? "lt-LT" : "en-GB", { day: "numeric", month: "short", year: "numeric" });

interface BankDraft { name: string; short: string; primary: string; accent: string; managers: string; employees: string }

/** Name, short name, colours and (for client banks) both seat limits. Used to add and to edit. */
function BankFields({ d, set, withSeats }: { d: BankDraft; set: (d: BankDraft) => void; withSeats: boolean }) {
  const { tx } = useI18n();
  return (
    <>
      <Field label={tx(L.name)} required minLength={2} maxLength={80} value={d.name} onChange={(e) => set({ ...d, name: e.target.value })} />
      <Field label={tx(L.short)} maxLength={24} value={d.short} onChange={(e) => set({ ...d, short: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        {(["primary", "accent"] as const).map((k) => (
          <label key={k} className="block text-sm"><span className="font-medium text-navy">{tx(k === "primary" ? L.primary : L.accent)}</span>
            <input type="color" className="mt-1 h-10 w-full cursor-pointer rounded border border-mist" value={d[k]} onChange={(e) => set({ ...d, [k]: e.target.value })} />
          </label>
        ))}
      </div>
      {withSeats && <>
        <div className="grid grid-cols-2 gap-3">
          <Field label={tx(L.managerSeats)} type="number" min={0} max={10000} required value={d.managers} onChange={(e) => set({ ...d, managers: e.target.value })} />
          <Field label={tx(L.employeeSeats)} type="number" min={0} max={100000} required value={d.employees} onChange={(e) => set({ ...d, employees: e.target.value })} />
        </div>
        <p className="text-xs text-ink-muted">{tx(L.seatHint)}</p>
      </>}
    </>
  );
}

const draftOf = (c: Company): BankDraft => ({
  name: c.name, short: c.shortName, primary: c.primaryColor, accent: c.accentColor,
  managers: String(c.seats.manager.limit), employees: String(c.seats.employee.limit),
});

function BankRow({ c, invites, onChange }: { c: Company; invites: Invite[]; onChange: () => void }) {
  const { tx, locale } = useI18n();
  const [open, setOpen] = useState(false);
  const [d, setD] = useState<BankDraft>(() => draftOf(c));
  const [mgr, setMgr] = useState({ name: "", email: "" });
  const [link, setLink] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const { busy, error, run } = useSubmit();
  const mgrFull = seatsInUse(c.seats.manager) >= c.seats.manager.limit;
  const mine = invites.filter((i) => i.bankId === c.id);
  const toggle = () => { if (!open) { setD(draftOf(c)); setMsg(null); } setOpen(!open); };

  return (
    <li className="card p-5">
      <div className="flex flex-wrap items-center gap-4">
        <span className="h-10 w-10 rounded-lg grid place-items-center text-white font-display" style={{ background: c.primaryColor }} aria-hidden>{c.shortName[0]}</span>
        <div className="flex-1 min-w-40">
          <p className="font-semibold text-navy">{c.name} {c.isDemo && <span className="badge badge-neutral ml-1">{tx(L.demo)}</span>}</p>
          {!c.isDemo && <p className="text-xs text-ink-muted">{c.seats.manager.members} {tx(L.managersN)} · {c.seats.employee.members} {tx(L.employeesN)} · {c.seats.manager.openInvites + c.seats.employee.openInvites} {tx(L.openInv)} · {fmt(c.createdAt, locale)}</p>}
        </div>
        {!c.isDemo && (
          <div className="w-40 space-y-2">
            <SeatBar label={tx(L.managers)} used={seatsInUse(c.seats.manager)} limit={c.seats.manager.limit} />
            <SeatBar label={tx(L.employees)} used={seatsInUse(c.seats.employee)} limit={c.seats.employee.limit} />
          </div>
        )}
        <button className="btn btn-secondary !py-2" aria-expanded={open} onClick={toggle}>{tx(open ? L.close : L.edit)}</button>
      </div>

      {open && (
        <div className={`mt-5 grid gap-6 border-t border-mist pt-5 ${c.isDemo ? "" : "md:grid-cols-2"}`}>
          <form className="space-y-3" onSubmit={(e) => {
            e.preventDefault();
            void run(async () => {
              await updateBank(c.id, { name: d.name, shortName: d.short, primaryColor: d.primary, accentColor: d.accent, employeeSeats: Number(d.employees), managerSeats: Number(d.managers) });
              setMsg(tx(L.saved)); onChange();
            });
          }}>
            <p className="font-semibold text-navy text-sm">{tx(L.editBank)}</p>
            <BankFields d={d} set={(x) => { setD(x); setMsg(null); }} withSeats={!c.isDemo} />
            <button className="btn btn-primary" disabled={busy}>{tx(L.save)}</button>
            <OkNote>{msg}</OkNote>
          </form>
          {!c.isDemo && (
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void run(async () => { const code = await createInvite(c.id, "manager", { fullName: mgr.name, email: mgr.email }); setLink(inviteLink(code)); setMgr({ name: "", email: "" }); onChange(); }); }}>
              <p className="font-semibold text-navy text-sm">{tx(L.inviteManager)}</p>
              <Field label={tx(L.managerName)} maxLength={120} value={mgr.name} onChange={(e) => setMgr({ ...mgr, name: e.target.value })} />
              <Field label={tx(L.managerEmail)} type="email" maxLength={200} value={mgr.email} onChange={(e) => setMgr({ ...mgr, email: e.target.value })} />
              {mgrFull ? <p className="text-sm text-seal">{tx(L.noManagerSeats)}</p> : <button className="btn btn-primary" disabled={busy}>{tx(L.create)}</button>}
            </form>
          )}
          <div className={`space-y-3 ${c.isDemo ? "" : "md:col-span-2"}`}>
            <ErrorNote>{error}</ErrorNote>
            {link && (
              <div className="rounded-md bg-ledger-soft p-3 text-sm">
                <p className="text-ledger">{tx(L.inviteReady)}</p>
                <div className="mt-2 flex flex-wrap items-center gap-2"><code className="break-all bg-white rounded px-2 py-1 text-xs">{link}</code><CopyButton text={link} label={tx(L.copy)} done={tx(L.copied)} /></div>
              </div>
            )}
            {mine.length > 0 && (
              <div>
                <p className="font-semibold text-navy text-sm">{tx(L.invites)}</p>
                <ul className="mt-2 divide-y divide-mist text-sm">
                  {mine.slice(0, 20).map((i) => {
                    const st = inviteStatus(i);
                    return (
                      <li key={i.code} className="py-2 flex flex-wrap items-center gap-3">
                        <code className="font-mono text-xs">{i.code}</code>
                        <span className="flex-1 truncate">{i.fullName ?? i.email ?? "—"} · {i.role}</span>
                        <span className={`badge ${st === "open" ? "badge-gold" : "badge-neutral"}`}>{tx(L.status[st])}</span>
                        {st === "open" && <>
                          <CopyButton text={inviteLink(i.code)} label={tx(L.copy)} done={tx(L.copied)} />
                          <button className="text-xs font-semibold text-seal underline" onClick={() => void run(async () => { await revokeInvite(i.code); onChange(); })}>{tx(L.revoke)}</button>
                        </>}
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

const emptyDraft: BankDraft = { name: "", short: "", primary: "#0a6cf0", accent: "#8ab4ff", managers: "2", employees: "25" };

export function OwnerPage() {
  const { tx, locale } = useI18n();
  const [banks, setBanks] = useState<Company[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [requests, setRequests] = useState<AccessRequest[]>([]);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [nb, setNb] = useState<BankDraft>(emptyDraft);
  const [added, setAdded] = useState(false);
  const { busy, error, run } = useSubmit();

  const load = useCallback(async () => {
    try {
      const [c, i, r] = await Promise.all([listCompanies(), listInvites(), listAccessRequests()]);
      setBanks(c); setInvites(i); setRequests(r); setLoadError(null);
    } catch (e) { setLoadError(e instanceof Error ? e.message : String(e)); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const clients = banks.filter((b) => !b.isDemo);
  const demos = banks.filter((b) => b.isDemo);
  const sum = (role: "manager" | "employee") =>
    `${clients.reduce((s, c) => s + seatsInUse(c.seats[role]), 0)}/${clients.reduce((s, c) => s + c.seats[role].limit, 0)}`;
  const row = (c: Company) => <BankRow key={c.id} c={c} invites={invites} onChange={() => void load()} />;

  return (
    <Container className="py-8">
      <p className="eyebrow">{tx(L.eyebrow)}</p>
      <h1 className="font-display text-3xl sm:text-4xl mt-1">{tx(L.title)}</h1>
      <ErrorNote>{loadError}</ErrorNote>

      <dl className="mt-6 grid gap-4 grid-cols-2 lg:grid-cols-4">
        {([[L.clientBanks, clients.length], [L.mgrAccounts, sum("manager")], [L.empAccounts, sum("employee")], [L.requests, requests.length]] as [LocalizedText, number | string][]).map(([l, v], i) => (
          <div key={i} className="card p-5"><dt className="text-sm text-ink-muted">{tx(l)}</dt><dd className="font-display text-3xl text-navy mt-1">{v}</dd></div>
        ))}
      </dl>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-8">
          <section>
            <h2 className="font-display text-2xl">{tx(L.clientBanks)}</h2>
            {clients.length === 0 ? <p className="mt-4 card p-5 text-sm text-ink-muted">{tx(L.none)}</p> : <ul className="mt-4 space-y-3">{clients.map(row)}</ul>}
          </section>
          {demos.length > 0 && (
            <section>
              <h2 className="font-display text-2xl">{tx(L.demoBanks)}</h2>
              <p className="mt-1 text-sm text-ink-muted">{tx(L.demoHint)}</p>
              <ul className="mt-4 space-y-3">{demos.map(row)}</ul>
            </section>
          )}
        </div>

        <div className="space-y-6">
          <section className="card p-6" id="add-bank">
            <h2 className="font-semibold text-navy">{tx(L.addBank)}</h2>
            <form className="mt-4 space-y-3" onSubmit={(e) => {
              e.preventDefault();
              void run(async () => {
                await createCompany(nb.name, nb.short, nb.primary, nb.accent, Number(nb.employees), Number(nb.managers));
                setAdded(true); setNb({ ...nb, name: "", short: "" }); await load();
              });
            }}>
              <BankFields d={nb} set={(x) => { setNb(x); setAdded(false); }} withSeats />
              <ErrorNote>{error}</ErrorNote>
              {added && <OkNote>{tx(L.added)}</OkNote>}
              <button className="btn btn-primary w-full" disabled={busy}>{tx(L.addBtn)}</button>
            </form>
          </section>

          <section className="card p-6">
            <h2 className="font-semibold text-navy">{tx(L.requests)}</h2>
            {requests.length === 0 ? <p className="mt-3 text-sm text-ink-muted">{tx(L.noRequests)}</p> : (
              <ul className="mt-3 divide-y divide-mist text-sm">
                {requests.map((r) => (
                  <li key={r.id} className="py-3">
                    <p className="font-semibold text-navy">{r.company}{r.teamSize ? <span className="font-normal text-ink-muted"> · {r.teamSize} {tx(L.team)}</span> : null}</p>
                    <p className="text-ink-muted">{r.contactName} · <a href={`mailto:${r.email}`}>{r.email}</a> · {fmt(r.createdAt, locale)}</p>
                    {r.message && <p className="mt-1 whitespace-pre-line">{r.message}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </Container>
  );
}
