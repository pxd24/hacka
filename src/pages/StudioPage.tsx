import { useEffect, useState } from "react";
import { Container } from "../components/Layout";
import { modules } from "../content/modules";
import { specialisations } from "../content/specialisations";
import type { LocalizedText } from "../data/types";
import { useI18n } from "../i18n";
import { useDemo, type BankConfig } from "../state/demo";

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const L = {
  eyebrow: t("Bank Configuration Studio", "Banko konfigūravimo studija"),
  intro: t("Each bank tailors Argent to its own brand, programme and standards. Switch banks in the header to see the platform re-brand.", "Kiekvienas bankas pritaiko „Argent“ savo prekės ženklui, programai ir standartams. Perjunkite banką viršuje ir pamatysite, kaip platforma pasikeičia."),
  storageClient: t("Changes apply to everyone in your company as soon as you save. Only managers can edit these settings.", "Pakeitimai iškart taikomi visiems jūsų įmonės darbuotojams. Šiuos nustatymus gali keisti tik vadovai."),
  storage: t("Demo mode: settings are saved in this browser only, per bank. In production they would be stored per tenant with admin-only write access.", "Demonstracinis režimas: nustatymai saugomi tik šioje naršyklėje, atskirai kiekvienam bankui. Produkcijoje jie būtų saugomi pagal klientą, keisti galėtų tik administratoriai."),
  brand: t("Brand", "Prekės ženklas"),
  name: t("Display name", "Rodomas pavadinimas"),
  primary: t("Primary colour", "Pagrindinė spalva"),
  accent: t("Accent colour", "Akcento spalva"),
  programme: t("Training programme", "Mokymų programa"),
  programmeHint: t("Turn specialisations on or off. Disabled ones disappear from employee and manager views.", "Įjunkite arba išjunkite specializacijas. Išjungtos nerodomos darbuotojų ir vadovų puslapiuose."),
  modulesLabel: t("modules", "moduliai"),
  standards: t("Standards", "Standartai"),
  pass: t("Pass mark", "Išlaikymo riba"),
  passHint: t("Score at which a challenge counts as passed on dashboards.", "Rezultatas, nuo kurio iššūkis laikomas įveiktu."),
  welcome: t("Welcome message for employees", "Pasveikinimas darbuotojams"),
  preview: t("Preview", "Peržiūra"),
  previewBtn: t("Start challenge", "Pradėti iššūkį"),
  save: t("Save settings", "Išsaugoti nustatymus"),
  saved: t("Saved. The whole platform now uses these settings.", "Išsaugota. Visa platforma dabar naudoja šiuos nustatymus."),
  reset: t("Reset to defaults", "Atkurti numatytuosius"),
  atLeastOne: t("Keep at least one specialisation enabled.", "Palikite įjungtą bent vieną specializaciją."),
  contrast: t("Low contrast with white text. Choose a darker primary colour.", "Mažas kontrastas su baltu tekstu. Pasirinkite tamsesnę pagrindinę spalvą."),
};

/** WCAG contrast ratio of a hex colour against white. */
function contrastWithWhite(hex: string): number {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
  const lum = 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  return 1.05 / (lum + 0.05);
}

export function StudioPage() {
  const { tx } = useI18n();
  const { baseBank, config, saveConfig, resetConfig, isDemo } = useDemo();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<BankConfig | null>(config);
  const [saved, setSaved] = useState(false);
  useEffect(() => { setDraft(config); }, [config]);
  useEffect(() => { setSaved(false); }, [baseBank?.id]);
  if (!draft || !baseBank) return <Container><p>…</p></Container>;

  const set = (p: Partial<BankConfig>) => { setDraft({ ...draft, ...p }); setSaved(false); };
  const lowContrast = contrastWithWhite(draft.primaryColor) < 4.5;
  const noneEnabled = draft.enabledSpecialisations.length === 0;
  const badHex = ![draft.primaryColor, draft.accentColor].every((c) => /^#[0-9a-fA-F]{6}$/.test(c));

  return (
    <Container>
      <p className="eyebrow">{tx(L.eyebrow)}</p>
      <h1 className="font-display text-3xl sm:text-4xl mt-1">{baseBank.name}</h1>
      <p className="mt-2 max-w-2xl text-ink-muted">{tx(L.intro)}</p>
      <p className="mt-4 card p-4 text-sm border-l-4 border-l-gold">{tx(isDemo ? L.storage : L.storageClient)}</p>

      <form className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]" onSubmit={(e) => {
        e.preventDefault(); if (noneEnabled || badHex || saving) return;
        setSaving(true); setSaveError(null);
        saveConfig(draft).then(() => setSaved(true), (err: unknown) => setSaveError(err instanceof Error ? err.message : String(err))).finally(() => setSaving(false));
      }}>
        <div className="space-y-6">
          <fieldset className="card p-6">
            <legend className="font-semibold text-navy px-1">{tx(L.brand)}</legend>
            <label className="block text-sm"><span className="text-ink-muted">{tx(L.name)}</span>
              <input className="field mt-1 w-full px-3 py-2" value={draft.displayName} maxLength={60} onChange={(e) => set({ displayName: e.target.value })} />
            </label>
            <div className="mt-4 grid grid-cols-2 gap-4">
              {(["primaryColor", "accentColor"] as const).map((k) => (
                <label key={k} className="block text-sm"><span className="text-ink-muted">{tx(k === "primaryColor" ? L.primary : L.accent)}</span>
                  <span className="mt-1 flex items-center gap-2">
                    <input type="color" className="h-10 w-12 cursor-pointer rounded border border-mist" value={draft[k]} onChange={(e) => set({ [k]: e.target.value })} />
                    <input className="field w-full px-3 py-2 font-mono text-sm" value={draft[k]} pattern="#[0-9a-fA-F]{6}" aria-label={tx(k === "primaryColor" ? L.primary : L.accent)}
                      onChange={(e) => /^#[0-9a-fA-F]{0,6}$/.test(e.target.value) && set({ [k]: e.target.value })} />
                  </span>
                </label>
              ))}
            </div>
            {lowContrast && <p className="mt-2 text-sm text-seal" role="alert">{tx(L.contrast)}</p>}
          </fieldset>

          <fieldset className="card p-6">
            <legend className="font-semibold text-navy px-1">{tx(L.programme)}</legend>
            <p className="text-xs text-ink-muted">{tx(L.programmeHint)}</p>
            <ul className="mt-3 space-y-2">
              {specialisations.map((s) => {
                const on = draft.enabledSpecialisations.includes(s.id);
                const count = modules.filter((m) => m.specialisation === s.id).length;
                return (
                  <li key={s.id}>
                    <label className="flex items-center gap-3 rounded-md border border-mist p-3 cursor-pointer hover:bg-parchment">
                      <input type="checkbox" className="h-4 w-4" checked={on}
                        onChange={() => set({ enabledSpecialisations: on ? draft.enabledSpecialisations.filter((x) => x !== s.id) : [...draft.enabledSpecialisations, s.id] })} />
                      <span className="flex-1 text-sm font-medium">{tx(s.name)}</span>
                      <span className="text-xs text-ink-muted">{count} {tx(L.modulesLabel)}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
            {noneEnabled && <p className="mt-2 text-sm text-seal" role="alert">{tx(L.atLeastOne)}</p>}
          </fieldset>

          <fieldset className="card p-6">
            <legend className="font-semibold text-navy px-1">{tx(L.standards)}</legend>
            <label className="block text-sm"><span className="text-ink-muted">{tx(L.pass)}: <strong className="text-navy">{draft.passMark}</strong></span>
              <input type="range" min={50} max={90} step={5} className="mt-2 w-full" value={draft.passMark} onChange={(e) => set({ passMark: Number(e.target.value) })} />
            </label>
            <p className="text-xs text-ink-muted">{tx(L.passHint)}</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(["en", "lt"] as const).map((lng) => (
                <label key={lng} className="block text-sm"><span className="text-ink-muted">{tx(L.welcome)} ({lng.toUpperCase()})</span>
                  <textarea className="field mt-1 w-full px-3 py-2" rows={3} maxLength={240} value={draft.welcome[lng]}
                    onChange={(e) => set({ welcome: { ...draft.welcome, [lng]: e.target.value } })} />
                </label>
              ))}
            </div>
          </fieldset>
        </div>

        <div className="space-y-4 lg:sticky lg:top-24 self-start">
          <section className="card overflow-hidden" aria-label={tx(L.preview)}>
            <div className="px-5 py-4 text-white" style={{ background: draft.primaryColor }}>
              <p className="text-xs uppercase tracking-wider opacity-80">{tx(L.preview)}</p>
              <p className="font-display text-2xl">{draft.displayName || baseBank.name}</p>
            </div>
            <div className="p-5 space-y-3">
              {draft.welcome.en || draft.welcome.lt ? <p className="text-sm">{tx(draft.welcome) || draft.welcome.en}</p> : null}
              <div className="h-2 rounded-full bg-mist overflow-hidden"><div className="h-full w-2/3 rounded-full" style={{ background: draft.accentColor }} /></div>
              <button type="button" tabIndex={-1} className="rounded-[var(--radius-control)] px-4 py-2 text-sm font-semibold text-white" style={{ background: draft.primaryColor }}>{tx(L.previewBtn)}</button>
              <p className="text-xs text-ink-muted">{tx(L.pass)}: {draft.passMark}/100</p>
            </div>
          </section>
          <button type="submit" className="btn btn-primary w-full" disabled={noneEnabled || badHex || saving}>{tx(L.save)}</button>
          {isDemo && <button type="button" className="btn btn-secondary w-full" onClick={() => { resetConfig(); setSaved(false); }}>{tx(L.reset)}</button>}
          {saveError && <p className="text-sm text-seal" role="alert">{saveError}</p>}
          {saved && <p className="text-sm text-ledger font-semibold" role="status">{tx(L.saved)}</p>}
        </div>
      </form>
    </Container>
  );
}
