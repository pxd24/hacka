import { useCallback, useEffect, useMemo, useState } from "react";
import { repository } from "../data";
import type { Attempt, Department, Employee, SpecialisationId } from "../data/types";
import { useDemo } from "./demo";
import { totalXp } from "./progressModel";

/**
 * Everyone in the active company. The demo shows only the visitor's own demo
 * employee and real attempts (no simulated colleagues). In a client company,
 * employees only receive their own attempts (RLS); managers receive the
 * team's; XP comes from a server-side leaderboard that exposes totals, not answers.
 */
export function useTeam() {
  const { bank, employeeId, isDemo } = useDemo();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [real, setReal] = useState<Attempt[]>([]);
  const [board, setBoard] = useState<{ employeeId: string; xp: number }[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    if (!bank) return;
    const [e, d, a, l] = await Promise.all([
      repository.listEmployees(bank.id), repository.listDepartments(bank.id), repository.listAttempts(bank.id),
      isDemo ? Promise.resolve([]) : repository.leaderboard(bank.id),
    ]);
    setEmployees(isDemo ? e.filter((x) => x.id === employeeId) : e.filter((x) => x.active !== false));
    setDepartments(d); setReal(a); setBoard(l); setLoaded(true);
  }, [bank, isDemo, employeeId]);
  useEffect(() => { void reload(); }, [reload]);

  const specOfDept = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d.specialisation])) as Record<string, SpecialisationId>, [departments]);
  const attempts = useMemo(
    () => (isDemo ? real.filter((a) => a.employeeId === employeeId) : real),
    [real, employeeId, isDemo],
  );
  const xpOf = useCallback((id: string) => {
    if (!isDemo) return board.find((b) => b.employeeId === id)?.xp ?? 0;
    return totalXp(attempts.filter((a) => a.employeeId === id));
  }, [isDemo, board, attempts]);

  return { employees, departments, attempts, specOfDept, loaded, reload, xpOf, me: employees.find((e) => e.id === employeeId) ?? null };
}
