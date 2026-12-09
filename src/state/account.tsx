import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { getDb } from "../data";

// Who is using the site: a visitor, a demo user, a company member or the
// platform owner. Roles come from the database (whoami), never from the URL.

export type MemberRole = "employee" | "manager" | "admin";
export type Account =
  | { kind: "visitor" }
  | { kind: "leaving" }  // signing out, before the reload
  | { kind: "demo" }
  | { kind: "pending"; email: string }  // signed in, not yet in a company
  | { kind: "member"; email: string; bankId: string; employeeId: string; role: MemberRole; isOwner: boolean }
  | { kind: "owner"; email: string };

const DEMO_FLAG = "argent.demo";
const PENDING_CODE = "invite_code";

interface AccountValue {
  account: Account;
  loading: boolean;
  isManager: boolean;
  signIn(email: string, password: string): Promise<void>;
  /** Creates the login and redeems the invite. Returns "check-email" when confirmation is required. */
  signUp(email: string, password: string, code: string, fullName: string): Promise<"ready" | "check-email">;
  redeem(code: string, fullName?: string): Promise<void>;
  requestPasswordReset(email: string): Promise<void>;
  setNewPassword(password: string): Promise<void>;
  startDemo(): Promise<void>;
  signOut(): Promise<void>;
  refresh(): Promise<void>;
}

const Ctx = createContext<AccountValue | null>(null);

interface WhoAmI { is_owner: boolean; is_anonymous: boolean; bank_id: string | null; employee_id: string | null; role: MemberRole | null; is_demo_bank: boolean }

const friendly = (m: string) =>
  /invalid login credentials/i.test(m) ? "Wrong email or password."
  : /email not confirmed/i.test(m) ? "Please confirm your email first: open the link we sent you."
  : /already registered/i.test(m) ? "An account with this email already exists. Sign in instead, then enter your invite code."
  : m.replace(/^.*?: /, "");

export function AccountProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account>({ kind: "visitor" });
  const [loading, setLoading] = useState(true);

  const resolve = useCallback(async (session: Session | null): Promise<Account> => {
    const db = getDb();
    if (!db || !session) return localStorage.getItem(DEMO_FLAG) ? { kind: "demo" } : { kind: "visitor" };
    if (session.user.is_anonymous) return localStorage.getItem(DEMO_FLAG) ? { kind: "demo" } : { kind: "visitor" };
    const email = session.user.email ?? "";
    const who = async () => {
      const { data, error } = await db.rpc("whoami");
      if (error) throw new Error(error.message);
      return data as WhoAmI;
    };
    let me = await who();
    // Finish an invite that was entered at sign-up (possibly before the email was confirmed).
    const pending = session.user.user_metadata?.[PENDING_CODE] as string | undefined;
    if (pending && (!me.bank_id || me.is_demo_bank)) {
      const r = await db.rpc("redeem_invite", { p_code: pending, p_full_name: session.user.user_metadata?.full_name ?? null });
      await db.auth.updateUser({ data: { [PENDING_CODE]: null } });
      if (!r.error) me = await who();
    }
    if (me.bank_id && !me.is_demo_bank && me.employee_id && me.role) {
      return { kind: "member", email, bankId: me.bank_id, employeeId: me.employee_id, role: me.role, isOwner: me.is_owner };
    }
    if (me.is_owner) return { kind: "owner", email };
    return { kind: "pending", email };
  }, []);

  const refresh = useCallback(async () => {
    const db = getDb();
    const session = db ? (await db.auth.getSession()).data.session : null;
    setAccount(await resolve(session));
  }, [resolve]);

  useEffect(() => {
    refresh().catch(() => setAccount({ kind: "visitor" })).finally(() => setLoading(false));
    const db = getDb();
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setAccount((a) => a.kind === "leaving" ? a : localStorage.getItem(DEMO_FLAG) ? { kind: "demo" } : { kind: "visitor" });
    });
    return () => data.subscription.unsubscribe();
  }, [refresh]);

  const need = () => {
    const db = getDb();
    if (!db) throw new Error("Client accounts are not available in this offline build. Try the demo instead.");
    return db;
  };

  const signIn = useCallback(async (email: string, password: string) => {
    const db = need();
    localStorage.removeItem(DEMO_FLAG);
    const { data, error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(friendly(error.message));
    setAccount(await resolve(data.session));
  }, [resolve]);

  const redeem = useCallback(async (code: string, fullName?: string) => {
    const db = need();
    const { error } = await db.rpc("redeem_invite", { p_code: code.trim().toUpperCase(), p_full_name: fullName ?? null });
    if (error) throw new Error(friendly(error.message));
    await refresh();
  }, [refresh]);

  const signUp = useCallback(async (email: string, password: string, code: string, fullName: string) => {
    const db = need();
    localStorage.removeItem(DEMO_FLAG);
    const current = (await db.auth.getSession()).data.session;
    if (current?.user.is_anonymous) await db.auth.signOut({ scope: "local" });
    const { data, error } = await db.auth.signUp({
      email: email.trim(), password,
      options: { emailRedirectTo: `${location.origin}/login`, data: { [PENDING_CODE]: code.trim().toUpperCase(), full_name: fullName.trim() } },
    });
    if (error) throw new Error(friendly(error.message));
    if (!data.session) return "check-email";
    setAccount(await resolve(data.session));
    return "ready";
  }, [resolve]);

  const requestPasswordReset = useCallback(async (email: string) => {
    const { error } = await need().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${location.origin}/reset-password` });
    if (error) throw new Error(friendly(error.message));
  }, []);

  const setNewPassword = useCallback(async (password: string) => {
    const { error } = await need().auth.updateUser({ password });
    if (error) throw new Error(friendly(error.message));
    await refresh();
  }, [refresh]);

  const startDemo = useCallback(async () => {
    const db = getDb();
    if (db) {
      const s = (await db.auth.getSession()).data.session;
      if (s && !s.user.is_anonymous) await db.auth.signOut({ scope: "local" }); // the demo never runs inside a client account
    }
    localStorage.setItem(DEMO_FLAG, "1");
    setAccount({ kind: "demo" });
  }, []);

  const signOut = useCallback(async () => {
    setAccount({ kind: "leaving" });
    localStorage.removeItem(DEMO_FLAG);
    const db = getDb();
    if (db) await db.auth.signOut({ scope: "local" });
  }, []);

  const value = useMemo<AccountValue>(() => ({
    account, loading,
    isManager: account.kind === "demo" || (account.kind === "member" && account.role !== "employee"),
    signIn, signUp, redeem, requestPasswordReset, setNewPassword, startDemo, signOut, refresh,
  }), [account, loading, signIn, signUp, redeem, requestPasswordReset, setNewPassword, startDemo, signOut, refresh]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): AccountValue {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAccount must be used inside AccountProvider");
  return c;
}

/** Where a signed-in person lands. */
export function homeFor(a: Account): string {
  switch (a.kind) {
    case "owner": return "/owner";
    case "member": return "/app";
    case "demo": return "/app";
    case "pending": return "/join";
    default: return "/login";
  }
}
