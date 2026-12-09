import type { ChallengeDef, LocalizedText, ModuleDef } from "../../data/types";
import type { PortfolioContent } from "../../challenges/kinds/portfolio";
import type { AnalysisContent, Figures } from "../../challenges/kinds/analysis";
import { pick } from "../../challenges/random";

// Module 01 · Investment Banking & Financial Analysis · "Portfolio Rebalance Under Pressure".
// The client and fund are fictional. The market period (2022) is real; index
// returns are approximate, rounded and cited, for teaching only.

const t = (en: string, lt: string): LocalizedText => ({ en, lt });

const disclaimer = t(
  "Educational simulation with virtual money. Index returns are approximate full-year 2022 total returns in euros, rounded, before fees, and used for teaching only. Not investment advice. Past performance does not predict future returns.",
  "Mokomoji simuliacija su virtualiais pinigais. Indeksų grąža – apytikslė 2022 m. visų metų bendroji grąža eurais, suapvalinta, neatskaičius mokesčių, naudojama tik mokymui. Tai nėra investavimo rekomendacija. Ankstesni rezultatai negarantuoja ateities grąžos.",
);

const rebalance2022: ChallengeDef<PortfolioContent> = {
  id: "inv-rebalance-2022",
  moduleId: "inv-portfolio-rebalance",
  kind: "portfolio",
  title: t("Portfolio Rebalance Under Pressure: 2022", "Portfelio perbalansavimas spaudimo sąlygomis: 2022 m."),
  brief: t(
    "It is 3 January 2022. Allocate a pension foundation's €100m using only what was known that day. Then live through 2022, the year bonds and shares fell together, value the portfolio, handle a worried client and rebalance.",
    "2022 m. sausio 3 d. Paskirstykite pensijų fondo 100 mln. €, remdamiesi tik tuo, kas buvo žinoma tą dieną. Tada išgyvenkite 2022-uosius – metus, kai obligacijos ir akcijos krito kartu: įvertinkite portfelį, nuraminkite susirūpinusį klientą ir perbalansuokite.",
  ),
  xp: 200, estimatedMinutes: 25, requiresExplanation: true,
  rubric: [
    { id: "compliance", label: t("Mandate compliance", "Įgaliojimo laikymasis"), weight: 0.2 },
    { id: "calculation", label: t("Valuation", "Vertinimas"), weight: 0.15 },
    { id: "rebalance", label: t("Rebalancing discipline", "Perbalansavimo drausmė"), weight: 0.2 },
    { id: "insight", label: t("Market understanding", "Rinkos supratimas"), weight: 0.15 },
    { id: "decision", label: t("Client handling", "Darbas su klientu"), weight: 0.2 },
    { id: "explanation", label: t("Justification", "Pagrindimas"), weight: 0.1 },
  ],
  content: {
    client: [
      [t("Client", "Klientas"), t("Linden Grove Pension Foundation (fictional)", "Linden Grove pensijų fondas (išgalvota)")],
      [t("Assets", "Turtas"), t("€100m, invested for members retiring in 15+ years", "100 mln. €, investuojama nariams, kurie išeis į pensiją po 15 ir daugiau metų")],
      [t("Strategic allocation", "Strateginis paskirstymas"), t("Equities 50% · Bonds 40% · Gold 5% · Cash 5%", "Akcijos 50 % · Obligacijos 40 % · Auksas 5 % · Pinigai 5 %")],
      [t("Limits", "Ribos"), t("Equities 40–60% · Bonds 30–50% · Gold 0–10% · Cash 0–15%", "Akcijos 40–60 % · Obligacijos 30–50 % · Auksas 0–10 % · Pinigai 0–15 %")],
      [t("Rebalancing rule", "Perbalansavimo taisyklė"), t("Return to strategic weights at each year end", "Kiekvienų metų pabaigoje grįžti prie strateginių svorių")],
      [t("Changes to the mandate", "Įgaliojimo keitimas"), t("Only by the foundation's board after an investment committee review", "Tik fondo valdybos sprendimu po investicijų komiteto peržiūros")],
    ],
    event: {
      title: t("Markets on 3 January 2022", "Rinkos 2022 m. sausio 3 d."),
      asOf: t("3 Jan 2022", "2022-01-03"),
      period: t("Calendar year 2022", "2022 kalendoriniai metai"),
      facts: [
        [t("Euro area inflation", "Euro zonos infliacija"), t("4.9% in November 2021, the highest since the euro began (Eurostat)", "4,9 % 2021 m. lapkritį – didžiausia nuo euro įvedimo (Eurostatas)")],
        [t("ECB deposit rate", "ECB indėlių palūkanų norma"), t("−0.50%. In December the ECB said net asset purchases under its pandemic programme would end in March 2022 (ECB)", "−0,50 %. Gruodį ECB paskelbė, kad grynieji turto pirkimai pagal pandeminę programą baigsis 2022 m. kovą (ECB)")],
        [t("US Federal Reserve", "JAV federalinis rezervas"), t("Speeding up the end of bond buying; officials' median projection shows three rate rises in 2022 (Federal Reserve, Dec 2021)", "Greitina obligacijų pirkimų pabaigą; pareigūnų prognozių mediana – trys palūkanų didinimai 2022 m. (FED, 2021 m. gruodis)")],
        [t("German 10-year yield", "Vokietijos 10 metų pajamingumas"), t("Slightly below zero, about −0.2%", "Šiek tiek žemiau nulio, apie −0,2 %")],
        [t("Equities", "Akcijos"), t("Global shares rose strongly in 2021 and valuations are high", "Pasaulio akcijos 2021 m. smarkiai kilo, vertinimai aukšti")],
      ],
    },
    assets: [
      { id: "equity", label: t("Global equities", "Pasaulio akcijos"), ret: -12.8, source: "MSCI World Index, net, EUR" },
      { id: "bonds", label: t("Euro bonds", "Euro obligacijos"), ret: -17.2, source: "Bloomberg Euro Aggregate Index" },
      { id: "gold", label: t("Gold", "Auksas"), ret: 6.0, source: "LBMA gold price in USD converted at ECB EUR/USD reference rates" },
      { id: "cash", label: t("Euro cash", "Pinigai eurais"), ret: 0.0, source: "ECB euro short-term rate (€STR), compounded" },
    ],
    strategic: { equity: 50, bonds: 40, gold: 5, cash: 5 },
    limits: { equity: [40, 60], bonds: [30, 50], gold: [0, 10], cash: [0, 15] },
    startValue: 100,
    insight: {
      question: t("Why did a balanced portfolio lose money in 2022?", "Kodėl subalansuotas portfelis 2022 m. patyrė nuostolių?"),
      options: [
        { id: "rates", correct: true, label: t("Inflation forced central banks to raise rates fast, so bonds and shares fell at the same time.", "Dėl infliacijos centriniai bankai sparčiai didino palūkanas, todėl obligacijos ir akcijos krito vienu metu."),
          explanation: t("Bonds usually cushion falls in shares. In 2022, rising rates hit both: bond prices fall when yields rise, and higher rates lower the value of future company earnings. Diversification across those two failed when it was most needed.", "Obligacijos paprastai sušvelnina akcijų kritimą. 2022 m. kylančios palūkanos smogė abiem: kylant pajamingumui obligacijų kainos krenta, o didesnės palūkanos mažina būsimo įmonių pelno vertę. Šių dviejų turto klasių diversifikacija neveikė tada, kai labiausiai reikėjo.") },
        { id: "bank", correct: false, label: t("A banking crisis froze credit markets.", "Bankų krizė įšaldė kredito rinkas."),
          explanation: t("The US regional bank failures came in March 2023, not 2022.", "JAV regioninių bankų žlugimai įvyko 2023 m. kovą, ne 2022 m.") },
        { id: "equity-only", correct: false, label: t("Shares fell, but bonds rose as they usually do.", "Akcijos krito, tačiau obligacijos, kaip įprasta, kilo."),
          explanation: t("Euro bonds lost about 17% in 2022, more than global shares in euros.", "Euro obligacijos 2022 m. neteko apie 17 % – daugiau nei pasaulio akcijos eurais.") },
        { id: "gold", correct: false, label: t("Gold collapsed and dragged the portfolio down.", "Auksas smuko ir nutempė portfelį žemyn."),
          explanation: t("Gold was roughly flat in dollars and rose in euros as the euro weakened.", "Aukso kaina doleriais beveik nepakito, o eurais kilo, nes euras silpnėjo.") },
      ],
    },
    clientCall: {
      title: t("January 2023: a call from the foundation's chair", "2023 m. sausis: skambina fondo valdybos pirmininkas"),
      prompt: t(
        "\"We lost about thirteen million last year. The board is nervous. Sell everything and move it to cash until things calm down. Can you do that today?\"",
        "„Praėjusiais metais praradome apie trylika milijonų. Valdyba nerimauja. Parduokite viską ir laikykite pinigus, kol situacija nurims. Ar galite tai padaryti šiandien?“",
      ),
      decisions: [
        { id: "comply", score: 0, label: t("Do it today", "Padaryti šiandien"), body: t("Move the whole portfolio to cash as asked.", "Perkelti visą portfelį į pinigus, kaip prašoma."),
          consequence: t("Cash is capped at 15% by the mandate, which only the board can change, so this would breach the agreement. It would also lock in the loss and leave a 15-year investor out of any recovery.", "Įgaliojimas pinigus riboja iki 15 %, o jį keisti gali tik valdyba, todėl tai pažeistų sutartį. Be to, nuostolis būtų užfiksuotas, o investuotojas, turintis 15 metų horizontą, praleistų atsigavimą.") },
        { id: "process", score: 100, label: t("Explain, rebalance and offer a review", "Paaiškinti, perbalansuoti ir pasiūlyti peržiūrą"),
          body: t("Explain what drove 2022, rebalance as the mandate requires, document the call and offer an investment committee review if the board wants to change its risk level.", "Paaiškinti, kas lėmė 2022 m. rezultatus, perbalansuoti pagal įgaliojimą, užfiksuoti pokalbį ir pasiūlyti investicijų komiteto peržiūrą, jei valdyba nori keisti rizikos lygį."),
          consequence: t("Correct. You respect the client's concern and their right to change strategy, but through the governance they agreed, not in a panicked phone call. That protects both the client and the bank.", "Teisingai. Gerbiate kliento susirūpinimą ir teisę keisti strategiją, tačiau per jų pačių sutartą valdymo tvarką, o ne paniškame pokalbyje. Tai apsaugo ir klientą, ir banką.") },
        { id: "silent", score: 30, label: t("Rebalance without discussing it", "Perbalansuoti neaptarus"), body: t("Follow the mandate and wait for the call to blow over.", "Laikytis įgaliojimo ir palaukti, kol klientas nurims."),
          consequence: t("The action is right but ignoring a board's concern damages trust and leaves its question unanswered. The client deserves an explanation and a route to change strategy.", "Veiksmas teisingas, tačiau valdybos susirūpinimo ignoravimas kenkia pasitikėjimui. Klientas nusipelno paaiškinimo ir galimybės keisti strategiją.") },
        { id: "promise", score: 0, label: t("Reassure them it will recover", "Patikinti, kad viskas atsigaus"), body: t("Promise the losses will be made back within a year.", "Pažadėti, kad nuostoliai bus atgauti per metus."),
          consequence: t("No one can promise future returns. A guarantee like this is misleading and could breach conduct rules.", "Niekas negali pažadėti ateities grąžos. Toks garantavimas klaidina ir gali pažeisti elgesio taisykles.") },
      ],
    },
    concepts: [
      { id: "rates", stems: ["inflation", "rate", "yield", "infliac", "palūkan", "pajaming"] },
      { id: "correlation", stems: ["correlat", "together", "diversif", "koreliac", "kartu", "diversifik"] },
      { id: "rebalance", stems: ["rebalanc", "perbalans"] },
      { id: "mandate", stems: ["mandate", "limit", "board", "governance", "įgalioj", "rib", "valdyb"] },
      { id: "horizon", stems: ["long-term", "horizon", "15", "ilgalaik", "horizont"] },
    ],
    disclaimer,
  },
};

// ── Performance review ──────────────────────────────────────────────────
const perf = {
  pRet: (f: Figures) => (f.wE * f.rE + f.wB * f.rB + f.wC * f.rf) / 100,
  bRet: (f: Figures) => (60 * f.rE + 35 * f.rB + 5 * f.rf) / 100,
  active: (f: Figures) => perf.pRet(f) - perf.bRet(f),
  sP: (f: Figures) => (perf.pRet(f) - f.rf) / f.pVol,
  sB: (f: Figures) => (perf.bRet(f) - f.rf) / f.bVol,
};
const p2 = (v: number) => v.toFixed(2);

const performance: ChallengeDef<AnalysisContent> = {
  id: "inv-performance-review",
  moduleId: "inv-portfolio-rebalance",
  kind: "analysis",
  title: t("Performance Review: Beat the Benchmark?", "Rezultatų peržiūra: ar aplenkė lyginamąjį indeksą?"),
  brief: t(
    "A fund manager says the fund beat its benchmark. Check the return, the active return and the risk taken to get it, then decide what to tell the client. The figures change on every attempt.",
    "Fondo valdytojas teigia, kad fondas aplenkė lyginamąjį indeksą. Patikrinkite grąžą, aktyviąją grąžą ir prisiimtą riziką, tada nuspręskite, ką pasakyti klientui. Skaičiai keičiasi kiekvieno bandymo metu.",
  ),
  xp: 120, estimatedMinutes: 12, requiresExplanation: true,
  rubric: [
    { id: "calculation", label: t("Calculations", "Skaičiavimai"), weight: 0.4 },
    { id: "analysis", label: t("Interpretation", "Interpretavimas"), weight: 0.2 },
    { id: "decision", label: t("Client message", "Žinutė klientui"), weight: 0.25 },
    { id: "explanation", label: t("Justification", "Pagrindimas"), weight: 0.15 },
  ],
  content: {
    contextTitle: t("Fund", "Fondas"),
    context: [
      [t("Fund", "Fondas"), t("Amberline Balanced Fund (fictional)", "Amberline subalansuotas fondas (išgalvota)")],
      [t("Benchmark", "Lyginamasis indeksas"), t("60% equities · 35% bonds · 5% cash", "60 % akcijų · 35 % obligacijų · 5 % pinigų")],
      [t("Client", "Klientas"), t("A cautious family office that chose this fund for its moderate risk", "Atsargi šeimos investicijų įmonė, pasirinkusi fondą dėl vidutinės rizikos")],
      [t("Period", "Laikotarpis"), t("Last 12 months, simulated figures", "Paskutiniai 12 mėn., simuliuoti duomenys")],
    ],
    tables: [
      { title: t("Market returns", "Rinkos grąža"), rows: [
        { label: t("Equities", "Akcijos"), key: "rE", unit: "pct", dp: 1 },
        { label: t("Bonds", "Obligacijos"), key: "rB", unit: "pct", dp: 1 },
        { label: t("Cash (risk-free rate)", "Pinigai (nerizikinga palūkanų norma)"), key: "rf", unit: "pct", dp: 1 },
      ] },
      { title: t("Fund weights and risk", "Fondo svoriai ir rizika"), rows: [
        { label: t("Fund: equities", "Fondas: akcijos"), key: "wE", unit: "pct", dp: 0 },
        { label: t("Fund: bonds", "Fondas: obligacijos"), key: "wB", unit: "pct", dp: 0 },
        { label: t("Fund: cash", "Fondas: pinigai"), key: "wC", unit: "pct", dp: 0 },
        { label: t("Fund volatility", "Fondo kintamumas"), key: "pVol", unit: "pct", dp: 1 },
        { label: t("Benchmark volatility", "Lyginamojo indekso kintamumas"), key: "bVol", unit: "pct", dp: 1 },
      ] },
    ],
    generate: (r) => {
      const wE = pick(r, 68, 80, 1);
      const wC = pick(r, 0, 6, 1);
      return {
        rE: pick(r, 5, 14, 0.1), rB: pick(r, -2, 4, 0.1), rf: pick(r, 1, 3.5, 0.1),
        wE, wC, wB: 100 - wE - wC, pVol: pick(r, 11, 15, 0.1), bVol: pick(r, 8, 10.5, 0.1),
      };
    },
    valid: (f) => perf.active(f) > 0.3 && perf.sB(f) > 0.1 && perf.sP(f) < perf.sB(f) - 0.05 && f.wB >= 10,
    metrics: [
      { id: "pRet", label: t("Fund return (%)", "Fondo grąža (%)"), hint: t("Σ fund weight × asset return", "Σ fondo svoris × turto grąža"), unit: "pct", dp: 2, tol: 0.05, compute: perf.pRet,
        working: (f) => t(`${f.wE}% × ${f.rE} + ${f.wB}% × ${f.rB} + ${f.wC}% × ${f.rf} = ${p2(perf.pRet(f))}%.`, `${f.wE} % × ${f.rE} + ${f.wB} % × ${f.rB} + ${f.wC} % × ${f.rf} = ${p2(perf.pRet(f))} %.`) },
      { id: "bRet", label: t("Benchmark return (%)", "Lyginamojo indekso grąža (%)"), hint: t("60% × equities + 35% × bonds + 5% × cash", "60 % × akcijos + 35 % × obligacijos + 5 % × pinigai"), unit: "pct", dp: 2, tol: 0.05, compute: perf.bRet,
        working: (f) => t(`60% × ${f.rE} + 35% × ${f.rB} + 5% × ${f.rf} = ${p2(perf.bRet(f))}%.`, `60 % × ${f.rE} + 35 % × ${f.rB} + 5 % × ${f.rf} = ${p2(perf.bRet(f))} %.`) },
      { id: "active", label: t("Active return (percentage points)", "Aktyvioji grąža (procentiniai punktai)"), hint: t("Fund return − benchmark return", "Fondo grąža − lyginamojo indekso grąža"), unit: "pct", dp: 2, tol: 0.05, compute: perf.active,
        working: (f) => t(`${p2(perf.pRet(f))} − ${p2(perf.bRet(f))} = ${p2(perf.active(f))} pp. It comes from holding more equities in a year when equities beat bonds.`, `${p2(perf.pRet(f))} − ${p2(perf.bRet(f))} = ${p2(perf.active(f))} p. p. Ji gauta laikant daugiau akcijų tais metais, kai akcijos aplenkė obligacijas.`) },
      { id: "sP", label: t("Fund Sharpe ratio", "Fondo Sharpe rodiklis"), hint: t("(Fund return − risk-free rate) ÷ fund volatility", "(Fondo grąža − nerizikinga norma) ÷ fondo kintamumas"), unit: "x", dp: 2, tol: 0.02, compute: perf.sP,
        working: (f) => t(`(${p2(perf.pRet(f))} − ${f.rf}) ÷ ${f.pVol} = ${p2(perf.sP(f))}.`, `(${p2(perf.pRet(f))} − ${f.rf}) ÷ ${f.pVol} = ${p2(perf.sP(f))}.`) },
      { id: "sB", label: t("Benchmark Sharpe ratio", "Lyginamojo indekso Sharpe rodiklis"), hint: t("(Benchmark return − risk-free rate) ÷ benchmark volatility", "(Indekso grąža − nerizikinga norma) ÷ indekso kintamumas"), unit: "x", dp: 2, tol: 0.02, compute: perf.sB,
        working: (f) => t(`(${p2(perf.bRet(f))} − ${f.rf}) ÷ ${f.bVol} = ${p2(perf.sB(f))}. Lower for the fund: it earned less per unit of risk.`, `(${p2(perf.bRet(f))} − ${f.rf}) ÷ ${f.bVol} = ${p2(perf.sB(f))}. Fondo rodiklis mažesnis: jis uždirbo mažiau vienam rizikos vienetui.`) },
    ],
    findings: [
      { id: "beat", text: t("The fund's return was higher than the benchmark's.", "Fondo grąža buvo didesnė nei lyginamojo indekso."), holds: (f) => perf.active(f) > 0,
        explanation: (f) => t(`Active return was ${p2(perf.active(f))} percentage points.`, `Aktyvioji grąža – ${p2(perf.active(f))} procentinio punkto.`) },
      { id: "risk", text: t("The fund took more risk than the benchmark to get there.", "Tam fondas prisiėmė daugiau rizikos nei lyginamasis indeksas."), holds: (f) => f.pVol > f.bVol,
        explanation: (f) => t(`Volatility ${f.pVol}% against ${f.bVol}%, with about ${f.wE}% in equities instead of 60%.`, `Kintamumas ${f.pVol} %, palyginti su ${f.bVol} %, akcijų – apie ${f.wE} %, o ne 60 %.`) },
      { id: "sharpe", text: t("On a risk-adjusted basis the fund did better than the benchmark.", "Įvertinus riziką, fondo rezultatai geresni nei lyginamojo indekso."), holds: (f) => perf.sP(f) > perf.sB(f),
        explanation: (f) => t(`Sharpe ratio ${p2(perf.sP(f))} against ${p2(perf.sB(f))}: worse per unit of risk.`, `Sharpe rodiklis ${p2(perf.sP(f))}, palyginti su ${p2(perf.sB(f))}: blogiau vienam rizikos vienetui.`) },
      { id: "skill", text: t("Beating the benchmark in one year proves the manager is skilled.", "Vienų metų pranašumas įrodo valdytojo meistriškumą."), holds: () => false,
        explanation: t("One year is far too short to separate skill from luck, especially when the gain came from simply taking more equity risk.", "Vieni metai – per trumpas laikotarpis atskirti meistriškumą nuo sėkmės, ypač kai pranašumas gautas tiesiog prisiėmus daugiau akcijų rizikos.") },
    ],
    decisionTitle: t("Message to the client", "Žinutė klientui"),
    decisions: [
      { id: "celebrate", score: 30, label: t("\"We beat the benchmark\"", "„Aplenkėme lyginamąjį indeksą“"), body: t("Report the outperformance as a success.", "Pristatyti pranašumą kaip sėkmę."),
        consequence: t("True but incomplete. A cautious client chose this fund for moderate risk; hiding that the result came from extra risk is not a fair picture.", "Tiesa, bet neišsamu. Atsargus klientas pasirinko fondą dėl vidutinės rizikos; nutylėti, kad rezultatas gautas prisiėmus papildomą riziką, nėra sąžininga.") },
      { id: "context", score: 100, label: t("Outperformed, but with more risk", "Aplenkė, bet su didesne rizika"), body: t("Report the result, explain it came from extra equity exposure and a lower Sharpe ratio, and check that the risk still suits the client.", "Pranešti rezultatą, paaiškinti, kad jis gautas dėl didesnės akcijų dalies ir mažesnio Sharpe rodiklio, ir patikrinti, ar rizika vis dar tinka klientui."),
        consequence: t("Correct. Clear, balanced communication: the return, where it came from, the risk taken and whether that fits the client's profile.", "Teisingai. Aiški ir subalansuota komunikacija: grąža, jos šaltinis, prisiimta rizika ir ar ji atitinka kliento profilį.") },
      { id: "under", score: 0, label: t("\"The fund underperformed\"", "„Fondo rezultatai prastesni“"), body: t("Tell the client the fund did badly.", "Pasakyti klientui, kad fondui sekėsi prastai."),
        consequence: t("The fund's return was higher than the benchmark's. Saying otherwise misreports the result.", "Fondo grąža buvo didesnė nei lyginamojo indekso. Teigti priešingai – klaidingai pranešti rezultatą.") },
    ],
    concepts: [
      { id: "risk", stems: ["risk", "volatil", "rizik", "kintam"] },
      { id: "sharpe", stems: ["sharpe", "risk-adjusted", "įvertinus rizik"] },
      { id: "equity", stems: ["equit", "akcij"] },
      { id: "suit", stems: ["suitab", "profile", "cautious", "tinkam", "profil", "atsarg"] },
      { id: "active", stems: ["active", "benchmark", "aktyv", "lyginam"] },
    ],
  },
};

export const investmentModule: ModuleDef = {
  id: "inv-portfolio-rebalance",
  specialisation: "investment",
  code: "01",
  title: t("Portfolio Rebalance Under Pressure", "Portfelio perbalansavimas spaudimo sąlygomis"),
  summary: t(
    "Manage a pension foundation's €100m through 2022, when bonds and shares fell together, then judge whether a fund's outperformance was worth the risk.",
    "Valdykite pensijų fondo 100 mln. € per 2022 m., kai obligacijos ir akcijos krito kartu, ir įvertinkite, ar fondo pranašumas buvo vertas prisiimtos rizikos.",
  ),
  status: "available",
  learning: [
    { title: t("Diversification depends on correlation", "Diversifikacija priklauso nuo koreliacijos"),
      body: t("Mixing assets reduces risk only when they do not fall together. For decades bonds rose when shares fell. In 2022 rising inflation and interest rates pushed both down at once, a reminder that correlations change.", "Turto derinimas mažina riziką tik tada, kai jis nekrenta kartu. Dešimtmečius obligacijos kildavo, kai akcijos krisdavo. 2022 m. kylanti infliacija ir palūkanos nustūmė abi žemyn vienu metu – priminimas, kad koreliacijos keičiasi.") },
    { title: t("A mandate is a contract", "Įgaliojimas yra sutartis"),
      body: t("Limits and rebalancing rules are agreed with the client in advance, precisely so that decisions are not made in panic. Changing them is the client's right, through the governance they agreed.", "Ribos ir perbalansavimo taisyklės su klientu suderinamos iš anksto, būtent tam, kad sprendimai nebūtų priimami panikoje. Keisti jas – kliento teisė, tačiau per jų sutartą valdymo tvarką.") },
    { title: t("Rebalancing means buying what fell", "Perbalansuoti – pirkti tai, kas atpigo"),
      body: t("After a fall the portfolio drifts away from its targets. Rebalancing sells what held up and buys what fell. It feels wrong, which is why it needs a rule.", "Po kritimo portfelis nutolsta nuo tikslinių svorių. Perbalansuojant parduodama tai, kas išsilaikė, ir perkama tai, kas krito. Tai atrodo neteisinga, todėl tam reikia taisyklės.") },
    { title: t("Judge the process, not one year's result", "Vertinkite procesą, ne vienų metų rezultatą"),
      body: t("One year's return is mostly luck. Compare returns with the risk taken, for example with the Sharpe ratio: excess return over cash divided by volatility. This module scores your process; your return is shown but not scored.", "Vienų metų grąža daugiausia priklauso nuo sėkmės. Lyginkite grąžą su prisiimta rizika, pvz., Sharpe rodikliu: grąža virš nerizikingos normos, padalyta iš kintamumo. Šis modulis vertina jūsų procesą; grąža rodoma, bet nevertinama.") },
  ],
  challenges: [rebalance2022 as ChallengeDef, performance as ChallengeDef],
};
