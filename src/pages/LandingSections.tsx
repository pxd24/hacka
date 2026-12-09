import { useState } from "react";
import { Container } from "../components/Layout";
import { ErrorNote, Field, OkNote, useSubmit } from "../components/Form";
import { hostedAccountsAvailable } from "../data";
import { submitAccessRequest } from "../data/accounts";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const L = {
  accEyebrow: t("Accounts and access", "Paskyros ir prieiga"),
  accTitle: t("Every company gets its own space, sized to its team", "Kiekviena įmonė gauna savo erdvę, pritaikytą komandos dydžiui"),
  steps: [
    [t("Your company is set up", "Sukuriama jūsų įmonės erdvė"), t("We create your private workspace and agree the number of accounts (seats) with you.", "Sukuriame privačią darbo erdvę ir su jumis suderiname paskyrų (vietų) skaičių.")],
    [t("Managers get an invite", "Vadovai gauna kvietimą"), t("Your training lead receives a one-time invite link and creates a manager login.", "Jūsų mokymų vadovas gauna vienkartinę kvietimo nuorodą ir susikuria vadovo paskyrą.")],
    [t("Managers invite the team", "Vadovai pakviečia komandą"), t("Managers issue employee invites up to the seat limit and brand the platform in the Studio.", "Vadovai kviečia darbuotojus iki vietų limito ir pritaiko platformą studijoje.")],
    [t("Data stays inside the company", "Duomenys lieka įmonėje"), t("Each company's people and results are isolated in the database. Employees see their own answers; managers see their team.", "Kiekvienos įmonės žmonės ir rezultatai duomenų bazėje atskirti. Darbuotojai mato savo atsakymus, vadovai – savo komandos.")],
  ] as [LocalizedText, LocalizedText][],
  reqEyebrow: t("Request access", "Prieigos užklausa"),
  reqTitle: t("Bring Argent to your bank", "Argent jūsų bankui"),
  reqBody: t("Tell us about your team. We reply with a setup proposal; nothing is created until you agree.", "Papasakokite apie savo komandą. Atsakysime su pasiūlymu; niekas nesukuriama, kol nesutiksite."),
  company: t("Company", "Įmonė"),
  name: t("Your name", "Jūsų vardas"),
  email: t("Work email", "Darbo el. paštas"),
  size: t("Number of people to train", "Mokomų žmonių skaičius"),
  message: t("Anything we should know? (optional)", "Ką turėtume žinoti? (neprivaloma)"),
  send: t("Send request", "Siųsti užklausą"),
  sent: t("Thank you. Your request has been received.", "Ačiū. Jūsų užklausa gauta."),
  offline: t("Requests need the hosted database, which this build does not have.", "Užklausoms reikia internetinės duomenų bazės, kurios šioje versijoje nėra."),
  privacy: t("We use these details only to reply to you.", "Šiuos duomenis naudosime tik atsakymui."),
};

export function AccountsSection() {
  const { tx } = useI18n();
  return (
    <section className="py-16 sm:py-24 bg-white border-y border-mist">
      <Container>
        <p className="eyebrow">{tx(L.accEyebrow)}</p>
        <h2 className="font-display text-3xl sm:text-4xl mt-3 max-w-3xl leading-tight">{tx(L.accTitle)}</h2>
        <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {L.steps.map(([title, body], i) => (
            <li key={i} className="border-t-2 pt-5" style={{ borderColor: "#0a6cf0" }}>
              <span className="font-display text-3xl text-silver">{i + 1}</span>
              <h3 className="mt-2 font-semibold text-lg">{tx(title)}</h3>
              <p className="mt-2 text-sm leading-relaxed">{tx(body)}</p>
            </li>
          ))}
        </ol>
      </Container>
    </section>
  );
}

export function AccessRequestForm() {
  const { tx } = useI18n();
  const [f, setF] = useState({ company: "", contactName: "", email: "", teamSize: "", message: "" });
  const [sent, setSent] = useState(false);
  const { busy, error, run } = useSubmit();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  return (
    <section id="access" className="py-16 sm:py-24 scroll-mt-20">
      <Container className="grid gap-10 lg:grid-cols-[1fr_1.2fr]">
        <div>
          <p className="eyebrow">{tx(L.reqEyebrow)}</p>
          <h2 className="font-display text-3xl sm:text-4xl mt-3">{tx(L.reqTitle)}</h2>
          <p className="mt-4 leading-relaxed max-w-md">{tx(L.reqBody)}</p>
        </div>
        <form className="card p-6 sm:p-8 grid gap-4 sm:grid-cols-2" onSubmit={(e) => {
          e.preventDefault();
          void run(async () => {
            await submitAccessRequest({ ...f, teamSize: Number(f.teamSize) || undefined });
            setSent(true);
          });
        }}>
          {sent ? <div className="sm:col-span-2"><OkNote>{tx(L.sent)}</OkNote></div> : <>
            <Field label={tx(L.company)} required minLength={2} maxLength={120} value={f.company} onChange={set("company")} autoComplete="organization" />
            <Field label={tx(L.name)} required minLength={2} maxLength={120} value={f.contactName} onChange={set("contactName")} autoComplete="name" />
            <Field label={tx(L.email)} type="email" required maxLength={200} value={f.email} onChange={set("email")} autoComplete="email" />
            <Field label={tx(L.size)} type="number" min={1} max={100000} value={f.teamSize} onChange={set("teamSize")} />
            <label className="block text-sm sm:col-span-2"><span className="font-medium text-navy">{tx(L.message)}</span>
              <textarea className="field mt-1 w-full px-3 py-2.5" rows={3} maxLength={2000} value={f.message} onChange={set("message")} />
            </label>
            <div className="sm:col-span-2 space-y-3">
              <ErrorNote>{error}</ErrorNote>
              {!hostedAccountsAvailable() && <ErrorNote>{tx(L.offline)}</ErrorNote>}
              <button className="btn btn-primary" disabled={busy || !hostedAccountsAvailable()}>{tx(L.send)}</button>
              <p className="text-xs text-ink-muted">{tx(L.privacy)}</p>
            </div>
          </>}
        </form>
      </Container>
    </section>
  );
}
