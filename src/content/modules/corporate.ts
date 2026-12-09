import type { ChallengeDef, LocalizedText, ModuleDef } from "../../data/types";
import type { AnalysisContent, Figures } from "../../challenges/kinds/analysis";
import { pick, round } from "../../challenges/random";

// Module 04 · Corporate Banking & Credit · "Credit Decision Challenge".
// All companies are fictional. Figures are generated per attempt and checked
// by each challenge's `valid` rule so the case always teaches its point.

const t = (en: string, lt: string): LocalizedText => ({ en, lt });
const n2 = (v: number) => v.toFixed(2);
const n1 = (v: number) => v.toFixed(1);
const n0 = (v: number) => v.toFixed(0);

const rubric = [
  { id: "calculation", label: t("Calculations", "Skaičiavimai"), weight: 0.4 },
  { id: "analysis", label: t("Interpretation", "Interpretavimas"), weight: 0.2 },
  { id: "decision", label: t("Decision", "Sprendimas"), weight: 0.25 },
  { id: "explanation", label: t("Justification", "Pagrindimas"), weight: 0.15 },
];

// ── A · Ratio diagnostic ────────────────────────────────────────────────
const ratio = {
  current: (f: Figures) => f.currentAssets / f.currentLiab,
  quick: (f: Figures) => (f.currentAssets - f.inventory) / f.currentLiab,
  nde: (f: Figures) => (f.totalDebt - f.cash) / f.ebitda,
  dscr: (f: Figures) => f.ebitda / f.debtService,
  margin: (f: Figures) => (f.ebitda / f.revenue) * 100,
};

const ratios: ChallengeDef<AnalysisContent> = {
  id: "corp-ratio-diagnostic",
  moduleId: "corp-credit-decision",
  kind: "analysis",
  title: t("Financial Ratio Diagnostic", "Finansinių rodiklių diagnostika"),
  brief: t(
    "A food manufacturer asks to renew its credit lines. Calculate five core ratios from its accounts, decide what the figures really say and name the main concern for the credit memo. The figures change on every attempt.",
    "Maisto gamintojas prašo atnaujinti kredito linijas. Pagal finansines ataskaitas apskaičiuokite penkis pagrindinius rodiklius, nuspręskite, ką skaičiai iš tikrųjų rodo, ir įvardykite pagrindinę riziką kredito memorandumui. Skaičiai keičiasi kiekvieno bandymo metu.",
  ),
  xp: 150, estimatedMinutes: 15, timeLimitSec: 15 * 60, requiresExplanation: true, rubric,
  content: {
    contextTitle: t("Borrower", "Skolininkas"),
    context: [
      [t("Company", "Įmonė"), t("Vilmeda Foods UAB (fictional)", "Vilmeda Foods UAB (išgalvota)")],
      [t("Business", "Veikla"), t("Frozen bakery products, supplies Baltic and Polish retail chains", "Šaldyti kepiniai Baltijos šalių ir Lenkijos prekybos tinklams")],
      [t("Request", "Prašymas"), t("Renew a €6m revolving facility and keep the existing term loan", "Atnaujinti 6 mln. € kredito liniją ir išlaikyti esamą paskolą")],
      [t("Bank's appetite", "Banko rizikos ribos"), t("Net debt / EBITDA up to 3.5x; DSCR at least 1.2x", "Grynoji skola / EBITDA iki 3,5x; DSCR ne mažiau kaip 1,2x")],
    ],
    tables: [
      { title: t("Income statement, last 12 months", "Pelno (nuostolių) ataskaita, 12 mėn."), rows: [
        { label: t("Revenue", "Pajamos"), key: "revenue", unit: "eur" },
        { label: t("EBITDA", "EBITDA"), key: "ebitda", unit: "eur" },
        { label: t("Interest expense", "Palūkanų sąnaudos"), key: "interest", unit: "eur" },
        { label: t("Scheduled debt service (principal + interest)", "Planinis skolos aptarnavimas (pagrindinė suma + palūkanos)"), key: "debtService", unit: "eur" },
      ] },
      { title: t("Balance sheet, year end", "Balansas, metų pabaiga"), rows: [
        { label: t("Cash", "Grynieji pinigai"), key: "cash", unit: "eur" },
        { label: t("Trade receivables", "Prekybos gautinos sumos"), key: "receivables", unit: "eur" },
        { label: t("Inventories", "Atsargos"), key: "inventory", unit: "eur" },
        { label: t("Total current assets", "Trumpalaikis turtas iš viso"), key: "currentAssets", unit: "eur" },
        { label: t("Total current liabilities", "Trumpalaikiai įsipareigojimai iš viso"), key: "currentLiab", unit: "eur" },
        { label: t("Total financial debt", "Visa finansinė skola"), key: "totalDebt", unit: "eur" },
        { label: t("Equity", "Nuosavas kapitalas"), key: "equity", unit: "eur" },
      ] },
    ],
    generate: (r) => {
      const revenue = pick(r, 38, 52, 0.1);
      const ebitda = round(revenue * pick(r, 0.08, 0.12, 0.001), 2);
      const interest = round(ebitda / pick(r, 4, 6, 0.1), 2);
      const debtService = round(ebitda / pick(r, 1.3, 1.6, 0.01), 2);
      const cash = pick(r, 0.8, 2.0, 0.1);
      const totalDebt = round(ebitda * pick(r, 2.4, 3.1, 0.01) + cash, 1);
      const currentLiab = pick(r, 7, 10, 0.1);
      const inventory = round(currentLiab * pick(r, 0.7, 0.9, 0.01), 1);
      const receivables = round(currentLiab * pick(r, 0.45, 0.6, 0.01), 1);
      const currentAssets = round(inventory + receivables + cash, 1);
      const equity = pick(r, 9, 14, 0.1);
      return { revenue, ebitda, interest, debtService, cash, totalDebt, currentLiab, inventory, receivables, currentAssets, equity };
    },
    valid: (f) => ratio.current(f) >= 1.3 && ratio.quick(f) < 0.8 && ratio.quick(f) > 0.5
      && ratio.nde(f) >= 2.3 && ratio.nde(f) <= 3.2 && ratio.dscr(f) >= 1.25 && ratio.dscr(f) <= 1.65
      && Math.abs(f.equity - f.totalDebt) > 0.5,
    metrics: [
      { id: "current", label: t("Current ratio (x)", "Einamojo likvidumo koeficientas (x)"), hint: t("Current assets ÷ current liabilities", "Trumpalaikis turtas ÷ trumpalaikiai įsipareigojimai"),
        unit: "x", dp: 2, tol: 0.02, compute: ratio.current,
        working: (f) => t(`${n1(f.currentAssets)} ÷ ${n1(f.currentLiab)} = ${n2(ratio.current(f))}x.`, `${n1(f.currentAssets)} ÷ ${n1(f.currentLiab)} = ${n2(ratio.current(f))}x.`) },
      { id: "quick", label: t("Quick ratio (x)", "Greitojo likvidumo koeficientas (x)"), hint: t("(Current assets − inventories) ÷ current liabilities", "(Trumpalaikis turtas − atsargos) ÷ trumpalaikiai įsipareigojimai"),
        unit: "x", dp: 2, tol: 0.02, compute: ratio.quick,
        working: (f) => t(`(${n1(f.currentAssets)} − ${n1(f.inventory)}) ÷ ${n1(f.currentLiab)} = ${n2(ratio.quick(f))}x. Inventory is excluded because it must be sold before it becomes cash.`, `(${n1(f.currentAssets)} − ${n1(f.inventory)}) ÷ ${n1(f.currentLiab)} = ${n2(ratio.quick(f))}x. Atsargos neįtraukiamos, nes jas pirmiau reikia parduoti.`) },
      { id: "nde", label: t("Net debt / EBITDA (x)", "Grynoji skola / EBITDA (x)"), hint: t("(Total financial debt − cash) ÷ EBITDA", "(Visa finansinė skola − grynieji pinigai) ÷ EBITDA"),
        unit: "x", dp: 2, tol: 0.02, compute: ratio.nde,
        working: (f) => t(`(${n1(f.totalDebt)} − ${n1(f.cash)}) ÷ ${n2(f.ebitda)} = ${n2(ratio.nde(f))}x, within the 3.5x appetite.`, `(${n1(f.totalDebt)} − ${n1(f.cash)}) ÷ ${n2(f.ebitda)} = ${n2(ratio.nde(f))}x, neviršija 3,5x ribos.`) },
      { id: "dscr", label: t("Debt service coverage (x)", "Skolos aptarnavimo padengimas, DSCR (x)"), hint: t("EBITDA ÷ scheduled debt service", "EBITDA ÷ planinis skolos aptarnavimas"),
        unit: "x", dp: 2, tol: 0.02, compute: ratio.dscr,
        working: (f) => t(`${n2(f.ebitda)} ÷ ${n2(f.debtService)} = ${n2(ratio.dscr(f))}x, above the 1.2x minimum.`, `${n2(f.ebitda)} ÷ ${n2(f.debtService)} = ${n2(ratio.dscr(f))}x, daugiau nei 1,2x minimumas.`) },
      { id: "margin", label: t("EBITDA margin (%)", "EBITDA marža (%)"), hint: t("EBITDA ÷ revenue × 100", "EBITDA ÷ pajamos × 100"),
        unit: "pct", dp: 1, tol: 0.2, compute: ratio.margin,
        working: (f) => t(`${n2(f.ebitda)} ÷ ${n1(f.revenue)} × 100 = ${n1(ratio.margin(f))}%.`, `${n2(f.ebitda)} ÷ ${n1(f.revenue)} × 100 = ${n1(ratio.margin(f))} %.`) },
    ],
    findings: [
      { id: "liq", text: t("Headline liquidity looks comfortable, but it depends on selling inventory.", "Bendras likvidumas atrodo pakankamas, tačiau priklauso nuo atsargų pardavimo."),
        holds: (f) => ratio.current(f) >= 1.2 && ratio.quick(f) < 0.8,
        explanation: t("The current ratio is above 1.2x, but the quick ratio is below 0.8x: without inventory, short-term assets do not cover short-term liabilities. For frozen food, inventory can also spoil or be discounted.", "Einamojo likvidumo koeficientas viršija 1,2x, tačiau greitojo likvidumo – mažesnis nei 0,8x: be atsargų trumpalaikis turtas nepadengia trumpalaikių įsipareigojimų. Šaldytas maistas gali ir sugesti ar būti parduodamas su nuolaida.") },
      { id: "lev", text: t("Leverage is above the bank's 3.5x appetite.", "Svertas viršija banko 3,5x ribą."),
        holds: (f) => ratio.nde(f) > 3.5,
        explanation: (f) => t(`Net debt / EBITDA is ${n2(ratio.nde(f))}x, inside the 3.5x appetite.`, `Grynoji skola / EBITDA yra ${n2(ratio.nde(f))}x – neviršija 3,5x ribos.`) },
      { id: "dscr", text: t("Cash flow covers scheduled debt service with headroom above 1.2x.", "Pinigų srautai padengia skolos aptarnavimą su atsarga virš 1,2x."),
        holds: (f) => ratio.dscr(f) > 1.2,
        explanation: (f) => t(`DSCR is ${n2(ratio.dscr(f))}x.`, `DSCR yra ${n2(ratio.dscr(f))}x.`) },
      { id: "interest", text: t("The company does not earn enough to pay its interest.", "Įmonė neuždirba pakankamai palūkanoms sumokėti."),
        holds: (f) => f.ebitda < f.interest,
        explanation: (f) => t(`EBITDA covers interest ${n1(f.ebitda / f.interest)} times.`, `EBITDA padengia palūkanas ${n1(f.ebitda / f.interest)} karto.`) },
      { id: "equity", text: t("Equity is larger than total financial debt.", "Nuosavas kapitalas didesnis už visą finansinę skolą."),
        holds: (f) => f.equity > f.totalDebt,
        explanation: (f) => t(`Equity is ${n1(f.equity)} and total financial debt is ${n1(f.totalDebt)}. Read it from the balance sheet; do not assume.`, `Nuosavas kapitalas – ${n1(f.equity)}, visa finansinė skola – ${n1(f.totalDebt)}. Tikrinkite balanse, nespėliokite.`) },
      { id: "decline", text: t("A quick ratio below 1.0x is on its own a reason to decline.", "Greitojo likvidumo koeficientas, mažesnis nei 1,0x, savaime yra priežastis atsisakyti."),
        holds: () => false,
        explanation: t("No single ratio decides a credit. Many inventory-heavy manufacturers run below 1.0x; the point is to understand and mitigate the dependence, for example with a borrowing base.", "Joks pavienis rodiklis nelemia kredito sprendimo. Daugelis gamintojų, turinčių daug atsargų, veikia esant mažesniam nei 1,0x koeficientui; svarbu suprasti priklausomybę ir ją valdyti, pvz., užstato baze.") },
    ],
    decisionTitle: t("Main concern for the credit memo", "Pagrindinė rizika kredito memorandumui"),
    decisions: [
      { id: "liquidity", score: 100, label: t("Liquidity depends on inventory", "Likvidumas priklauso nuo atsargų"), body: t("Propose a borrowing base linking the revolving facility to eligible receivables and inventory.", "Pasiūlyti užstato bazę, susiejančią kredito liniją su tinkamomis gautinomis sumomis ir atsargomis."),
        consequence: t("Correct. Leverage and debt service are inside appetite; the weak point is that short-term liquidity relies on perishable inventory. A borrowing base addresses exactly that.", "Teisingai. Svertas ir skolos aptarnavimas neviršija ribų; silpnoji vieta – trumpalaikis likvidumas priklauso nuo gendančių atsargų. Užstato bazė sprendžia būtent tai.") },
      { id: "leverage", score: 40, label: t("Leverage is too high", "Per didelis svertas"), body: t("Ask the company to reduce debt before renewal.", "Prieš atnaujinant paprašyti sumažinti skolą."),
        consequence: t("Leverage is moderate and inside the bank's appetite, so this misreads the figures and could push away a sound client.", "Svertas vidutinis ir neviršija banko ribų, todėl tai klaidingas skaičių vertinimas, galintis atstumti patikimą klientą.") },
      { id: "none", score: 0, label: t("No material concerns", "Reikšmingų rizikų nėra"), body: t("Renew unchanged.", "Atnaujinti be pakeitimų."),
        consequence: t("The quick ratio shows a real dependence on inventory. A credit memo that does not mention it is incomplete.", "Greitojo likvidumo koeficientas rodo realią priklausomybę nuo atsargų. Memorandumas, kuriame tai nepaminėta, yra neišsamus.") },
    ],
    concepts: [
      { id: "quick", stems: ["quick", "greit", "acid"] },
      { id: "inventory", stems: ["inventor", "stock", "atsarg"] },
      { id: "base", stems: ["borrowing base", "užstato baz", "collateral", "užstat"] },
      { id: "leverage", stems: ["leverage", "net debt", "svert", "grynoji skola"] },
      { id: "dscr", stems: ["dscr", "debt service", "aptarnav"] },
    ],
  },
};

// ── B · The €5m decision ────────────────────────────────────────────────
const loan = {
  pfLev: (f: Figures) => (f.netDebt + f.newLoan) / (f.ebitda + f.uplift),
  pfDscr: (f: Figures) => (f.ebitda + f.uplift) / (f.existingDs + f.newDs),
  baseDscr: (f: Figures) => f.ebitda / (f.existingDs + f.newDs),
  ltv: (f: Figures) => (f.newLoan / f.collateral) * 100,
};

const fiveMillion: ChallengeDef<AnalysisContent> = {
  id: "corp-5m-loan",
  moduleId: "corp-credit-decision",
  kind: "analysis",
  title: t("The €5m Loan Decision", "Sprendimas dėl 5 mln. € paskolos"),
  brief: t(
    "A furniture exporter wants €5m to buy an automated production line. Work out what the loan does to leverage, debt service and security, test it without management's forecast, and decide how the bank should respond.",
    "Baldų eksportuotojas prašo 5 mln. € automatizuotai gamybos linijai įsigyti. Apskaičiuokite, kaip paskola paveiks svertą, skolos aptarnavimą ir užtikrinimą, patikrinkite be vadovybės prognozės ir nuspręskite, kaip bankui reaguoti.",
  ),
  xp: 200, estimatedMinutes: 20, requiresExplanation: true, rubric,
  content: {
    contextTitle: t("Loan request", "Paskolos prašymas"),
    context: [
      [t("Company", "Įmonė"), t("Nordwood Furniture UAB (fictional)", "Nordwood Furniture UAB (išgalvota)")],
      [t("Business", "Veikla"), t("Solid-wood furniture, 80% exported to Scandinavia; client since 2018", "Medžio masyvo baldai, 80 % eksportuojama į Skandinaviją; klientas nuo 2018 m.")],
      [t("Request", "Prašymas"), t("€5.0m, 7-year amortising term loan for an automated production line", "5,0 mln. €, 7 metų amortizuojama paskola automatizuotai gamybos linijai")],
      [t("Management case", "Vadovybės prognozė"), t("The line adds EBITDA from year two through higher output and lower labour cost", "Linija nuo antrųjų metų padidins EBITDA dėl didesnės gamybos ir mažesnių darbo sąnaudų")],
      [t("Bank's appetite", "Banko rizikos ribos"), t("Net debt / EBITDA up to 3.5x; DSCR at least 1.2x; loan-to-value up to 80%", "Grynoji skola / EBITDA iki 3,5x; DSCR ne mažiau kaip 1,2x; paskolos ir užstato vertės santykis iki 80 %")],
    ],
    tables: [
      { title: t("Today", "Šiandien"), rows: [
        { label: t("EBITDA, last 12 months", "EBITDA, 12 mėn."), key: "ebitda", unit: "eur" },
        { label: t("Net debt", "Grynoji skola"), key: "netDebt", unit: "eur" },
        { label: t("Existing annual debt service", "Esamas metinis skolos aptarnavimas"), key: "existingDs", unit: "eur" },
      ] },
      { title: t("With the new loan", "Su nauja paskola"), rows: [
        { label: t("New loan", "Nauja paskola"), key: "newLoan", unit: "eur" },
        { label: t("Annual debt service on the new loan", "Naujos paskolos metinis aptarnavimas"), key: "newDs", unit: "eur" },
        { label: t("Extra EBITDA forecast by management", "Vadovybės prognozuojamas EBITDA padidėjimas"), key: "uplift", unit: "eur" },
        { label: t("Valuation of the line and pledged warehouse", "Linijos ir įkeičiamo sandėlio vertė"), key: "collateral", unit: "eur" },
      ] },
    ],
    generate: (r) => {
      const ebitda = pick(r, 4.2, 5.6, 0.1);
      const netDebt = round(ebitda * pick(r, 2.0, 2.6, 0.01), 1);
      const uplift = pick(r, 0.8, 1.4, 0.05);
      const existingDs = round(ebitda * pick(r, 0.7, 0.82, 0.01), 2);
      const collateral = pick(r, 6.2, 8.0, 0.1);
      return { ebitda, netDebt, newLoan: 5, newDs: 0.9, uplift: round(uplift, 2), existingDs, collateral };
    },
    valid: (f) => {
      const lev = loan.pfLev(f), pf = loan.pfDscr(f), base = loan.baseDscr(f), ltv = loan.ltv(f);
      return lev >= 2.6 && lev <= 3.4 && pf >= 1.25 && pf <= 1.6 && base >= 1.0 && base < 1.15 && ltv >= 60 && ltv <= 80
        && Math.abs(f.collateral * 0.7 - f.newLoan) > 0.1;
    },
    metrics: [
      { id: "pfLev", label: t("Pro-forma net debt / EBITDA (x)", "Prognozuojama grynoji skola / EBITDA (x)"), hint: t("(Net debt + new loan) ÷ (EBITDA + forecast extra EBITDA)", "(Grynoji skola + nauja paskola) ÷ (EBITDA + prognozuojamas padidėjimas)"),
        unit: "x", dp: 2, tol: 0.02, compute: loan.pfLev,
        working: (f) => t(`(${n1(f.netDebt)} + ${n1(f.newLoan)}) ÷ (${n1(f.ebitda)} + ${n2(f.uplift)}) = ${n2(loan.pfLev(f))}x.`, `(${n1(f.netDebt)} + ${n1(f.newLoan)}) ÷ (${n1(f.ebitda)} + ${n2(f.uplift)}) = ${n2(loan.pfLev(f))}x.`) },
      { id: "pfDscr", label: t("Pro-forma DSCR (x)", "Prognozuojamas DSCR (x)"), hint: t("(EBITDA + forecast extra EBITDA) ÷ (existing + new debt service)", "(EBITDA + prognozuojamas padidėjimas) ÷ (esamas + naujas skolos aptarnavimas)"),
        unit: "x", dp: 2, tol: 0.02, compute: loan.pfDscr,
        working: (f) => t(`(${n1(f.ebitda)} + ${n2(f.uplift)}) ÷ (${n2(f.existingDs)} + ${n2(f.newDs)}) = ${n2(loan.pfDscr(f))}x.`, `(${n1(f.ebitda)} + ${n2(f.uplift)}) ÷ (${n2(f.existingDs)} + ${n2(f.newDs)}) = ${n2(loan.pfDscr(f))}x.`) },
      { id: "baseDscr", label: t("DSCR without the forecast uplift (x)", "DSCR be prognozuojamo padidėjimo (x)"), hint: t("Today's EBITDA ÷ (existing + new debt service)", "Dabartinė EBITDA ÷ (esamas + naujas skolos aptarnavimas)"),
        unit: "x", dp: 2, tol: 0.02, compute: loan.baseDscr,
        working: (f) => t(`${n1(f.ebitda)} ÷ (${n2(f.existingDs)} + ${n2(f.newDs)}) = ${n2(loan.baseDscr(f))}x, below the 1.2x minimum. Repayment depends on the line delivering.`, `${n1(f.ebitda)} ÷ (${n2(f.existingDs)} + ${n2(f.newDs)}) = ${n2(loan.baseDscr(f))}x – mažiau nei 1,2x minimumas. Grąžinimas priklauso nuo linijos rezultatų.`) },
      { id: "ltv", label: t("Loan-to-value (%)", "Paskolos ir užstato vertės santykis (%)"), hint: t("New loan ÷ collateral valuation × 100", "Nauja paskola ÷ užstato vertė × 100"),
        unit: "pct", dp: 1, tol: 0.3, compute: loan.ltv,
        working: (f) => t(`${n1(f.newLoan)} ÷ ${n1(f.collateral)} × 100 = ${n1(loan.ltv(f))}%.`, `${n1(f.newLoan)} ÷ ${n1(f.collateral)} × 100 = ${n1(loan.ltv(f))} %.`) },
    ],
    findings: [
      { id: "lev", text: t("Pro-forma leverage stays within the bank's 3.5x appetite.", "Prognozuojamas svertas neviršija banko 3,5x ribos."),
        holds: (f) => loan.pfLev(f) <= 3.5, explanation: (f) => t(`${n2(loan.pfLev(f))}x against 3.5x.`, `${n2(loan.pfLev(f))}x, kai riba 3,5x.`) },
      { id: "base", text: t("Without the forecast uplift, the enlarged debt service would not meet the 1.2x minimum.", "Be prognozuojamo padidėjimo padidėjęs skolos aptarnavimas neatitiktų 1,2x minimumo."),
        holds: (f) => loan.baseDscr(f) < 1.2, explanation: (f) => t(`DSCR on today's EBITDA is ${n2(loan.baseDscr(f))}x. The bank is lending against a forecast.`, `DSCR pagal dabartinę EBITDA yra ${n2(loan.baseDscr(f))}x. Bankas skolina remdamasis prognoze.`) },
      { id: "haircut", text: t("The collateral would still cover the loan after a 30% haircut on its value.", "Užstatas padengtų paskolą net sumažinus jo vertę 30 %."),
        holds: (f) => f.collateral * 0.7 >= f.newLoan,
        explanation: (f) => t(`70% of ${n1(f.collateral)} is ${n2(f.collateral * 0.7)} against a ${n1(f.newLoan)} loan. Specialised machinery often sells far below valuation in a forced sale.`, `70 % nuo ${n1(f.collateral)} yra ${n2(f.collateral * 0.7)}, o paskola – ${n1(f.newLoan)}. Specializuota įranga priverstinio pardavimo atveju dažnai parduodama gerokai pigiau.`) },
      { id: "default", text: t("Pro-forma DSCR is below 1.0x, so the company would default immediately.", "Prognozuojamas DSCR mažesnis nei 1,0x, todėl įmonė iškart nevykdytų įsipareigojimų."),
        holds: (f) => loan.pfDscr(f) < 1, explanation: (f) => t(`Pro-forma DSCR is ${n2(loan.pfDscr(f))}x, and even without the uplift it is ${n2(loan.baseDscr(f))}x.`, `Prognozuojamas DSCR yra ${n2(loan.pfDscr(f))}x, o be padidėjimo – ${n2(loan.baseDscr(f))}x.`) },
      { id: "size", text: t("The loan should be sized on the amount requested rather than on cash flow.", "Paskolos dydis turėtų būti nustatomas pagal prašomą sumą, o ne pagal pinigų srautus."),
        holds: () => false, explanation: t("Loans are sized on the borrower's ability to repay from cash flow; collateral is the second way out, not the first.", "Paskolos dydis nustatomas pagal skolininko gebėjimą grąžinti iš pinigų srautų; užstatas – antrasis, o ne pirmasis grąžinimo šaltinis.") },
    ],
    decisionTitle: t("Your credit recommendation", "Jūsų kredito rekomendacija"),
    decisions: [
      { id: "approve", score: 40, label: t("Approve as requested", "Patvirtinti, kaip prašoma"), body: t("€5.0m, standard terms.", "5,0 mln. €, standartinėmis sąlygomis."),
        consequence: t("The figures work only if management's forecast arrives. Approving on standard terms leaves the bank with no early warning and no control if it does not.", "Skaičiai tinka tik jei vadovybės prognozė išsipildys. Patvirtinus standartinėmis sąlygomis bankas neturės nei ankstyvojo perspėjimo, nei kontrolės, jei taip nenutiks.") },
      { id: "conditions", score: 100, label: t("Approve with conditions", "Patvirtinti su sąlygomis"), body: t("Staged drawdown against delivery milestones, pledge of the new line, a 1.2x DSCR covenant and no dividends until the line delivers.", "Etapinis išmokėjimas pagal įgyvendinimo etapus, naujos linijos įkeitimas, 1,2x DSCR kovenantas ir jokių dividendų, kol linija neduos rezultatų."),
        consequence: t("Correct. Leverage and security are acceptable, but repayment depends on a forecast. Conditions let the bank support a long-standing client while protecting itself against the one weakness the figures reveal.", "Teisingai. Svertas ir užtikrinimas priimtini, tačiau grąžinimas priklauso nuo prognozės. Sąlygos leidžia remti ilgametį klientą ir apsisaugoti nuo vienintelės skaičių atskleistos silpnybės.") },
      { id: "reduce", score: 50, label: t("Offer €3.0m only", "Pasiūlyti tik 3,0 mln. €"), body: t("Cut the loan to what today's cash flow supports.", "Sumažinti paskolą iki sumos, kurią palaiko dabartiniai pinigų srautai."),
        consequence: t("This lowers risk but leaves the project unfunded: half a production line earns nothing. Better to fund it fully with controls.", "Tai mažina riziką, tačiau projektas lieka nefinansuotas: pusė gamybos linijos nieko neuždirba. Geriau finansuoti visą su kontrolės priemonėmis.") },
      { id: "decline", score: 20, label: t("Decline", "Atsisakyti"), body: t("Too dependent on a forecast.", "Per daug priklauso nuo prognozės."),
        consequence: t("Leverage, security and the relationship are sound. Declining loses a viable investment and a good client; the forecast risk can be managed with structure.", "Svertas, užtikrinimas ir santykiai patikimi. Atsisakius prarandama gyvybinga investicija ir geras klientas; prognozės riziką galima valdyti sandorio struktūra.") },
    ],
    concepts: [
      { id: "forecast", stems: ["forecast", "uplift", "prognoz", "projection"] },
      { id: "dscr", stems: ["dscr", "debt service", "aptarnav"] },
      { id: "conditions", stems: ["condition", "covenant", "staged", "milestone", "sąlyg", "kovenant", "etap"] },
      { id: "security", stems: ["collateral", "ltv", "pledge", "security", "užstat", "įkeit"] },
      { id: "leverage", stems: ["leverage", "net debt", "svert", "grynoji skola"] },
    ],
  },
};

// ── C · Working capital rescue ──────────────────────────────────────────
const wc = {
  dso: (f: Figures) => (f.receivables / f.revenue) * 365,
  dio: (f: Figures) => (f.inventory / f.cogs) * 365,
  dpo: (f: Figures) => (f.payables / f.cogs) * 365,
  ccc: (f: Figures) => wc.dso(f) + wc.dio(f) - wc.dpo(f),
  release: (f: Figures) => f.inventory - (f.cogs * 75) / 365,
  dsoRelease: (f: Figures) => f.receivables - (f.revenue * 45) / 365,
};

const workingCapital: ChallengeDef<AnalysisContent> = {
  id: "corp-working-capital",
  moduleId: "corp-credit-decision",
  kind: "analysis",
  title: t("Working Capital Rescue", "Apyvartinio kapitalo gelbėjimas"),
  brief: t(
    "Sales are growing but a metal-parts manufacturer keeps running out of cash. Measure its cash conversion cycle, find where the money is stuck and recommend the first fix.",
    "Pardavimai auga, tačiau metalo detalių gamintojui nuolat trūksta pinigų. Apskaičiuokite pinigų konversijos ciklą, nustatykite, kur įstrigę pinigai, ir rekomenduokite pirmą sprendimą.",
  ),
  xp: 150, estimatedMinutes: 15, requiresExplanation: true, rubric,
  content: {
    contextTitle: t("Client", "Klientas"),
    context: [
      [t("Company", "Įmonė"), t("Ferrum Parts UAB (fictional)", "Ferrum Parts UAB (išgalvota)")],
      [t("Business", "Veikla"), t("Machined metal components for agricultural equipment makers", "Mechaniškai apdirbtos metalo detalės žemės ūkio technikos gamintojams")],
      [t("Problem", "Problema"), t("Overdraft fully drawn for three months despite 15% sales growth", "Nepaisant 15 % pardavimų augimo, overdraftas tris mėnesius visiškai išnaudotas")],
      [t("Sector norms", "Sektoriaus normos"), t("Customers pay in about 45 days; inventory turns in about 75 days", "Klientai moka maždaug per 45 d.; atsargos apsiverčia maždaug per 75 d.")],
    ],
    tables: [
      { title: t("Last 12 months and year end", "12 mėn. ir metų pabaiga"), rows: [
        { label: t("Revenue", "Pajamos"), key: "revenue", unit: "eur" },
        { label: t("Cost of goods sold", "Parduotų prekių savikaina"), key: "cogs", unit: "eur" },
        { label: t("Trade receivables", "Prekybos gautinos sumos"), key: "receivables", unit: "eur" },
        { label: t("Inventories", "Atsargos"), key: "inventory", unit: "eur" },
        { label: t("Trade payables", "Prekybos mokėtinos sumos"), key: "payables", unit: "eur" },
      ] },
    ],
    generate: (r) => {
      const revenue = pick(r, 24, 36, 0.1);
      const cogs = round(revenue * pick(r, 0.68, 0.76, 0.01), 1);
      return {
        revenue, cogs,
        receivables: round((revenue * pick(r, 55, 72, 1)) / 365, 2),
        inventory: round((cogs * pick(r, 100, 130, 1)) / 365, 2),
        payables: round((cogs * pick(r, 38, 50, 1)) / 365, 2),
      };
    },
    valid: (f) => wc.dio(f) > wc.dso(f) + 20 && wc.ccc(f) > 100 && wc.release(f) > wc.dsoRelease(f) + 0.3 && wc.dso(f) > 50,
    metrics: [
      { id: "dso", label: t("Days sales outstanding, DSO", "Gautinų sumų apyvartumas, DSO (d.)"), hint: t("Receivables ÷ revenue × 365", "Gautinos sumos ÷ pajamos × 365"),
        unit: "days", dp: 0, tol: 1, compute: wc.dso,
        working: (f) => t(`${n2(f.receivables)} ÷ ${n1(f.revenue)} × 365 = ${n0(wc.dso(f))} days.`, `${n2(f.receivables)} ÷ ${n1(f.revenue)} × 365 = ${n0(wc.dso(f))} d.`) },
      { id: "dio", label: t("Days inventory outstanding, DIO", "Atsargų apyvartumas, DIO (d.)"), hint: t("Inventory ÷ cost of goods sold × 365", "Atsargos ÷ parduotų prekių savikaina × 365"),
        unit: "days", dp: 0, tol: 1, compute: wc.dio,
        working: (f) => t(`${n2(f.inventory)} ÷ ${n1(f.cogs)} × 365 = ${n0(wc.dio(f))} days. Inventory is measured against cost, not sales.`, `${n2(f.inventory)} ÷ ${n1(f.cogs)} × 365 = ${n0(wc.dio(f))} d. Atsargos lyginamos su savikaina, ne su pajamomis.`) },
      { id: "dpo", label: t("Days payables outstanding, DPO", "Mokėtinų sumų apyvartumas, DPO (d.)"), hint: t("Payables ÷ cost of goods sold × 365", "Mokėtinos sumos ÷ parduotų prekių savikaina × 365"),
        unit: "days", dp: 0, tol: 1, compute: wc.dpo,
        working: (f) => t(`${n2(f.payables)} ÷ ${n1(f.cogs)} × 365 = ${n0(wc.dpo(f))} days.`, `${n2(f.payables)} ÷ ${n1(f.cogs)} × 365 = ${n0(wc.dpo(f))} d.`) },
      { id: "ccc", label: t("Cash conversion cycle (days)", "Pinigų konversijos ciklas (d.)"), hint: t("DSO + DIO − DPO", "DSO + DIO − DPO"),
        unit: "days", dp: 0, tol: 2, compute: wc.ccc,
        working: (f) => t(`${n0(wc.dso(f))} + ${n0(wc.dio(f))} − ${n0(wc.dpo(f))} ≈ ${n0(wc.ccc(f))} days between paying suppliers and collecting from customers.`, `${n0(wc.dso(f))} + ${n0(wc.dio(f))} − ${n0(wc.dpo(f))} ≈ ${n0(wc.ccc(f))} d. nuo atsiskaitymo su tiekėjais iki pinigų gavimo iš klientų.`) },
      { id: "release", label: t("Cash released if DIO falls to 75 days (€m)", "Atsilaisvinę pinigai, jei DIO sumažėtų iki 75 d. (mln. €)"), hint: t("Inventory − cost of goods sold × 75 ÷ 365", "Atsargos − savikaina × 75 ÷ 365"),
        unit: "eur", dp: 2, tol: 0.05, compute: wc.release,
        working: (f) => t(`${n2(f.inventory)} − ${n1(f.cogs)} × 75 ÷ 365 = €${n2(wc.release(f))}m. For comparison, cutting DSO to 45 days would release €${n2(wc.dsoRelease(f))}m.`, `${n2(f.inventory)} − ${n1(f.cogs)} × 75 ÷ 365 = ${n2(wc.release(f))} mln. €. Palyginimui: sumažinus DSO iki 45 d. atsilaisvintų ${n2(wc.dsoRelease(f))} mln. €.`) },
    ],
    findings: [
      { id: "inv", text: t("Inventory is the largest component of the cash conversion cycle.", "Atsargos – didžiausia pinigų konversijos ciklo dalis."),
        holds: (f) => wc.dio(f) > wc.dso(f) && wc.dio(f) > wc.dpo(f), explanation: (f) => t(`DIO ${n0(wc.dio(f))} days against DSO ${n0(wc.dso(f))}.`, `DIO ${n0(wc.dio(f))} d., DSO ${n0(wc.dso(f))} d.`) },
      { id: "dso", text: t("Customers pay later than the 45-day sector norm.", "Klientai moka vėliau nei 45 d. sektoriaus norma."),
        holds: (f) => wc.dso(f) > 45, explanation: (f) => t(`DSO is ${n0(wc.dso(f))} days.`, `DSO yra ${n0(wc.dso(f))} d.`) },
      { id: "ccc", text: t("The cash conversion cycle exceeds 100 days.", "Pinigų konversijos ciklas viršija 100 d."),
        holds: (f) => wc.ccc(f) > 100, explanation: (f) => t(`It is about ${n0(wc.ccc(f))} days.`, `Jis yra apie ${n0(wc.ccc(f))} d.`) },
      { id: "payfast", text: t("Paying suppliers faster would release cash.", "Greitesnis atsiskaitymas su tiekėjais atlaisvintų pinigų."),
        holds: () => false, explanation: t("Paying suppliers faster lowers DPO and lengthens the cycle, consuming cash.", "Greitesnis mokėjimas tiekėjams mažina DPO ir ilgina ciklą – pinigų reikia daugiau.") },
      { id: "growth", text: t("Faster sales growth will solve the cash shortfall on its own.", "Spartesnis pardavimų augimas savaime išspręs pinigų trūkumą."),
        holds: () => false, explanation: t("With a long cycle, every extra euro of sales ties up more working capital first. Growth makes the shortfall worse until the cycle shortens.", "Esant ilgam ciklui, kiekvienas papildomas pardavimų euras pirmiausia įšaldo daugiau apyvartinio kapitalo. Augimas didina trūkumą, kol ciklas nesutrumpėja.") },
    ],
    decisionTitle: t("First fix to recommend", "Pirmas rekomenduojamas sprendimas"),
    decisions: [
      { id: "inventory", score: 100, label: t("Inventory programme", "Atsargų mažinimo programa"), body: t("Review safety stock, cut slow-moving items, build closer to order.", "Peržiūrėti saugos atsargas, atsisakyti lėtai judančių prekių, gaminti pagal užsakymus."),
        consequence: t("Correct. Inventory is the biggest driver and the largest cash release. It is also within the company's own control.", "Teisingai. Atsargos – didžiausias veiksnys ir didžiausias atsilaisvinančių pinigų šaltinis. Be to, tai įmonės pačios kontroliuojama sritis.") },
      { id: "collections", score: 60, label: t("Tighten collections", "Griežtinti skolų išieškojimą"), body: t("Invoice faster, enforce terms, consider factoring.", "Greičiau išrašyti sąskaitas, laikytis terminų, svarstyti faktoringą."),
        consequence: t("Worth doing, and DSO is above the norm, but it releases less cash than the inventory lever.", "Verta daryti, DSO viršija normą, tačiau tai atlaisvina mažiau pinigų nei atsargų mažinimas.") },
      { id: "stretch", score: 10, label: t("Stretch suppliers to 90 days", "Atidėti mokėjimus tiekėjams iki 90 d."), body: t("Pay suppliers later.", "Mokėti tiekėjams vėliau."),
        consequence: t("Forcing suppliers to wait shifts the problem onto them, risks supply and price increases, and is not sustainable.", "Priverstinis tiekėjų laukimas perkelia problemą jiems, kelia tiekimo ir kainų didėjimo riziką ir nėra tvarus sprendimas.") },
      { id: "overdraft", score: 20, label: t("Increase the overdraft", "Padidinti overdraftą"), body: t("Fund the gap with more bank debt.", "Trūkumą padengti papildoma banko skola."),
        consequence: t("This finances the symptom, not the cause. Without a shorter cycle the larger overdraft will fill up too.", "Tai finansuoja simptomą, ne priežastį. Nesutrumpinus ciklo, ir didesnis overdraftas bus išnaudotas.") },
    ],
    concepts: [
      { id: "dio", stems: ["dio", "inventor", "stock", "atsarg"] },
      { id: "ccc", stems: ["cash conversion", "ccc", "cycle", "konversij", "cikl"] },
      { id: "dso", stems: ["dso", "receivable", "collect", "gautin", "išieško"] },
      { id: "supplier", stems: ["supplier", "dpo", "payable", "tiekėj", "mokėtin"] },
      { id: "release", stems: ["release", "free up", "cash", "atlaisv", "pinig"] },
    ],
  },
};

export const corporateModule: ModuleDef = {
  id: "corp-credit-decision",
  specialisation: "corporate",
  code: "04",
  title: t("Credit Decision Challenge", "Kredito sprendimų iššūkis"),
  summary: t(
    "Diagnose a borrower from its ratios, decide on a €5m investment loan and rescue a manufacturer whose cash is trapped in working capital.",
    "Įvertinkite skolininką pagal rodiklius, priimkite sprendimą dėl 5 mln. € investicinės paskolos ir išgelbėkite gamintoją, kurio pinigai įstrigo apyvartiniame kapitale.",
  ),
  status: "available",
  learning: [
    { title: t("Ratios answer questions, not decisions", "Rodikliai atsako į klausimus, o ne priima sprendimus"),
      body: t("Each ratio asks one question: can the company pay its short-term bills (liquidity), how much debt does it carry for what it earns (leverage), and can its cash flow meet repayments (debt service coverage)? Read them together and against the bank's appetite; no single ratio decides a credit.", "Kiekvienas rodiklis atsako į vieną klausimą: ar įmonė gali sumokėti trumpalaikes sąskaitas (likvidumas), kiek skolos tenka uždarbiui (svertas) ir ar pinigų srautai padengia įmokas (skolos aptarnavimas)? Vertinkite juos kartu ir pagal banko rizikos ribas; joks pavienis rodiklis nelemia sprendimo.") },
    { title: t("Cash flow first, collateral second", "Pirmiausia pinigų srautai, tik po to užstatas"),
      body: t("A loan is repaid from cash flow. Collateral is the second way out, and specialised assets often sell far below their valuation. Always test repayment without the borrower's most optimistic assumptions.", "Paskola grąžinama iš pinigų srautų. Užstatas – antrasis kelias, o specializuotas turtas dažnai parduodamas gerokai pigiau nei įvertintas. Visada tikrinkite grąžinimą be optimistiškiausių skolininko prielaidų.") },
    { title: t("Structure turns 'maybe' into 'yes'", "Struktūra paverčia „galbūt“ į „taip“"),
      body: t("When a deal is sound but has one weakness, conditions can address it: staged drawdowns, covenants, security, or limits on dividends. Good credit work finds the structure that lets the bank say yes safely.", "Kai sandoris patikimas, bet turi vieną silpnybę, ją galima valdyti sąlygomis: etapiniu išmokėjimu, kovenantais, užtikrinimo priemonėmis ar dividendų ribojimu. Geras kredito darbas randa struktūrą, leidžiančią bankui saugiai pasakyti „taip“.") },
    { title: t("Profit is not cash", "Pelnas nėra pinigai"),
      body: t("The cash conversion cycle (DSO + DIO − DPO) measures how long money is tied up between paying suppliers and collecting from customers. A growing company with a long cycle can be profitable and still run out of cash.", "Pinigų konversijos ciklas (DSO + DIO − DPO) rodo, kiek laiko pinigai įšaldyti nuo atsiskaitymo su tiekėjais iki pinigų gavimo iš klientų. Auganti įmonė, turinti ilgą ciklą, gali būti pelninga, bet vis tiek likti be pinigų.") },
  ],
  challenges: [ratios as ChallengeDef, fiveMillion as ChallengeDef, workingCapital as ChallengeDef],
};
