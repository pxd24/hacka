import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getDb, getFallbackReason, initRepository, repository } from "../data";
import { useAccount } from "./account";
import { demoEmployeeIdByBank } from "../data/local/seed";
import type { Bank, LocalizedText, SpecialisationId } from "../data/types";

const BANK_KEY = "app.demo.bankId";
const STUDIO_KEY = (bankId: string) => `app.studio.${bankId}`;

/** Bank-level settings edited in the Configuration Studio. Demo: stored in this browser. */
export interface BankConfig {
  displayName: string;
  primaryColor: string;
  accentColor: string;
  enabledSpecialisations: SpecialisationId[];
  /** Score at which a challenge counts as passed. */
  passMark: number;
  welcome: LocalizedText;
}

export const defaultConfig = (b: Bank): BankConfig => ({
  displayName: b.name, primaryColor: b.primaryColor, accentColor: b.accentColor,
  enabledSpecialisations: [...b.enabledSpecialisations], passMark: 70,
  welcome: { en: "", lt: "" },
});

/** Client companies keep their settings in the database. */
const configFromBank = (b: Bank): BankConfig => ({
  ...defaultConfig(b), passMark: b.passMark ?? 70, welcome: { en: b.welcome?.en ?? "", lt: b.welcome?.lt ?? "" },
});

function loadConfig(b: Bank): BankConfig {
  try {
    const raw = localStorage.getItem(STUDIO_KEY(b.id));
    return raw ? { ...defaultConfig(b), ...(JSON.parse(raw) as Partial<BankConfig>) } : defaultConfig(b);
  } catch { return defaultConfig(b); }
}

interface DemoValue {
  banks: Bank[];
  /** Only set once the data layer has switched its tenant to this bank. Studio overrides applied. */
  bank: Bank | null;
  /** The bank as seeded, before Studio overrides. */
  baseBank: Bank | null;
  config: BankConfig | null;
  saveConfig: (c: BankConfig) => Promise<void>;
  /** True in the shared demo; false inside a client company. */
  isDemo: boolean;
  resetConfig: () => void;
  setBankId: (id: string) => void;
  /** The employee the demo is signed in as for the current bank. */
  employeeId: string | null;
  dataMode: "demo" | "supabase";
  /** Why Supabase is configured but not in use, if it is. */
  fallbackReason: string | null;
  loading: boolean;
  error: string | null;
}

const DemoContext = createContext<DemoValue | null>(null);

/**
 * The workspace: in the demo, a shared fictional bank the visitor can switch;
 * for a client, the member's own company. Re-brands the UI with its colours.
 */
export function DemoProvider({ children }: { children: ReactNode }) {
  const { account } = useAccount();
  const client = account.kind === "member" ? account : null;
  const [banks, setBanks] = useState<Bank[]>([]);
  const [baseBank, setBank] = useState<Bank | null>(null);
  const [config, setConfig] = useState<BankConfig | null>(null);
  useEffect(() => { setConfig(baseBank ? (client ? configFromBank(baseBank) : loadConfig(baseBank)) : null); }, [baseBank, client]);
  const bank = useMemo<Bank | null>(() => baseBank && config ? {
    ...baseBank, name: config.displayName || baseBank.name, primaryColor: config.primaryColor, accentColor: config.accentColor,
    enabledSpecialisations: config.enabledSpecialisations,
  } : null, [baseBank, config]);

  const saveConfig = useCallback(async (c: BankConfig) => {
    if (!baseBank) return;
    if (client) {
      const db = getDb()!;
      const { error } = await db.rpc("update_company_settings", {
        p_bank: baseBank.id, p_name: c.displayName, p_primary: c.primaryColor, p_accent: c.accentColor,
        p_enabled: c.enabledSpecialisations, p_pass: c.passMark, p_welcome: c.welcome,
      });
      if (error) throw new Error(error.message);
      const fresh = await repository.getBank(baseBank.id);
      if (fresh) setBank(fresh);
      return;
    }
    localStorage.setItem(STUDIO_KEY(baseBank.id), JSON.stringify(c));
    setConfig(c);
  }, [baseBank, client]);
  const resetConfig = useCallback(() => {
    if (!baseBank || client) return;
    localStorage.removeItem(STUDIO_KEY(baseBank.id));
    setConfig(defaultConfig(baseBank));
  }, [baseBank, client]);
  const [ready, setReady] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activate = useCallback(async (list: Bank[], id: string | null) => {
    const next = list.find((b) => b.id === id) ?? list[0] ?? null;
    if (!next) return;
    await repository.selectBank(next.id); // tenant switch must finish before reads
    localStorage.setItem(BANK_KEY, next.id);
    setBank(next);
  }, []);

  const clientBankId = client?.bankId ?? null;
  useEffect(() => {
    setLoading(true); setError(null); setBank(null);
    (async () => {
      if (clientBankId) {
        await initRepository("client");
        setReady(true);
        const own = await repository.getBank(clientBankId);
        if (!own) throw new Error("your company could not be loaded");
        setBanks([own]);
        setBank(own);
        return;
      }
      await initRepository("demo");
      setReady(true);
      const list = (await repository.listBanks()).filter((b) => b.isDemo !== false);
      setBanks(list);
      await activate(list, localStorage.getItem(BANK_KEY));
    })()
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  }, [activate, clientBankId]);

  const setBankId = useCallback((id: string) => {
    if (clientBankId) return;
    activate(banks, id).catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [activate, banks, clientBankId]);

  useEffect(() => {
    if (!bank) return;
    const root = document.documentElement.style;
    root.setProperty("--color-bank", bank.primaryColor);
    root.setProperty("--color-bank-accent", bank.accentColor);
    return () => { root.removeProperty("--color-bank"); root.removeProperty("--color-bank-accent"); };
  }, [bank]);

  const value = useMemo<DemoValue>(() => ({
    banks, bank, baseBank, config, saveConfig, resetConfig, setBankId,
    isDemo: !client,
    employeeId: client ? client.employeeId : bank ? demoEmployeeIdByBank[bank.id] ?? null : null,
    dataMode: repository.mode,
    fallbackReason: ready ? getFallbackReason() : null,
    loading, error,
  }), [banks, bank, baseBank, config, saveConfig, resetConfig, setBankId, client, ready, loading, error]);

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used inside DemoProvider");
  return ctx;
}
