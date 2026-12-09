import { useCallback, useEffect, useState } from "react";
import { repository } from "../data";
import type { Attempt } from "../data/types";
import { useDemo } from "./demo";

/** The signed-in demo employee's attempts, newest first, with a reload hook. */
export function useMyAttempts() {
  const { bank, employeeId } = useDemo();
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    if (!bank || !employeeId) return;
    const list = await repository.listAttempts(bank.id, employeeId);
    setAttempts([...list].sort((a, b) => b.submittedAt.localeCompare(a.submittedAt)));
    setLoaded(true);
  }, [bank, employeeId]);

  useEffect(() => { void reload(); }, [reload]);

  const best = (challengeId: string) =>
    attempts.filter((a) => a.challengeId === challengeId).reduce<Attempt | null>((m, a) => (!m || a.score > m.score ? a : m), null);

  return { attempts, loaded, reload, best };
}
