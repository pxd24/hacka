import type { Bank, Department, Employee } from "../types";

// Seeded demo data. All banks and people are fictional.
// supabase/seed.sql mirrors these rows so both backends show the same demo.

export const seedBanks: Bank[] = [
  {
    id: "bank-aurora",
    name: "Aurora Valley Bank",
    shortName: "Aurora",
    primaryColor: "#0f3d91",
    accentColor: "#2fa4a0",
    terminology: { customer: { en: "customer", lt: "klientas" } },
    enabledSpecialisations: ["investment", "risk", "retail", "corporate"],
  },
  {
    id: "bank-kestrel",
    name: "Kestrel & Linden Bank",
    shortName: "Kestrel",
    primaryColor: "#5b2a86",
    accentColor: "#d08c2b",
    terminology: { customer: { en: "client", lt: "klientas" } },
    enabledSpecialisations: ["investment", "risk", "retail", "corporate"],
  },
];

export const seedDepartments: Department[] = [
  { id: "aur-ib", bankId: "bank-aurora", specialisation: "investment", name: { en: "Investment Analysis", lt: "Investicijų analizė" } },
  { id: "aur-rc", bankId: "bank-aurora", specialisation: "risk", name: { en: "Risk & Compliance", lt: "Rizika ir atitiktis" } },
  { id: "aur-rb", bankId: "bank-aurora", specialisation: "retail", name: { en: "Retail Banking", lt: "Mažmeninė bankininkystė" } },
  { id: "aur-cb", bankId: "bank-aurora", specialisation: "corporate", name: { en: "Corporate Credit", lt: "Verslo kreditavimas" } },
  { id: "kes-wm", bankId: "bank-kestrel", specialisation: "investment", name: { en: "Wealth & Markets", lt: "Turtas ir rinkos" } },
  { id: "kes-fc", bankId: "bank-kestrel", specialisation: "risk", name: { en: "Financial Crime", lt: "Finansiniai nusikaltimai" } },
  { id: "kes-br", bankId: "bank-kestrel", specialisation: "retail", name: { en: "Branch Network", lt: "Skyrių tinklas" } },
  { id: "kes-bl", bankId: "bank-kestrel", specialisation: "corporate", name: { en: "Business Lending", lt: "Verslo paskolos" } },
];

const t = (en: string, lt: string) => ({ en, lt });

export const seedEmployees: Employee[] = [
  // Aurora Valley Bank
  { id: "emp-aur-01", bankId: "bank-aurora", departmentId: "aur-rc", fullName: "Ugnė Petrauskaitė", title: t("Junior Compliance Analyst", "Jaunesnioji atitikties analitikė"), role: "employee", joinedOn: "2026-03-02" },
  { id: "emp-aur-02", bankId: "bank-aurora", departmentId: "aur-ib", fullName: "Mantas Jonaitis", title: t("Junior Investment Analyst", "Jaunesnysis investicijų analitikas"), role: "employee", joinedOn: "2025-09-15" },
  { id: "emp-aur-03", bankId: "bank-aurora", departmentId: "aur-rb", fullName: "Gabija Vaitkutė", title: t("Customer Advisor", "Klientų konsultantė"), role: "employee", joinedOn: "2026-01-12" },
  { id: "emp-aur-04", bankId: "bank-aurora", departmentId: "aur-cb", fullName: "Rokas Kazlauskas", title: t("Credit Analyst", "Kredito analitikas"), role: "employee", joinedOn: "2025-06-30" },
  { id: "emp-aur-05", bankId: "bank-aurora", departmentId: "aur-rc", fullName: "Eglė Žukauskienė", title: t("Head of Compliance Training", "Atitikties mokymų vadovė"), role: "manager", joinedOn: "2019-04-01" },
  // Kestrel & Linden Bank
  { id: "emp-kes-01", bankId: "bank-kestrel", departmentId: "kes-fc", fullName: "Amelia Hart", title: t("Financial Crime Associate", "Finansinių nusikaltimų specialistė"), role: "employee", joinedOn: "2026-02-09" },
  { id: "emp-kes-02", bankId: "bank-kestrel", departmentId: "kes-wm", fullName: "Daniel Okafor", title: t("Markets Graduate", "Rinkų stažuotojas"), role: "employee", joinedOn: "2025-10-06" },
  { id: "emp-kes-03", bankId: "bank-kestrel", departmentId: "kes-br", fullName: "Sofia Lindqvist", title: t("Branch Advisor", "Skyriaus konsultantė"), role: "employee", joinedOn: "2026-05-19" },
  { id: "emp-kes-04", bankId: "bank-kestrel", departmentId: "kes-bl", fullName: "Tomasz Nowak", title: t("Junior Relationship Manager", "Jaunesnysis klientų vadybininkas"), role: "employee", joinedOn: "2025-08-25" },
  { id: "emp-kes-05", bankId: "bank-kestrel", departmentId: "kes-bl", fullName: "Helen Brooks", title: t("Learning & Development Lead", "Mokymų ir ugdymo vadovė"), role: "manager", joinedOn: "2018-11-12" },
];

/** The employee each bank's demo logs in as. */
export const demoEmployeeIdByBank: Record<string, string> = {
  "bank-aurora": "emp-aur-01",
  "bank-kestrel": "emp-kes-01",
};
