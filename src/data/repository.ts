import type { Attempt, Bank, Department, Employee } from "./types";

/**
 * The single data-access interface. The UI talks only to this.
 *
 * Every tenant-scoped call takes a bankId. The demo backend filters by it;
 * the Supabase backend filters by it AND relies on Row Level Security, so a
 * session belonging to one bank cannot read another bank's rows even if a
 * caller passes the wrong id.
 */
export interface DataRepository {
  readonly mode: "demo" | "supabase";

  listBanks(): Promise<Bank[]>;
  /**
   * Makes `bankId` the session's tenant before any tenant-scoped reads.
   * Demo: no-op. Supabase: links the (anonymous) user to the bank's demo
   * employee, which is what RLS checks.
   */
  selectBank(bankId: string): Promise<void>;
  getBank(bankId: string): Promise<Bank | null>;

  listDepartments(bankId: string): Promise<Department[]>;
  listEmployees(bankId: string): Promise<Employee[]>;
  getEmployee(bankId: string, employeeId: string): Promise<Employee | null>;

  listAttempts(bankId: string, employeeId?: string): Promise<Attempt[]>;
  saveAttempt(attempt: Attempt): Promise<void>;

  /** XP per active member (best result per challenge), without exposing answers. */
  leaderboard(bankId: string): Promise<{ employeeId: string; xp: number }[]>;

  /** Wipes demo progress. No-op for live data. */
  resetDemo(): Promise<void>;
}
