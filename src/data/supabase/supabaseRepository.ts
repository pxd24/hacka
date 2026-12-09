import type { SupabaseClient } from "@supabase/supabase-js";
import type { DataRepository } from "../repository";
import type { Attempt, Bank, Department, Employee, LocalizedText } from "../types";

// Row shapes as stored in Postgres (snake_case). See supabase/migrations.
interface BankRow { id: string; name: string; short_name: string; primary_color: string; accent_color: string; terminology: Bank["terminology"]; enabled_specialisations: Bank["enabledSpecialisations"]; is_demo?: boolean; pass_mark?: number; welcome?: Partial<LocalizedText> }
interface DepartmentRow { id: string; bank_id: string; name: Department["name"]; specialisation: Department["specialisation"] }
interface EmployeeRow { id: string; bank_id: string; department_id: string; full_name: string; title: Employee["title"]; role: Employee["role"]; joined_on: string; active?: boolean; email?: string | null }
interface AttemptRow { id: string; bank_id: string; employee_id: string; challenge_id: string; started_at: string; submitted_at: string; answers: unknown; explanation: string | null; criterion_scores: Record<string, number>; score: number; xp_awarded: number }

const toBank = (r: BankRow): Bank => ({ id: r.id, name: r.name, shortName: r.short_name, primaryColor: r.primary_color, accentColor: r.accent_color, terminology: r.terminology, enabledSpecialisations: r.enabled_specialisations, isDemo: r.is_demo ?? true, passMark: r.pass_mark ?? 70, welcome: { en: r.welcome?.en ?? "", lt: r.welcome?.lt ?? "" } });
const toDepartment = (r: DepartmentRow): Department => ({ id: r.id, bankId: r.bank_id, name: r.name, specialisation: r.specialisation });
const toEmployee = (r: EmployeeRow): Employee => ({ id: r.id, bankId: r.bank_id, departmentId: r.department_id, fullName: r.full_name, title: r.title, role: r.role, joinedOn: r.joined_on, active: r.active ?? true, email: r.email ?? undefined });
const toAttempt = (r: AttemptRow): Attempt => ({ id: r.id, bankId: r.bank_id, employeeId: r.employee_id, challengeId: r.challenge_id, startedAt: r.started_at, submittedAt: r.submitted_at, answers: r.answers, explanation: r.explanation ?? undefined, criterionScores: r.criterion_scores, score: r.score, xpAwarded: r.xp_awarded });

function check<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/**
 * Supabase backend. Uses only the anon key; Row Level Security limits every
 * query to the bank of the signed-in session. The explicit bank_id filters
 * are defence in depth, not the security boundary.
 */
export function createSupabaseRepository(db: SupabaseClient): DataRepository {
  return {
    mode: "supabase",
    async listBanks() {
      return check(await db.from("banks").select("*").order("name")).map((r) => toBank(r as BankRow));
    },
    async selectBank(bankId) {
      check(await db.rpc("join_demo_bank", { target_bank: bankId }));
    },
    async getBank(bankId) {
      const row = check(await db.from("banks").select("*").eq("id", bankId).maybeSingle());
      return row ? toBank(row as BankRow) : null;
    },
    async listDepartments(bankId) {
      return check(await db.from("departments").select("*").eq("bank_id", bankId)).map((r) => toDepartment(r as DepartmentRow));
    },
    async listEmployees(bankId) {
      return check(await db.from("employees").select("*").eq("bank_id", bankId)).map((r) => toEmployee(r as EmployeeRow));
    },
    async getEmployee(bankId, employeeId) {
      const row = check(await db.from("employees").select("*").eq("bank_id", bankId).eq("id", employeeId).maybeSingle());
      return row ? toEmployee(row as EmployeeRow) : null;
    },
    async listAttempts(bankId, employeeId) {
      let q = db.from("attempts").select("*").eq("bank_id", bankId).order("submitted_at", { ascending: false });
      if (employeeId) q = q.eq("employee_id", employeeId);
      return check(await q).map((r) => toAttempt(r as AttemptRow));
    },
    async saveAttempt(a) {
      check(await db.from("attempts").insert({
        id: a.id, bank_id: a.bankId, employee_id: a.employeeId, challenge_id: a.challengeId,
        started_at: a.startedAt, submitted_at: a.submittedAt, answers: a.answers, explanation: a.explanation ?? null,
        criterion_scores: a.criterionScores, score: a.score, xp_awarded: a.xpAwarded,
      }));
    },
    async leaderboard(bankId) {
      const rows = check(await db.rpc("bank_leaderboard", { p_bank: bankId })) as { employee_id: string; xp: number }[];
      return rows.map((r) => ({ employeeId: r.employee_id, xp: r.xp }));
    },
    async resetDemo() { /* live data is never wiped from the client */ },
  };
}
