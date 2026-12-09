import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { DataRepository } from "./repository";
import { createLocalRepository } from "./local/localRepository";
import { createSupabaseRepository } from "./supabase/supabaseRepository";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

let client: SupabaseClient | null = null;
/** The one Supabase client (anon key only), or null when not configured. */
export function getDb(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  client ??= createClient(url, anonKey);
  return client;
}
export const hostedAccountsAvailable = () => getDb() !== null;

const local = createLocalRepository(window.localStorage);
let active: DataRepository = local;
let fallbackReason: string | null = null;

/** Probe the schema; refresh or replace a stale session first. */
async function probe(db: SupabaseClient, anonymous: boolean) {
  let res = await db.from("banks").select("id").limit(1);
  if (res.error && /jwt|token/i.test(res.error.message)) {
    const { error } = await db.auth.refreshSession();
    if (error) {
      await db.auth.signOut({ scope: "local" });
      if (!anonymous) throw new Error("your session has expired, please sign in again");
      const s = await db.auth.signInAnonymously();
      if (s.error) throw new Error(`anonymous sign-in failed: ${s.error.message}`);
    }
    res = await db.from("banks").select("id").limit(1);
  }
  if (res.error) throw new Error(`database not ready: ${res.error.message}`);
}

/**
 * Picks the backend for the workspace. Demo: signs the visitor in
 * anonymously; on any failure the seeded local demo is used instead, so the
 * demo never breaks. Client accounts: the signed-in session must already
 * exist, and there is no fallback.
 */
export async function initRepository(mode: "demo" | "client"): Promise<void> {
  const db = getDb();
  fallbackReason = null;
  if (!db) {
    if (mode === "client") throw new Error("client accounts need the hosted database");
    active = local;
    return;
  }
  try {
    const { data } = await db.auth.getSession();
    if (mode === "demo" && !data.session) {
      const { error } = await db.auth.signInAnonymously();
      if (error) throw new Error(`anonymous sign-in failed: ${error.message}`);
    }
    if (mode === "client" && !data.session) throw new Error("not signed in");
    await probe(db, mode === "demo");
    active = createSupabaseRepository(db);
  } catch (e) {
    if (mode === "client") throw e;
    active = local;
    fallbackReason = e instanceof Error ? e.message : String(e);
    console.warn(`Supabase unavailable, using demo data. Reason: ${fallbackReason}`);
  }
}

export const getFallbackReason = () => fallbackReason;

/** Stable handle the UI imports; delegates to whichever backend is active. */
export const repository: DataRepository = {
  get mode() { return active.mode; },
  listBanks: () => active.listBanks(),
  selectBank: (id) => active.selectBank(id),
  getBank: (id) => active.getBank(id),
  listDepartments: (id) => active.listDepartments(id),
  listEmployees: (id) => active.listEmployees(id),
  getEmployee: (b, e) => active.getEmployee(b, e),
  listAttempts: (b, e) => active.listAttempts(b, e),
  saveAttempt: (a) => active.saveAttempt(a),
  leaderboard: (b) => active.leaderboard(b),
  resetDemo: () => active.resetDemo(),
};

export type { DataRepository } from "./repository";
