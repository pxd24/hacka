import type { LocalizedText, SpecialisationId } from "../data/types";

export interface SpecialisationDef {
  id: SpecialisationId;
  name: LocalizedText;
  description: LocalizedText;
  skills: LocalizedText[];
  launchModule: LocalizedText;
}

const t = (en: string, lt: string): LocalizedText => ({ en, lt });

export const specialisations: SpecialisationDef[] = [
  {
    id: "investment",
    name: t("Investment Banking & Financial Analysis", "Investicinė bankininkystė ir finansų analizė"),
    description: t(
      "Allocate capital under pressure, read market shocks and defend every decision with evidence.",
      "Paskirstykite kapitalą spaudimo sąlygomis, vertinkite rinkos sukrėtimus ir kiekvieną sprendimą pagrįskite įrodymais.",
    ),
    skills: [t("Asset allocation", "Turto paskirstymas"), t("Risk & diversification", "Rizika ir diversifikacija"), t("Instrument selection", "Priemonių pasirinkimas")],
    launchModule: t("Portfolio Rebalance Under Pressure", "Portfelio perbalansavimas spaudimo sąlygomis"),
  },
  {
    id: "risk",
    name: t("Risk & Compliance", "Rizika ir atitiktis"),
    description: t(
      "Spot financial-crime red flags, triage covenant breaches and make calibrated risk calls.",
      "Atpažinkite finansinių nusikaltimų požymius, vertinkite kovenantų pažeidimus ir priimkite pasvertus rizikos sprendimus.",
    ),
    skills: [t("AML & sanctions screening", "PPTFP ir sankcijų tikrinimas"), t("Covenant monitoring", "Kovenantų stebėsena"), t("Forecast calibration", "Prognozių kalibravimas")],
    launchModule: t("The Compliance Control Room", "Atitikties valdymo centras"),
  },
  {
    id: "retail",
    name: t("Retail Banking & Customer Relations", "Mažmeninė bankininkystė ir klientų santykiai"),
    description: t(
      "Understand real customer needs, assess affordability and recommend only what is suitable.",
      "Supraskite tikruosius kliento poreikius, įvertinkite mokumą ir rekomenduokite tik tai, kas tinka.",
    ),
    skills: [t("Needs assessment", "Poreikių vertinimas"), t("Affordability", "Mokumo vertinimas"), t("Suitable advice", "Tinkamos rekomendacijos")],
    launchModule: t("The Customer Decision Lab", "Klientų sprendimų laboratorija"),
  },
  {
    id: "corporate",
    name: t("Corporate Banking & Credit", "Verslo bankininkystė ir kreditavimas"),
    description: t(
      "Read financial statements, structure credit decisions and solve working-capital problems.",
      "Analizuokite finansines ataskaitas, priimkite kredito sprendimus ir spręskite apyvartinio kapitalo problemas.",
    ),
    skills: [t("Ratio analysis", "Rodiklių analizė"), t("Credit judgement", "Kredito vertinimas"), t("Working capital", "Apyvartinis kapitalas")],
    launchModule: t("Credit Decision Challenge", "Kredito sprendimų iššūkis"),
  },
];
