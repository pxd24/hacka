import { getDb } from ".";

// Account administration. Every call is checked in the database
// (see supabase/migrations/20261210000000_accounts.sql); the UI only hides
// what a role cannot do.

export interface Company {
  id: string; name: string; shortName: string; primaryColor: string; accentColor: string; isDemo: boolean;
  /** Employee accounts, and manager accounts: each limit covers members plus open invites of that role. */
  seats: Record<SeatRole, SeatCount>; createdAt: string;
}
export type SeatRole = "employee" | "manager";
export interface SeatCount { limit: number; members: number; openInvites: number }
export const seatsInUse = (c: SeatCount) => c.members + c.openInvites;
export interface Invite {
  code: string; bankId: string | null; role: "employee" | "manager" | "owner"; departmentId: string | null;
  fullName: string | null; email: string | null; createdAt: string; expiresAt: string; usedAt: string | null; revoked: boolean;
}
export interface AccessRequest { id: string; company: string; contactName: string; email: string; teamSize: number | null; message: string | null; createdAt: string }

function db() {
  const d = getDb();
  if (!d) throw new Error("Client accounts need the hosted database.");
  return d;
}
const clean = (m: string) => m.replace(/^.*?exception:?\s*/i, "");
async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await db().rpc(fn, args);
  if (error) throw new Error(clean(error.message));
  return data as T;
}

export const inviteLink = (code: string) => `${location.origin}/join?code=${encodeURIComponent(code)}`;

export async function listCompanies(): Promise<Company[]> {
  const rows = await rpc<{ id: string; name: string; short_name: string; primary_color: string; accent_color: string; is_demo: boolean; seat_limit: number; manager_seat_limit: number;
    employees: number; managers: number; open_employee_invites: number; open_manager_invites: number; created_at: string }[]>("owner_list_companies");
  return rows.map((r) => ({
    id: r.id, name: r.name, shortName: r.short_name, primaryColor: r.primary_color, accentColor: r.accent_color, isDemo: r.is_demo, createdAt: r.created_at,
    seats: {
      employee: { limit: r.seat_limit, members: r.employees, openInvites: r.open_employee_invites },
      manager: { limit: r.manager_seat_limit, members: r.managers, openInvites: r.open_manager_invites },
    },
  }));
}

export const createCompany = (name: string, shortName: string, primary: string, accent: string, employeeSeats: number, managerSeats: number) =>
  rpc<string>("owner_create_company", { p_name: name, p_short: shortName, p_primary: primary, p_accent: accent, p_seats: employeeSeats, p_manager_seats: managerSeats });

export interface BankEdit { name: string; shortName: string; primaryColor: string; accentColor: string; employeeSeats: number; managerSeats: number }
/** Owner only. Seat limits are ignored for demo banks. */
export const updateBank = (bankId: string, e: BankEdit) =>
  rpc<void>("owner_update_bank", { p_bank: bankId, p_name: e.name, p_short: e.shortName, p_primary: e.primaryColor, p_accent: e.accentColor, p_seats: e.employeeSeats, p_manager_seats: e.managerSeats });

export const createInvite = (bankId: string, role: "employee" | "manager", opts: { departmentId?: string; fullName?: string; title?: string; email?: string } = {}) =>
  rpc<string>("create_invite", { p_bank: bankId, p_role: role, p_department: opts.departmentId || null, p_full_name: opts.fullName || null, p_title: opts.title || null, p_email: opts.email || null });

export const revokeInvite = (code: string) => rpc<void>("revoke_invite", { p_code: code });
export const removeMember = (employeeId: string) => rpc<void>("remove_member", { p_employee: employeeId });

export async function listInvites(bankId?: string): Promise<Invite[]> {
  let q = db().from("invites").select("*").order("created_at", { ascending: false });
  if (bankId) q = q.eq("bank_id", bankId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data as Record<string, unknown>[]).map((r) => ({
    code: r.code as string, bankId: r.bank_id as string | null, role: r.role as Invite["role"], departmentId: r.department_id as string | null,
    fullName: r.full_name as string | null, email: r.email as string | null, createdAt: r.created_at as string, expiresAt: r.expires_at as string,
    usedAt: r.used_at as string | null, revoked: r.revoked as boolean,
  }));
}

export const inviteStatus = (i: Invite): "open" | "used" | "revoked" | "expired" =>
  i.usedAt ? "used" : i.revoked ? "revoked" : new Date(i.expiresAt) <= new Date() ? "expired" : "open";

export async function getSeatLimits(bankId: string): Promise<Record<SeatRole, number>> {
  const { data, error } = await db().from("banks").select("seat_limit, manager_seat_limit").eq("id", bankId).single();
  if (error) throw new Error(error.message);
  const r = data as { seat_limit: number; manager_seat_limit: number };
  return { employee: r.seat_limit, manager: r.manager_seat_limit };
}

export async function peekInvite(code: string): Promise<{ company: string; role: string; fullName: string | null; valid: boolean } | null> {
  const rows = await rpc<{ company: string; role: string; full_name: string | null; valid: boolean }[]>("peek_invite", { p_code: code });
  const r = rows[0];
  return r ? { company: r.company, role: r.role, fullName: r.full_name, valid: r.valid } : null;
}

export async function listAccessRequests(): Promise<AccessRequest[]> {
  const { data, error } = await db().from("access_requests").select("*").order("created_at", { ascending: false }).limit(200);
  if (error) throw new Error(error.message);
  return (data as Record<string, unknown>[]).map((r) => ({
    id: r.id as string, company: r.company as string, contactName: r.contact_name as string, email: r.email as string,
    teamSize: r.team_size as number | null, message: r.message as string | null, createdAt: r.created_at as string,
  }));
}

export async function submitAccessRequest(r: { company: string; contactName: string; email: string; teamSize?: number; message?: string }) {
  const { error } = await db().from("access_requests").insert({
    company: r.company.trim(), contact_name: r.contactName.trim(), email: r.email.trim(), team_size: r.teamSize || null, message: r.message?.trim() || null,
  });
  if (error) throw new Error(/check constraint/i.test(error.message) ? "Please check the details and try again." : error.message);
}
