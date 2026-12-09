import type { SupervisorFeedback, SupervisorRequest } from "./contract";
import { deterministicFeedback } from "./deterministic";

/**
 * Asks the server for supervisor feedback. If /api is unreachable (for
 * example plain `vite dev` without serverless functions), falls back to the
 * same deterministic rules locally, so the flow never breaks.
 */
export async function getSupervisorFeedback(req: SupervisorRequest): Promise<SupervisorFeedback> {
  try {
    const res = await fetch("/api/ai/supervisor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req),
    });
    if (!res.ok || !res.headers.get("content-type")?.includes("application/json")) throw new Error(String(res.status));
    return (await res.json()) as SupervisorFeedback;
  } catch {
    return deterministicFeedback(req);
  }
}
