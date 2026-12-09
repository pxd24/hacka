import type { ChallengeDef, LocalizedText, ModuleDef } from "../../data/types";
import type { RedFlagContent } from "../../challenges/kinds/redflags";
import type { CovenantContent } from "../../challenges/kinds/covenant";
import type { ForecastContent } from "../../challenges/kinds/forecast";

// Module 02 · Risk & Compliance · "The Compliance Control Room".
// Every company and person below is fictional. Market events in the
// forecasting exercise are real and sourced.

const t = (en: string, lt: string): LocalizedText => ({ en, lt });

const aml: ChallengeDef<RedFlagContent> = {
  id: "risk-aml-redflags",
  moduleId: "risk-control-room",
  kind: "redflags",
  title: t("Sanctions & AML Red Flag Spotter", "Sankcijų ir PPTFP rizikos požymių paieška"),
  brief: t(
    "A four-month-old client asks you to release a €1.48m prepayment to a supplier abroad. Review the file, run the checks you need, flag what is wrong and decide.",
    "Prieš keturis mėnesius įsteigtas klientas prašo pervesti 1,48 mln. € išankstinį mokėjimą tiekėjui užsienyje. Peržiūrėkite bylą, atlikite reikiamus patikrinimus, pažymėkite rizikos požymius ir priimkite sprendimą.",
  ),
  xp: 150,
  estimatedMinutes: 15,
  requiresExplanation: true,
  rubric: [
    { id: "flags", label: t("Red flag identification", "Rizikos požymių atpažinimas"), weight: 0.4 },
    { id: "investigation", label: t("Investigation", "Tyrimas"), weight: 0.15 },
    { id: "decision", label: t("Decision", "Sprendimas"), weight: 0.3 },
    { id: "explanation", label: t("Justification", "Pagrindimas"), weight: 0.15 },
  ],
  content: {
    documents: [
      {
        id: "profile", title: t("Customer profile", "Kliento profilis"),
        rows: [
          [t("Customer", "Klientas"), t("Norvel Trade Solutions UAB (fictional)", "Norvel Trade Solutions UAB (išgalvota)")],
          [t("Incorporated", "Įsteigta"), t("14 Aug 2026, Vilnius, Lithuania", "2026-08-14, Vilnius, Lietuva")],
          [t("Declared activity", "Deklaruota veikla"), t("IT consulting and software services", "IT konsultacijos ir programinės įrangos paslaugos")],
          [t("Expected activity at onboarding", "Numatyta apyvarta atidarant sąskaitą"), t("Up to €40,000 per month, EU clients", "Iki 40 000 € per mėnesį, ES klientai")],
          [t("Registered address", "Registracijos adresas"), t("Virtual office used by 140+ registered companies", "Virtualus biuras, kuriuo naudojasi 140+ įmonių")],
          [t("Director", "Vadovas"), t("Born 2003; director of 11 other companies formed since 2024", "Gimęs 2003 m.; dar 11 nuo 2024 m. įsteigtų įmonių vadovas")],
          [t("Shareholder", "Akcininkas"), t("100% Calder Point Holdings Ltd, British Virgin Islands", "100 % Calder Point Holdings Ltd, Britų Mergelių Salos")],
        ],
      },
      {
        id: "payment", title: t("Payment instruction", "Mokėjimo nurodymas"),
        rows: [
          [t("Requested", "Pateikta"), t("8 Dec 2026, marked urgent", "2026-12-08, pažymėta kaip skubu")],
          [t("Amount", "Suma"), t("€1,480,000.00", "1 480 000,00 €")],
          [t("Beneficiary", "Gavėjas"), t("Eastgate Industrial Supply FZE, free zone, United Arab Emirates (fictional)", "Eastgate Industrial Supply FZE, laisvoji zona, JAE (išgalvota)")],
          [t("Payment purpose", "Mokėjimo paskirtis"), t("Prepayment for CNC machining centres and lathes (HS 8457/8458)", "Išankstinis mokėjimas už CNC apdirbimo centrus ir tekinimo stakles (KN 8457/8458)")],
          [t("Invoice", "Sąskaita faktūra"), t("INV-0001 dated 8 Dec 2026, €1,480,000.00, no contract reference", "INV-0001, 2026-12-08, 1 480 000,00 €, be nuorodos į sutartį")],
          [t("Delivery", "Pristatymas"), t("To a logistics agent in Bishkek, Kyrgyzstan", "Logistikos agentui Biškeke, Kirgizijoje")],
        ],
      },
      {
        id: "history", title: t("Account history (opened Aug 2026)", "Sąskaitos istorija (atidaryta 2026 m. rugpjūtį)"),
        rows: [
          [t("Aug–Nov 2026", "2026 m. rugpjūtis–lapkritis"), t("€62,000 in from three EU consulting clients", "62 000 € gauta iš trijų ES konsultavimo klientų")],
          [t("1–5 Dec 2026", "2026-12-01–05"), t("Three transfers of €495,000 each from three unrelated companies in Cyprus, Hong Kong and the Seychelles", "Trys pervedimai po 495 000 € iš trijų nesusijusių įmonių Kipre, Honkonge ir Seišeliuose")],
          [t("Balance before payment", "Likutis prieš mokėjimą"), t("€1,547,000", "1 547 000 €")],
        ],
      },
      {
        id: "docs", title: t("Supporting documents", "Pateikti dokumentai"),
        rows: [
          [t("Certificate of incorporation", "Įregistravimo pažymėjimas"), t("Provided", "Pateiktas")],
          [t("Beneficial ownership declaration", "Naudos gavėjų deklaracija"), t("Not provided (\"pending\")", "Nepateikta („laukiama“)")],
          [t("Sales or purchase contract", "Pirkimo–pardavimo sutartis"), t("Not provided", "Nepateikta")],
          [t("Client's comment", "Kliento komentaras"), t("\"Urgent deal, our customer needs the parts before year-end.\"", "„Skubus sandoris, mūsų klientui detalių reikia iki metų pabaigos.“")],
        ],
      },
    ],
    investigations: [
      {
        id: "ubo", key: true,
        label: t("Request beneficial ownership information", "Paprašyti naudos gavėjų informacijos"),
        finding: t("The client cannot name the owner of Calder Point Holdings Ltd and calls it \"confidential\". The BVI registry extract shows a nominee shareholder service.", "Klientas negali nurodyti Calder Point Holdings Ltd savininko ir vadina tai „konfidencialia informacija“. BMS registro išraše nurodyta nominalių akcininkų paslauga."),
        why: t("Without the ultimate beneficial owner you cannot screen the real person behind the money. This check is mandatory before a payment of this size.", "Nežinodami tikrojo naudos gavėjo, negalite patikrinti asmens, kuriam iš tikrųjų priklauso lėšos. Šis patikrinimas privalomas prieš tokio dydžio mokėjimą."),
      },
      {
        id: "sanctions", key: true,
        label: t("Screen goods and route against sanctions restrictions", "Patikrinti prekes ir maršrutą pagal sankcijų apribojimus"),
        finding: t("CNC machine tools (HS 8457/8458) are listed among the EU's common high-priority items restricted for export to Russia. The logistics agent's shipping note lists final delivery to \"a customer in the Russian Federation\".", "CNC staklės (KN 8457/8458) yra ES bendrų didelio prioriteto prekių, kurių eksportas į Rusiją ribojamas, sąraše. Logistikos agento važtaraštyje galutinis gavėjas – „klientas Rusijos Federacijoje“."),
        why: t("Dual-use and high-priority goods routed through third countries are a known sanctions-circumvention pattern. Screening the goods, not just the names, is what reveals it.", "Dvejopo naudojimo ir didelio prioriteto prekių gabenimas per trečiąsias šalis – žinomas sankcijų apėjimo būdas. Jį atskleidžia prekių, o ne tik pavadinimų tikrinimas."),
      },
      {
        id: "senders", key: true,
        label: t("Check the senders of the December inflows", "Patikrinti gruodžio pervedimų siuntėjus"),
        finding: t("All three senders use the same registered agent and were incorporated in the same month. None of them appears in the client's stated customer base.", "Visi trys siuntėjai naudojasi tuo pačiu registracijos agentu ir įsteigti tą patį mėnesį. Nė vienas jų nėra tarp kliento nurodytų klientų."),
        why: t("Money arriving from linked offshore entities and leaving almost immediately is a pass-through pattern typical of layering.", "Lėšos, gaunamos iš susijusių ofšorinių įmonių ir beveik iškart išsiunčiamos, yra tranzitinis modelis, būdingas pinigų plovimo sluoksniavimui."),
      },
      {
        id: "media", key: false,
        label: t("Adverse media search on the director", "Neigiamos informacijos apie vadovą paieška"),
        finding: t("No adverse media found.", "Neigiamos informacijos nerasta."),
        why: t("Useful, but a clean result does not offset the other findings.", "Naudinga, tačiau švarus rezultatas nepanaikina kitų radinių."),
      },
    ],
    flags: [
      { id: "f-volume", isRedFlag: true, text: t("A four-month-old company suddenly moves €1.48m, far above its expected €40,000 per month.", "Keturių mėnesių įmonė staiga perveda 1,48 mln. €, gerokai daugiau nei numatyti 40 000 € per mėnesį."), explanation: t("Activity far outside the profile declared at onboarding is a core AML trigger.", "Veikla, gerokai viršijanti atidarant sąskaitą deklaruotą profilį, yra esminis PPTFP signalas.") },
      { id: "f-business", isRedFlag: true, text: t("An IT consulting company is buying industrial machine tools.", "IT konsultavimo įmonė perka pramonines stakles."), explanation: t("The payment has no plausible link to the declared business, a classic inconsistency.", "Mokėjimas neturi tikėtino ryšio su deklaruota veikla – klasikinis neatitikimas.") },
      { id: "f-address", isRedFlag: true, text: t("The registered address is a virtual office shared by more than 140 companies.", "Registracijos adresas – virtualus biuras, kuriuo naudojasi daugiau nei 140 įmonių."), explanation: t("Mass-registration addresses are a common shell-company indicator.", "Masinės registracijos adresai – dažnas fiktyvios įmonės požymis.") },
      { id: "f-director", isRedFlag: true, text: t("The 23-year-old director also runs 11 other recently formed companies.", "23 metų vadovas taip pat vadovauja 11 kitų neseniai įsteigtų įmonių."), explanation: t("A young serial director suggests a nominee rather than a real decision-maker.", "Jaunas daugelio įmonių vadovas rodo greičiausiai nominalų, o ne tikrąjį sprendimų priėmėją.") },
      { id: "f-ownership", isRedFlag: true, text: t("Ownership runs through a BVI holding company and the beneficial owner is not disclosed.", "Nuosavybė valdoma per BMS kontroliuojančiąją įmonę, o naudos gavėjas neatskleistas."), explanation: t("Opaque ownership prevents screening the real owner and is a key shell indicator.", "Neskaidri nuosavybė neleidžia patikrinti tikrojo savininko ir yra svarbus fiktyvumo požymis.") },
      { id: "f-flows", isRedFlag: true, text: t("€1.485m arrives from three unrelated offshore senders days before almost all of it is paid out.", "1,485 mln. € gaunama iš trijų nesusijusių ofšorinių siuntėjų likus kelioms dienoms iki beveik visos sumos išmokėjimo."), explanation: t("Rapid in-and-out flows from unrelated parties are a pass-through pattern.", "Greiti nesusijusių šalių lėšų srautai į sąskaitą ir iš jos – tranzitinis modelis.") },
      { id: "f-route", isRedFlag: true, text: t("Machine tools are routed through a third country that borders sanctioned markets.", "Staklės gabenamos per trečiąją šalį, besiribojančią su sankcionuotomis rinkomis."), explanation: t("Third-country routing of restricted goods is a recognised sanctions-circumvention risk.", "Ribojamų prekių gabenimas per trečiąsias šalis – pripažinta sankcijų apėjimo rizika.") },
      { id: "f-invoice", isRedFlag: true, text: t("The invoice is numbered INV-0001, issued the same day as the payment and has no contract behind it.", "Sąskaita faktūra Nr. INV-0001 išrašyta mokėjimo dieną ir nėra paremta sutartimi."), explanation: t("A first-ever invoice with no contract for a seven-figure sum suggests documents created to justify the payment.", "Pirmoji sąskaita be sutarties septynženklei sumai rodo dokumentus, sukurtus mokėjimui pagrįsti.") },
      { id: "d-eur", isRedFlag: false, text: t("The payment is in euros.", "Mokėjimas atliekamas eurais."), explanation: t("Currency on its own says nothing about risk here.", "Valiuta pati savaime čia nieko nesako apie riziką.") },
      { id: "d-online", isRedFlag: false, text: t("The account was opened online with remote identification.", "Sąskaita atidaryta nuotoliniu būdu, identifikuojant asmenį internetu."), explanation: t("Remote onboarding is a normal, regulated channel, not a red flag by itself.", "Nuotolinis klientų priėmimas yra įprastas, reguliuojamas kanalas, o ne rizikos požymis savaime.") },
      { id: "d-lt", isRedFlag: false, text: t("The company is registered in Lithuania.", "Įmonė registruota Lietuvoje."), explanation: t("Domestic registration is not a risk factor.", "Registracija šalies viduje nėra rizikos veiksnys.") },
      { id: "d-uae", isRedFlag: false, text: t("The beneficiary's bank is in the United Arab Emirates.", "Gavėjo bankas yra Jungtiniuose Arabų Emyratuose."), explanation: t("The UAE is not sanctioned; the jurisdiction alone is context, not a red flag. The goods and route are what matter.", "JAE nėra sankcionuoti; jurisdikcija pati savaime yra kontekstas, o ne rizikos požymis. Svarbiausia – prekės ir maršrutas.") },
    ],
    decisions: [
      { id: "approve", score: 0, label: t("Approve the payment", "Patvirtinti mokėjimą"), body: t("Release the funds; the documents are sufficient.", "Išleisti lėšas; dokumentų pakanka."), consequence: t("Releasing the funds with several unresolved red flags and a likely sanctions-circumvention route exposes the bank to sanctions breaches and money-laundering liability.", "Išleidus lėšas, kai neišspręsti keli rizikos požymiai ir tikėtinas sankcijų apėjimo maršrutas, bankui kyla sankcijų pažeidimo ir pinigų plovimo atsakomybės rizika.") },
      { id: "reject", score: 40, label: t("Reject the payment", "Atmesti mokėjimą"), body: t("Refuse to process it and inform the client.", "Atsisakyti vykdyti ir informuoti klientą."), consequence: t("Stopping the payment is right, but rejecting it alone skips the duty to report the suspicion internally, and explaining the reason to the client risks tipping them off.", "Sustabdyti mokėjimą teisinga, tačiau vien atmetimas praleidžia pareigą pranešti apie įtarimą viduje, o priežasties paaiškinimas klientui gali jį įspėti.") },
      { id: "escalate", score: 100, label: t("Hold and escalate", "Sustabdyti ir eskaluoti"), body: t("Hold the payment and escalate to the compliance officer (MLRO) for a sanctions review and a possible suspicious activity report.", "Sustabdyti mokėjimą ir perduoti atitikties pareigūnui (PPTFP) sankcijų vertinimui ir galimam pranešimui apie įtartiną veiklą."), consequence: t("Correct. Holding and escalating lets compliance assess the sanctions exposure and decide on reporting to the Financial Intelligence Unit, without tipping off the client.", "Teisingai. Sustabdžius ir eskalavus, atitikties skyrius gali įvertinti sankcijų riziką ir nuspręsti dėl pranešimo FNTT, neįspėdamas kliento.") },
    ],
    concepts: [
      { id: "sanctions", stems: ["sanction", "sankc", "export", "eksport", "russia", "rusij"] },
      { id: "ownership", stems: ["beneficial", "ubo", "owner", "naudos gav", "savinink"] },
      { id: "shell", stems: ["shell", "nominee", "virtual", "fiktyv", "nominal", "priedang"] },
      { id: "escalation", stems: ["escalat", "mlro", "report", "eskal", "praneš", "fntt", "fiu"] },
      { id: "inconsistency", stems: ["inconsisten", "profile", "consult", "neatitik", "profil", "konsult"] },
      { id: "flows", stems: ["pass-through", "offshore", "layering", "tranzit", "ofšor", "sluoksn"] },
    ],
  },
};

const covenant: ChallengeDef<CovenantContent> = {
  id: "risk-covenant-triage",
  moduleId: "risk-control-room",
  kind: "covenant",
  title: t("Covenant Breach Triage", "Kovenantų pažeidimų vertinimas"),
  brief: t(
    "A logistics borrower says it meets every covenant. Recalculate the ratios from its compliance certificate, check its adjustments against the loan agreement and decide what happens next. The figures change on every attempt.",
    "Logistikos įmonė skolininkė teigia vykdanti visus kovenantus. Perskaičiuokite rodiklius pagal atitikties sertifikatą, patikrinkite koregavimus pagal kredito sutartį ir nuspręskite, kas toliau. Skaičiai keičiasi kiekvieno bandymo metu.",
  ),
  xp: 150,
  estimatedMinutes: 20,
  timeLimitSec: 20 * 60,
  requiresExplanation: true,
  rubric: [
    { id: "calculation", label: t("Calculations", "Skaičiavimai"), weight: 0.4 },
    { id: "assessment", label: t("Compliance assessment", "Atitikties vertinimas"), weight: 0.2 },
    { id: "decision", label: t("Decision", "Sprendimas"), weight: 0.25 },
    { id: "explanation", label: t("Justification", "Pagrindimas"), weight: 0.15 },
  ],
  content: {
    borrower: [
      [t("Borrower", "Skolininkas"), t("Baltrex Logistics UAB (fictional)", "Baltrex Logistics UAB (išgalvota)")],
      [t("Business", "Veikla"), t("Road freight and warehousing, Baltic states", "Krovinių pervežimas keliais ir sandėliavimas Baltijos šalyse")],
      [t("Facilities", "Finansavimas"), t("Senior secured term loan and a €0.5m committed revolving facility", "Užtikrinta ilgalaikė paskola ir 0,5 mln. € įsipareigota kredito linija")],
      [t("Relationship", "Santykiai"), t("Client since 2021; no previous covenant breaches", "Klientas nuo 2021 m.; ankstesnių kovenantų pažeidimų nebuvo")],
      [t("Recent events", "Naujausi įvykiai"), t("Higher fuel costs and one lost contract in Q2; management expects recovery in 2027", "Didesnės kuro sąnaudos ir viena prarasta sutartis II ketv.; vadovybė tikisi atsigavimo 2027 m.")],
      [t("Test period", "Vertinimo laikotarpis"), t("12 months to 30 Sep 2026", "12 mėnesių iki 2026-09-30")],
    ],
    minIcr: 2.5,
    maxNde: 3.5,
    minLiquidity: 1.5,
    addbackCapPct: 5,
    decisions: [
      { id: "compliant", score: 0, label: t("Remains compliant", "Atitinka reikalavimus"), body: t("Accept the certificate; no action needed.", "Priimti sertifikatą; veiksmų nereikia."), consequence: t("The recalculated interest coverage is below the minimum, so the borrower is in breach. Accepting the certificate leaves an event of default unnoticed and weakens the bank's position.", "Perskaičiuotas palūkanų padengimas yra žemiau minimumo, todėl skolininkas pažeidžia sutartį. Priėmus sertifikatą, įsipareigojimų nevykdymo atvejis lieka nepastebėtas, o banko pozicija susilpnėja.") },
      { id: "waiver", score: 100, label: t("Breach: requires a waiver", "Pažeidimas: reikia leidimo nukrypti"), body: t("Notify the relationship manager and prepare a waiver or amendment request for credit approval, with conditions such as a fee, closer reporting or a covenant reset.", "Informuoti klientų vadybininką ir parengti leidimo nukrypti ar sutarties pakeitimo prašymą kredito komitetui su sąlygomis: mokesčiu, dažnesnėmis ataskaitomis ar kovenanto peržiūra."), consequence: t("Correct. A first, modest breach with comfortable leverage and liquidity is normally handled through a priced, conditioned waiver approved by credit. The bank keeps its rights and the relationship.", "Teisingai. Pirmas nedidelis pažeidimas, kai svertas ir likvidumas pakankami, paprastai sprendžiamas kredito komiteto patvirtintu, apmokestintu ir sąlygotu leidimu nukrypti. Bankas išsaugo savo teises ir santykius.") },
      { id: "default", score: 50, label: t("Breach: escalate as a default", "Pažeidimas: eskaluoti kaip įsipareigojimų nevykdymą"), body: t("Declare an event of default and transfer the borrower to the restructuring unit.", "Paskelbti įsipareigojimų nevykdymo atvejį ir perduoti skolininką restruktūrizavimo padaliniui."), consequence: t("The breach is real, but leverage and liquidity are comfortable and it is the first breach. Going straight to default is disproportionate and can push a viable borrower into distress; it fits repeated or severe breaches.", "Pažeidimas tikras, tačiau svertas ir likvidumas pakankami, o pažeidimas pirmas. Iškart skelbti nevykdymą neproporcinga ir gali pastūmėti gyvybingą skolininką į sunkumus; tai tinka pasikartojantiems ar rimtiems pažeidimams.") },
    ],
    concepts: [
      { id: "icr", stems: ["interest cover", "icr", "palūkan"] },
      { id: "addback", stems: ["add-back", "addback", "cap", "adjust", "korega", "rib"] },
      { id: "waiver", stems: ["waiver", "amend", "leidim", "nukryp", "pakeit"] },
      { id: "leverage", stems: ["net debt", "leverage", "grynoji skola", "svert"] },
      { id: "liquidity", stems: ["liquidity", "likvid"] },
    ],
  },
};

const forecast: ChallengeDef<ForecastContent> = {
  id: "risk-forecast-market",
  moduleId: "risk-control-room",
  kind: "forecast",
  title: t("Risk Prediction Market", "Rizikos prognozių rinka"),
  brief: t(
    "Take virtual positions on five real economic events, replayed from the date shown. You are scored on calibration with the Brier score, so honest probabilities beat bold bets.",
    "Užimkite virtualias pozicijas dėl penkių tikrų ekonominių įvykių, atkuriamų nuo nurodytos datos. Vertinamas kalibravimas pagal Brier balą, todėl sąžiningos tikimybės laimi prieš drąsius statymus.",
  ),
  xp: 80,
  estimatedMinutes: 10,
  requiresExplanation: false,
  optional: true,
  rubric: [
    { id: "calibration", label: t("Calibration (Brier skill)", "Kalibravimas (Brier)"), weight: 0.5 },
    { id: "accuracy", label: t("Directional accuracy", "Krypties tikslumas"), weight: 0.25 },
    { id: "risk", label: t("Risk management", "Rizikos valdymas"), weight: 0.25 },
  ],
  content: {
    questions: [
      { id: "ecb-jul22", asOf: t("1 Jul 2022", "2022-07-01"), outcome: true, source: "ECB press release, 21 July 2022",
        text: t("Will the ECB raise its key interest rates by more than 0.25 percentage points at its July 2022 meeting?", "Ar ECB 2022 m. liepos posėdyje padidins pagrindines palūkanų normas daugiau nei 0,25 procentinio punkto?"),
        resolution: t("On 21 July 2022 the ECB raised its three key rates by 0.50 percentage points, its first increase in 11 years.", "2022 m. liepos 21 d. ECB padidino tris pagrindines palūkanų normas 0,50 procentinio punkto – pirmą kartą per 11 metų.") },
      { id: "hicp-oct22", asOf: t("1 Oct 2022", "2022-10-01"), outcome: true, source: "Eurostat flash estimate, 31 October 2022",
        text: t("Will euro area annual inflation (flash estimate) for October 2022 be 10% or higher?", "Ar euro zonos metinė infliacija (išankstinis įvertis) 2022 m. spalį sieks 10 % ar daugiau?"),
        resolution: t("Eurostat's flash estimate put October 2022 euro area inflation at 10.7%.", "Eurostato išankstiniu įverčiu, 2022 m. spalį euro zonos infliacija siekė 10,7 %.") },
      { id: "fed-mar23", asOf: t("13 Mar 2023", "2023-03-13"), outcome: true, source: "Federal Reserve FOMC statement, 22 March 2023",
        text: t("After the collapse of Silicon Valley Bank, will the US Federal Reserve still raise rates at its 21–22 March 2023 meeting?", "Ar po „Silicon Valley Bank“ žlugimo JAV Federalinis rezervas vis tiek padidins palūkanas 2023 m. kovo 21–22 d. posėdyje?"),
        resolution: t("On 22 March 2023 the Fed raised its target range by 0.25 percentage points to 4.75–5.00%.", "2023 m. kovo 22 d. FED padidino tikslinį intervalą 0,25 procentinio punkto iki 4,75–5,00 %.") },
      { id: "brent-23", asOf: t("2 Jan 2023", "2023-01-02"), outcome: false, source: "U.S. Energy Information Administration, Brent spot price",
        text: t("Will Brent crude oil end 2023 above $90 per barrel?", "Ar „Brent“ naftos kaina 2023 m. pabaigoje viršys 90 $ už barelį?"),
        resolution: t("Brent ended 2023 at roughly $77–78 per barrel.", "2023 m. pabaigoje „Brent“ kaina buvo maždaug 77–78 $ už barelį.") },
      { id: "ecb-cut-24", asOf: t("2 Jan 2024", "2024-01-02"), outcome: false, source: "ECB press release, 6 June 2024",
        text: t("Will the ECB cut its key interest rates before 1 June 2024?", "Ar ECB sumažins pagrindines palūkanų normas iki 2024 m. birželio 1 d.?"),
        resolution: t("The ECB held rates until 6 June 2024, when it made its first cut of 0.25 percentage points.", "ECB palūkanų normų nekeitė iki 2024 m. birželio 6 d., kai pirmą kartą jas sumažino 0,25 procentinio punkto.") },
    ],
  },
};

export const riskModule: ModuleDef = {
  id: "risk-control-room",
  specialisation: "risk",
  code: "02",
  title: t("The Compliance Control Room", "Atitikties valdymo centras"),
  summary: t(
    "Spot financial-crime red flags in a live payment, triage a covenant breach the borrower has hidden in its adjustments, and practise calibrated risk forecasting.",
    "Atpažinkite finansinių nusikaltimų požymius realiame mokėjime, įvertinkite kovenanto pažeidimą, kurį skolininkas paslėpė koregavimuose, ir lavinkite pasvertą rizikos prognozavimą.",
  ),
  status: "available",
  learning: [
    { title: t("Red flags are patterns, not proof", "Rizikos požymiai – modeliai, o ne įrodymai"),
      body: t("No single fact proves money laundering. What matters is how indicators combine: activity that does not fit the customer, opaque ownership, documents that appear only to justify a payment, and funds that pass straight through. Your job is not to prove a crime but to recognise when suspicion is reasonable and escalate it.", "Joks pavienis faktas neįrodo pinigų plovimo. Svarbu, kaip požymiai dera tarpusavyje: klientui nebūdinga veikla, neskaidri nuosavybė, dokumentai, sukurti tik mokėjimui pagrįsti, ir lėšos, kurios iškart keliauja toliau. Jūsų užduotis – ne įrodyti nusikaltimą, o atpažinti pagrįstą įtarimą ir jį eskaluoti.") },
    { title: t("Sanctions risk lives in the goods and the route", "Sankcijų rizika slypi prekėse ir maršrute"),
      body: t("Screening names is not enough. Restricted goods are often shipped through third countries to reach sanctioned markets. Check what is being bought, who the end user is, and where it finally goes.", "Neužtenka tikrinti pavadinimų. Ribojamos prekės dažnai gabenamos per trečiąsias šalis, kad pasiektų sankcionuotas rinkas. Tikrinkite, kas perkama, kas galutinis naudotojas ir kur prekės galiausiai keliauja.") },
    { title: t("Never accept a covenant ratio you have not recalculated", "Niekada nepriimkite neperskaičiuoto kovenanto rodiklio"),
      body: t("Compliance certificates are prepared by the borrower. Recalculate each ratio from the figures and the agreement's own definitions, and watch adjustments such as one-off add-backs, which are usually capped.", "Atitikties sertifikatus rengia skolininkas. Perskaičiuokite kiekvieną rodiklį pagal skaičius ir sutarties apibrėžimus, atkreipkite dėmesį į koregavimus, pvz., vienkartinių išlaidų pridėjimą, kuris paprastai ribojamas.") },
    { title: t("Responding to a breach is a judgement call", "Reakcija į pažeidimą – vertinimo klausimas"),
      body: t("A covenant breach usually gives the bank the right to act, not an obligation to call a default. Severity, history, other covenants and liquidity decide whether a waiver, an amendment or escalation to restructuring fits.", "Kovenanto pažeidimas paprastai suteikia bankui teisę veikti, o ne pareigą skelbti nevykdymą. Ar tinka leidimas nukrypti, sutarties pakeitimas, ar perdavimas restruktūrizavimui, lemia pažeidimo dydis, istorija, kiti kovenantai ir likvidumas.") },
    { title: t("Good forecasts are calibrated", "Geros prognozės yra kalibruotos"),
      body: t("The Brier score is the mean squared difference between your probability and what happened (0 is perfect, 0.25 equals always saying 50%). It is a proper scoring rule: you score best by reporting what you truly believe, not by betting big.", "Brier balas – vidutinis kvadratinis skirtumas tarp jūsų tikimybės ir to, kas įvyko (0 – tobula, 0,25 – visada sakant 50 %). Tai tinkama vertinimo taisyklė: geriausią rezultatą gaunate nurodydami tai, kuo tikrai tikite, o ne rizikuodami.") },
  ],
  challenges: [aml as ChallengeDef, covenant as ChallengeDef, forecast as ChallengeDef],
};
