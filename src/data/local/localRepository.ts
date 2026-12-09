import type { DataRepository } from "../repository";
import type { Attempt } from "../types";
import { seedBanks, seedDepartments, seedEmployees } from "./seed";

/** Minimal storage interface so tests can run without a browser. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const ATTEMPTS_KEY = "app.demo.attempts.v1";

export function createMemoryStore(): KeyValueStore {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
}

/**
 * Demo backend: seeded data in memory plus attempts in localStorage.
 * Every tenant-scoped query filters by bankId, mirroring the RLS policies.
 */
export function createLocalRepository(store: KeyValueStore): DataRepository {
  const readAttempts = (): Attempt[] => {
    try {
      const raw = store.getItem(ATTEMPTS_KEY);
      return raw ? (JSON.parse(raw) as Attempt[]) : [];
    } catch {
      return []; // corrupted storage should never break the app
    }
  };

  return {
    mode: "demo",
    async listBanks() { return seedBanks; },
    async selectBank() { /* demo backend filters by bankId on every call */ },
    async getBank(bankId) { return seedBanks.find((b) => b.id === bankId) ?? null; },
    async listDepartments(bankId) { return seedDepartments.filter((d) => d.bankId === bankId); },
    async listEmployees(bankId) { return seedEmployees.filter((e) => e.bankId === bankId); },
    async getEmployee(bankId, employeeId) {
      return seedEmployees.find((e) => e.bankId === bankId && e.id === employeeId) ?? null;
    },
    async listAttempts(bankId, employeeId) {
      return readAttempts().filter((a) => a.bankId === bankId && (!employeeId || a.employeeId === employeeId));
    },
    async saveAttempt(attempt) {
      const employee = seedEmployees.find((e) => e.id === attempt.employeeId);
      if (!employee || employee.bankId !== attempt.bankId) {
        throw new Error("Attempt rejected: employee does not belong to this bank.");
      }
      store.setItem(ATTEMPTS_KEY, JSON.stringify([...readAttempts(), attempt]));
    },
    async leaderboard(bankId) {
      const best = new Map<string, number>();
      for (const a of readAttempts().filter((x) => x.bankId === bankId)) {
        const k = `${a.employeeId}|${a.challengeId}`;
        best.set(k, Math.max(best.get(k) ?? 0, a.xpAwarded));
      }
      return seedEmployees.filter((e) => e.bankId === bankId).map((e) => ({
        employeeId: e.id,
        xp: [...best.entries()].filter(([k]) => k.startsWith(`${e.id}|`)).reduce((s, [, v]) => s + v, 0),
      }));
    },
    async resetDemo() { store.removeItem(ATTEMPTS_KEY); },
  };
}
