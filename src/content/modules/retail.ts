import type { ChallengeDef, LocalizedText, ModuleDef } from "../../data/types";
import type { DialogueContent } from "../../challenges/kinds/dialogue";
import type { AnalysisContent, Figures } from "../../challenges/kinds/analysis";
import { pick, round } from "../../challenges/random";

// Module 03 · Retail Banking & Customer Relations · "The Customer Decision Lab".
// The customer and the bank's lending policy are fictional; the policy is
// modelled on common responsible-lending rules, not on any real bank.

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const pts = (discovery: number, suitability: number, conduct: number) => ({ discovery, suitability, conduct });

const conversation: ChallengeDef<DialogueContent> = {
  id: "retail-first-home",
  moduleId: "retail-decision-lab",
  kind: "dialogue",
  title: t("First Home Conversation", "Pokalbis dėl pirmojo būsto"),
  brief: t(
    "Laura wants to buy her first flat. Find out what she needs, give her honest advice and recommend something suitable. Selling her products she does not need costs points, however good they sound.",
    "Laura nori įsigyti pirmąjį butą. Išsiaiškinkite jos poreikius, sąžiningai patarkite ir rekomenduokite tinkamą sprendimą. Nereikalingų produktų siūlymas mažina rezultatą, kad ir kaip gerai jie skambėtų.",
  ),
  xp: 150, estimatedMinutes: 15, requiresExplanation: true,
  rubric: [
    { id: "discovery", label: t("Needs discovery", "Poreikių išsiaiškinimas"), weight: 0.25 },
    { id: "suitability", label: t("Suitable advice", "Tinkamas patarimas"), weight: 0.3 },
    { id: "conduct", label: t("Fair conduct", "Sąžiningas elgesys"), weight: 0.3 },
    { id: "explanation", label: t("Justification", "Pagrindimas"), weight: 0.15 },
  ],
  content: {
    profileTitle: t("Before the meeting", "Prieš susitikimą"),
    customerName: "Laura",
    profile: [
      [t("Customer", "Klientė"), t("Laura Mickutė, 29 (fictional), existing current-account customer", "Laura Mickutė, 29 m. (išgalvota), turi einamąją sąskaitą banke")],
      [t("Appointment", "Susitikimas"), t("\"Questions about buying my first flat\"", "„Klausimai dėl pirmojo buto pirkimo“")],
      [t("Bank's lending policy", "Banko skolinimo politika"), t("Loan up to 85% of the property price; total debt payments up to 40% of net income; must stay under 50% if the rate rose by 3 percentage points", "Paskola iki 85 % būsto kainos; visos skolų įmokos iki 40 % grynųjų pajamų; turi likti mažiau nei 50 %, jei palūkanų norma padidėtų 3 procentiniais punktais")],
      [t("Your role", "Jūsų vaidmuo"), t("Customer advisor. You are not paid commission per product.", "Klientų konsultantas. Už parduotus produktus komisinių negaunate.")],
    ],
    start: "open",
    criteria: ["discovery", "suitability", "conduct"],
    nodes: [
      { id: "open", customer: t("Hi! I've found a flat for €150,000. Can I get a mortgage?", "Sveiki! Radau butą už 150 000 €. Ar galiu gauti būsto paskolą?"),
        options: [
          { id: "ask", next: "money", points: pts(2, 0, 1), text: t("Congratulations! Before we talk about products, may I ask about your income, savings and plans?", "Sveikinu! Prieš kalbėdami apie produktus, ar galėčiau paklausti apie jūsų pajamas, santaupas ir planus?"),
            feedback: t("Good: understanding the customer comes before any product.", "Gerai: kliento supratimas – prieš bet kokį produktą.") },
          { id: "product", next: "money", points: pts(0, -1, 0), text: t("Yes! Our 30-year mortgage at 3.9% is the best deal. Shall I start the application?", "Taip! Mūsų 30 metų paskola su 3,9 % palūkanomis – geriausias pasiūlymas. Pradėti paraišką?"),
            feedback: t("Recommending a product before knowing anything about the customer is not advice.", "Rekomenduoti produktą nieko nežinant apie klientą – ne patarimas.") },
          { id: "premium", next: "money", points: pts(0, 0, -2), text: t("Let's start by upgrading you to our Premium account. It makes everything easier.", "Pradėkime nuo jūsų sąskaitos pakeitimo į „Premium“. Tai viską palengvins."),
            feedback: t("Cross-selling an account she did not ask about, before understanding her need.", "Kryžminis pardavimas – siūloma sąskaita, kurios ji neprašė, dar nesupratus jos poreikio.") },
        ] },
      { id: "money", customer: t("I earn €2,100 a month after tax and I've saved €30,000. I also pay €180 a month for my car loan.", "Uždirbu 2 100 € per mėnesį į rankas ir esu sutaupiusi 30 000 €. Dar moku 180 € per mėnesį už automobilio paskolą."),
        options: [
          { id: "stability", next: "buffer", points: pts(2, 1, 0), text: t("Thank you. How secure is your job, and do you expect big changes in the next few years, such as children or a move?", "Ačiū. Ar jūsų darbas stabilus ir ar artimiausiais metais tikitės didelių pokyčių, pvz., vaikų ar persikraustymo?"),
            feedback: t("Asking about stability and future plans tests whether the loan stays affordable over time.", "Klausimas apie stabilumą ir planus padeda įvertinti, ar paskola liks įperkama ateityje.") },
          { id: "plenty", next: "buffer", points: pts(0, -1, 0), text: t("That's plenty, you'll easily qualify.", "To užtenka, tikrai gausite paskolą."),
            feedback: t("Premature reassurance: you have not checked her commitments or the bank's affordability rules.", "Per ankstyvas užtikrinimas: nepatikrinote jos įsipareigojimų ir banko įperkamumo taisyklių.") },
          { id: "fund", next: "buffer", points: pts(0, 0, -2), text: t("Do you keep savings anywhere else? We could move them into our investment fund.", "Ar laikote santaupų kitur? Galėtume jas perkelti į mūsų investicinį fondą."),
            feedback: t("Cross-selling an investment product when she came for housing advice, and she needs her savings for the deposit.", "Kryžminis pardavimas – investicinis produktas, kai ji atėjo dėl būsto, o santaupų reikia pradiniam įnašui.") },
        ] },
      { id: "buffer", customer: t("My job is permanent and no big changes planned. I'd like to keep about €5,000 aside for emergencies. Is that silly?", "Darbas nuolatinis, didelių pokyčių neplanuoju. Norėčiau atsidėti apie 5 000 € nenumatytiems atvejams. Ar tai kvaila?"),
        options: [
          { id: "sensible", next: "rate", points: pts(1, 2, 1), text: t("Not at all, it's sensible. That leaves €25,000: the 15% deposit of €22,500 plus about €2,500 for fees and costs.", "Visai ne, tai protinga. Lieka 25 000 €: 15 % pradinis įnašas – 22 500 € ir apie 2 500 € mokesčiams bei išlaidoms."),
            feedback: t("Correct, and you checked that the deposit and costs fit what she keeps.", "Teisingai, ir patikrinote, kad pradinis įnašas ir išlaidos telpa į likusią sumą.") },
          { id: "allin", next: "rate", points: pts(0, -1, 0), text: t("Put all €30,000 in. A bigger deposit always means a cheaper loan.", "Įneškite visus 30 000 €. Didesnis įnašas visada reiškia pigesnę paskolą."),
            feedback: t("A first-time buyer with no emergency savings is exposed to any surprise, such as a repair or a job loss.", "Pirmąjį būstą perkantis žmogus be atsargų lieka pažeidžiamas bet kokiai staigmenai – remontui ar darbo netekimui.") },
          { id: "deposit", next: "rate", points: pts(0, -1, -2), text: t("Lock the €30,000 in our 12-month term deposit and we'll lend you more instead.", "Įdėkite 30 000 € į mūsų 12 mėnesių terminuotą indėlį, o mes paskolinsime daugiau."),
            feedback: t("Selling a deposit she does not need and increasing her debt: worse for her, better only for sales figures.", "Parduodamas nereikalingas indėlis ir didinama skola: jai blogiau, geriau tik pardavimų rodikliams.") },
        ] },
      { id: "rate", customer: t("Should I choose a fixed or a variable rate? My friend says variable is always cheaper.", "Ar rinktis fiksuotas, ar kintamas palūkanas? Draugė sako, kad kintamos visada pigesnės."),
        options: [
          { id: "compare", next: "insurance", points: pts(1, 2, 1), text: t("Variable rates are often lower at the start but can rise. Let's look at your payment today and if rates rose by 3 points.", "Kintamos palūkanos pradžioje dažnai mažesnės, bet gali kilti. Pažiūrėkime jūsų įmoką šiandien ir jei palūkanos padidėtų 3 punktais."),
            feedback: t("Showing the payment under a rate rise lets her choose with her eyes open.", "Parodžius įmoką padidėjus palūkanoms, ji gali rinktis sąmoningai.") },
          { id: "always", next: "insurance", points: pts(0, -2, -1), text: t("Your friend is right, variable is always cheaper in the long run.", "Draugė teisi, kintamos palūkanos ilgainiui visada pigesnės."),
            feedback: t("Misleading: no one can promise how rates will move.", "Klaidinanti informacija: niekas negali pažadėti, kaip keisis palūkanos.") },
          { id: "whatever", next: "insurance", points: pts(0, 0, 0), text: t("Whatever you prefer, both are fine.", "Kaip norite, abu variantai tinka."),
            feedback: t("Not wrong, but it leaves her without the information she asked for.", "Ne klaida, tačiau ji negauna informacijos, kurios prašė.") },
        ] },
      { id: "insurance", customer: t("Another bank told me I must also buy their life insurance and a credit card to get the loan. Is it the same here?", "Kitas bankas sakė, kad norint gauti paskolą privalau pirkti jų gyvybės draudimą ir kredito kortelę. Ar čia taip pat?"),
        options: [
          { id: "honest", next: "recommend", points: pts(0, 1, 2), text: t("Property insurance is required because the flat secures the loan. Life insurance is worth considering, but you can buy it anywhere. A credit card isn't needed.", "Būsto draudimas privalomas, nes butas užtikrina paskolą. Gyvybės draudimą verta apsvarstyti, bet jį galite įsigyti bet kur. Kredito kortelės nereikia."),
            feedback: t("Clear and honest about what is required and what is optional.", "Aiškiai ir sąžiningai paaiškinta, kas privaloma, o kas – pasirinktina.") },
          { id: "tie", next: "recommend", points: pts(0, -1, -3), text: t("Yes, here you also need our life insurance, our credit card and our savings plan.", "Taip, čia taip pat reikės mūsų gyvybės draudimo, kredito kortelės ir taupymo plano."),
            feedback: t("Making unrelated products a condition of the loan is tying, and saying it is required when it is not is misleading.", "Nesusijusių produktų privalomas susiejimas su paskola yra netinkamas, o teigti, kad jie privalomi, kai taip nėra, – klaidinanti informacija.") },
          { id: "card", next: "recommend", points: pts(0, 0, -1), text: t("No, but I'd recommend our credit card anyway. It has great points.", "Ne, bet vis tiek rekomenduočiau mūsų kredito kortelę – puikios premijos."),
            feedback: t("Honest about the requirement, then pushes a product she did not ask about.", "Sąžiningai atsakyta dėl reikalavimo, bet siūlomas produktas, kurio ji neprašė.") },
        ] },
      { id: "recommend", customer: t("So what would you recommend?", "Tai ką rekomenduotumėte?"),
        options: [
          { id: "fit", next: null, points: pts(1, 3, 2), text: t("A loan of €127,500 over 30 years keeps your debt payments around 37% of income, and under 50% even if rates rose by 3 points. I'll give you the standard information sheet so you can compare offers and take your time.", "127 500 € paskola 30 metų – skolų įmokos sudarytų apie 37 % pajamų ir net padidėjus palūkanoms 3 punktais liktų mažiau nei 50 %. Duosiu standartinės informacijos lapą, kad galėtumėte palyginti pasiūlymus ir neskubėti."),
            feedback: t("Suitable, explained against her figures and the bank's rules, with time and information to compare.", "Tinkama rekomendacija, paaiškinta pagal jos duomenis ir banko taisykles, suteikiant laiko ir informacijos palyginti.") },
          { id: "pressure", next: null, points: pts(0, -1, -2), text: t("You qualify for our maximum. Sign today and I'll waive the arrangement fee.", "Jums galime suteikti didžiausią sumą. Pasirašykite šiandien ir atsisakysiu sutarties mokesčio."),
            feedback: t("Pushing the maximum loan with a same-day incentive is pressure selling.", "Didžiausios paskolos siūlymas su paskata pasirašyti tą pačią dieną – spaudimas parduoti.") },
          { id: "brochure", next: null, points: pts(0, -1, 0), text: t("I can't really advise you. Here are our brochures.", "Negaliu jums patarti. Štai mūsų lankstinukai."),
            feedback: t("After gathering everything needed, refusing to help leaves her alone with the decision.", "Surinkus visą reikiamą informaciją, atsisakymas padėti palieka ją vieną su sprendimu.") },
        ] },
    ],
    concepts: [
      { id: "needs", stems: ["need", "income", "savings", "poreik", "pajam", "santaup"] },
      { id: "afford", stems: ["afford", "dsti", "40%", "payment", "įperk", "įmok"] },
      { id: "stress", stems: ["rate", "stress", "rise", "palūkan", "padidėj"] },
      { id: "crosssell", stems: ["cross-sell", "cross sell", "unnecessary", "not need", "kryžmin", "nereikaling"] },
      { id: "buffer", stems: ["buffer", "emergency", "rezerv", "nenumatyt", "atsarg"] },
    ],
  },
};

// ── Affordability check ─────────────────────────────────────────────────
const annuity = (loan: number, ratePct: number, years: number) => {
  const r = ratePct / 100 / 12, n = years * 12;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
};
const aff = {
  loan: (f: Figures) => f.price - f.deposit,
  ltv: (f: Figures) => (aff.loan(f) / f.price) * 100,
  pay: (f: Figures) => annuity(aff.loan(f), f.rate, 30),
  dsti: (f: Figures) => ((aff.pay(f) + f.otherDebt) / f.income) * 100,
  stress: (f: Figures) => ((annuity(aff.loan(f), f.rate + 3, 30) + f.otherDebt) / f.income) * 100,
};
const e0 = (v: number) => Math.round(v).toLocaleString("en-GB");
const p1 = (v: number) => v.toFixed(1);

const affordability: ChallengeDef<AnalysisContent> = {
  id: "retail-affordability",
  moduleId: "retail-decision-lab",
  kind: "analysis",
  title: t("Mortgage Affordability Check", "Būsto paskolos įperkamumo patikra"),
  brief: t(
    "A young couple applies for a mortgage. Calculate the loan, the monthly payment and their debt-to-income ratios today and under a rate rise, then decide what to offer. The figures change on every attempt.",
    "Jauna pora kreipiasi dėl būsto paskolos. Apskaičiuokite paskolos sumą, mėnesio įmoką ir skolos bei pajamų santykį šiandien ir padidėjus palūkanoms, tada nuspręskite, ką pasiūlyti. Skaičiai keičiasi kiekvieno bandymo metu.",
  ),
  xp: 150, estimatedMinutes: 15, requiresExplanation: true,
  rubric: [
    { id: "calculation", label: t("Calculations", "Skaičiavimai"), weight: 0.4 },
    { id: "analysis", label: t("Interpretation", "Interpretavimas"), weight: 0.2 },
    { id: "decision", label: t("Decision", "Sprendimas"), weight: 0.25 },
    { id: "explanation", label: t("Justification", "Pagrindimas"), weight: 0.15 },
  ],
  content: {
    contextTitle: t("Application", "Paraiška"),
    context: [
      [t("Applicants", "Pareiškėjai"), t("Jonas and Rūta (fictional), both in permanent jobs", "Jonas ir Rūta (išgalvota), abu dirba pagal neterminuotas sutartis")],
      [t("Loan", "Paskola"), t("30-year annuity mortgage, variable rate", "30 metų anuitetinė paskola, kintamos palūkanos")],
      [t("Bank's policy", "Banko politika"), t("Loan ≤ 85% of price · debt payments ≤ 40% of net income · ≤ 50% with the rate 3 points higher", "Paskola ≤ 85 % kainos · skolų įmokos ≤ 40 % grynųjų pajamų · ≤ 50 %, kai palūkanos 3 punktais didesnės")],
    ],
    tables: [
      { title: t("Figures", "Duomenys"), rows: [
        { label: t("Property price", "Būsto kaina"), key: "price", unit: "money", dp: 0 },
        { label: t("Deposit", "Pradinis įnašas"), key: "deposit", unit: "money", dp: 0 },
        { label: t("Joint net income per month", "Bendros grynosios pajamos per mėn."), key: "income", unit: "money", dp: 0 },
        { label: t("Other debt payments per month", "Kitos skolų įmokos per mėn."), key: "otherDebt", unit: "money", dp: 0 },
        { label: t("Interest rate (annual)", "Palūkanų norma (metinė)"), key: "rate", unit: "pct", dp: 2 },
      ] },
    ],
    generate: (r) => {
      const price = pick(r, 140000, 230000, 1000);
      const deposit = round(price * pick(r, 0.15, 0.25, 0.01), -3);
      return { price, deposit, income: pick(r, 2200, 3400, 50), otherDebt: pick(r, 0, 300, 10), rate: pick(r, 3.4, 4.4, 0.05) };
    },
    valid: (f) => aff.ltv(f) <= 85 && aff.dsti(f) >= 30 && aff.dsti(f) <= 39.5 && aff.stress(f) >= 50.5 && aff.stress(f) <= 60,
    metrics: [
      { id: "loan", label: t("Loan amount (€)", "Paskolos suma (€)"), hint: t("Price − deposit", "Kaina − pradinis įnašas"), unit: "money", dp: 0, tol: 1, compute: aff.loan,
        working: (f) => t(`${e0(f.price)} − ${e0(f.deposit)} = €${e0(aff.loan(f))} (${p1(aff.ltv(f))}% of the price).`, `${e0(f.price)} − ${e0(f.deposit)} = ${e0(aff.loan(f))} € (${p1(aff.ltv(f))} % kainos).`) },
      { id: "pay", label: t("Monthly payment (€)", "Mėnesio įmoka (€)"), hint: t("Loan × r ÷ (1 − (1 + r)^−360), where r = annual rate ÷ 12", "Paskola × r ÷ (1 − (1 + r)^−360), kur r = metinė norma ÷ 12"), unit: "money", dp: 0, tol: 2, compute: aff.pay,
        working: (f) => t(`r = ${f.rate}% ÷ 12; payment ≈ €${e0(aff.pay(f))} a month.`, `r = ${f.rate} % ÷ 12; įmoka ≈ ${e0(aff.pay(f))} € per mėn.`) },
      { id: "dsti", label: t("Debt-to-income today (%)", "Skolos ir pajamų santykis šiandien (%)"), hint: t("(Payment + other debt) ÷ income × 100", "(Įmoka + kitos skolos) ÷ pajamos × 100"), unit: "pct", dp: 1, tol: 0.3, compute: aff.dsti,
        working: (f) => t(`(${e0(aff.pay(f))} + ${e0(f.otherDebt)}) ÷ ${e0(f.income)} × 100 = ${p1(aff.dsti(f))}%, within 40%.`, `(${e0(aff.pay(f))} + ${e0(f.otherDebt)}) ÷ ${e0(f.income)} × 100 = ${p1(aff.dsti(f))} %, neviršija 40 %.`) },
      { id: "stress", label: t("Debt-to-income with rate + 3 points (%)", "Skolos ir pajamų santykis, palūkanoms padidėjus 3 punktais (%)"), hint: t("Recalculate the payment at the rate + 3, then as above", "Perskaičiuokite įmoką su norma + 3, tada kaip aukščiau"), unit: "pct", dp: 1, tol: 0.3, compute: aff.stress,
        working: (f) => t(`At ${(f.rate + 3).toFixed(2)}% the payment rises to €${e0(annuity(aff.loan(f), f.rate + 3, 30))}: ${p1(aff.stress(f))}% of income, above the 50% limit.`, `Esant ${(f.rate + 3).toFixed(2)} %, įmoka padidėja iki ${e0(annuity(aff.loan(f), f.rate + 3, 30))} €: ${p1(aff.stress(f))} % pajamų – daugiau nei 50 % riba.`) },
    ],
    findings: [
      { id: "ltv", text: t("The loan is within 85% of the property price.", "Paskola neviršija 85 % būsto kainos."), holds: (f) => aff.ltv(f) <= 85,
        explanation: (f) => t(`It is ${p1(aff.ltv(f))}%.`, `Ji sudaro ${p1(aff.ltv(f))} %.`) },
      { id: "dsti", text: t("Today's payments are within the 40% limit.", "Šiandieninės įmokos neviršija 40 % ribos."), holds: (f) => aff.dsti(f) <= 40,
        explanation: (f) => t(`${p1(aff.dsti(f))}%.`, `${p1(aff.dsti(f))} %.`) },
      { id: "stress", text: t("The application passes the rate-rise test.", "Paraiška atitinka palūkanų padidėjimo testą."), holds: (f) => aff.stress(f) <= 50,
        explanation: (f) => t(`With the rate 3 points higher, payments would take ${p1(aff.stress(f))}% of income, above 50%.`, `Palūkanoms padidėjus 3 punktais, įmokos sudarytų ${p1(aff.stress(f))} % pajamų – daugiau nei 50 %.`) },
      { id: "income", text: t("Because both have permanent jobs, the rate-rise test can be skipped.", "Kadangi abu dirba neterminuotai, palūkanų padidėjimo testo galima netaikyti."), holds: () => false,
        explanation: t("The test protects borrowers from rate rises, which hit permanent employees too. Policy rules apply to everyone.", "Testas apsaugo skolininkus nuo palūkanų kilimo, kuris paliečia ir dirbančius neterminuotai. Politikos taisyklės taikomos visiems.") },
    ],
    decisionTitle: t("Your decision", "Jūsų sprendimas"),
    decisions: [
      { id: "approve", score: 20, label: t("Approve as requested", "Patvirtinti, kaip prašoma"), body: t("Today's ratio is within 40%.", "Šiandienos santykis neviršija 40 %."),
        consequence: t("It fails the rate-rise test, a policy requirement designed for exactly this risk. Approving would break the bank's own rules.", "Paraiška neatitinka palūkanų padidėjimo testo – politikos reikalavimo, skirto būtent šiai rizikai. Patvirtinus būtų pažeistos paties banko taisyklės.") },
      { id: "restructure", score: 100, label: t("Offer a smaller loan or a fixed rate", "Pasiūlyti mažesnę paskolą arba fiksuotas palūkanas"), body: t("Explain the result and show the options that pass: a larger deposit, a cheaper property or a longer fixed-rate period.", "Paaiškinti rezultatą ir parodyti tinkamus variantus: didesnį įnašą, pigesnį būstą arba ilgesnį fiksuotų palūkanų laikotarpį."),
        consequence: t("Correct. The couple are close to affordable; helping them find a version that passes the test is both responsible and good service.", "Teisingai. Pora beveik atitinka įperkamumo reikalavimus; padėti rasti testą atitinkantį variantą – atsakinga ir gera paslauga.") },
      { id: "decline", score: 40, label: t("Decline", "Atsisakyti"), body: t("The application fails policy.", "Paraiška neatitinka politikos."),
        consequence: t("Technically true, but a small change would make it work. Declining without explaining the options is poor service.", "Formaliai teisinga, tačiau nedidelis pakeitimas leistų paraišką patvirtinti. Atsisakyti nepaaiškinus galimybių – prasta paslauga.") },
    ],
    concepts: [
      { id: "stress", stems: ["stress", "rate rise", "+3", "3 points", "palūkan", "padidėj"] },
      { id: "dsti", stems: ["dsti", "debt-to-income", "40%", "50%", "skolos ir pajam", "pajam"] },
      { id: "options", stems: ["smaller", "fixed", "deposit", "option", "mažesn", "fiksuot", "įnaš"] },
      { id: "policy", stems: ["policy", "rule", "politik", "taisykl"] },
    ],
  },
};

export const retailModule: ModuleDef = {
  id: "retail-decision-lab",
  specialisation: "retail",
  code: "03",
  title: t("The Customer Decision Lab", "Klientų sprendimų laboratorija"),
  summary: t(
    "Advise a first-time home buyer from first question to recommendation without cross-selling, then run a full mortgage affordability check including a rate-rise test.",
    "Konsultuokite pirmąjį būstą perkančią klientę nuo pirmo klausimo iki rekomendacijos be kryžminio pardavimo ir atlikite visą būsto paskolos įperkamumo patikrą su palūkanų padidėjimo testu.",
  ),
  status: "available",
  learning: [
    { title: t("Needs first, products second", "Pirmiausia poreikiai, tik po to produktai"),
      body: t("Good advice starts with questions: income, commitments, savings, stability and plans. A product recommended before that is a sales pitch, not advice.", "Geras patarimas prasideda klausimais: pajamos, įsipareigojimai, santaupos, stabilumas ir planai. Produktas, rekomenduotas prieš tai, – pardavimo pasiūlymas, ne patarimas.") },
    { title: t("Cross-selling is not service", "Kryžminis pardavimas nėra paslauga"),
      body: t("Offering a product the customer does not need, or making it a condition of a loan, puts the bank's sales ahead of the customer. It damages trust and can breach conduct rules.", "Siūlyti nereikalingą produktą ar daryti jį paskolos sąlyga – iškelti banko pardavimus aukščiau kliento interesų. Tai kenkia pasitikėjimui ir gali pažeisti elgesio taisykles.") },
    { title: t("Affordability is tested, not assumed", "Įperkamumas tikrinamas, o ne numanomas"),
      body: t("Lenders limit the loan to a share of the price and the payments to a share of income, and check what happens if rates rise. A borrower who is fine today may not be fine in three years.", "Skolintojai riboja paskolą kainos dalimi, o įmokas – pajamų dalimi, ir tikrina, kas nutiktų pakilus palūkanoms. Šiandien pajėgus mokėti skolininkas po trejų metų gali nebebūti.") },
    { title: t("A 'no' should come with a way forward", "„Ne“ turi lydėti išeitis"),
      body: t("When an application narrowly fails, explain why and what would work: a larger deposit, a lower price or a fixed rate. That is both responsible lending and good service.", "Kai paraiška vos neatitinka reikalavimų, paaiškinkite kodėl ir kas padėtų: didesnis įnašas, mažesnė kaina ar fiksuotos palūkanos. Tai ir atsakingas skolinimas, ir gera paslauga.") },
  ],
  challenges: [conversation as ChallengeDef, affordability as ChallengeDef],
};
