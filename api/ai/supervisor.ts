import type { VercelRequest, VercelResponse } from "@vercel/node";
import type { AiProvider, SupervisorRequest } from "../../src/ai/contract.js";
import { deterministicProvider } from "../../src/ai/deterministic.js";

// POST /api/ai/supervisor: post-challenge feedback. Runs server-side only.
//
// Provider selection: no model provider is wired in yet, so this always uses
// the deterministic provider and says so in `source`. To connect a model,
// implement AiProvider (src/ai/contract.ts) with a server-side API key from
// process.env and return it from getProvider() below.
function getProvider(): AiProvider {
  return deterministicProvider;
}

function isValid(body: unknown): body is SupervisorRequest {
  const b = body as SupervisorRequest;
  return !!b && (b.locale === "en" || b.locale === "lt") && typeof b.challengeId === "string"
    && typeof b.challengeTitle === "string" && Array.isArray(b.criteria)
    && b.criteria.every((c) => typeof c.score === "number" && c.score >= 0 && c.score <= 100)
    && typeof b.totalScore === "number" && Array.isArray(b.nextActivities);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  if (!isValid(req.body)) return res.status(400).json({ error: "Invalid supervisor request" });
  try {
    return res.status(200).json(await getProvider().supervisorFeedback(req.body));
  } catch {
    // A provider failure must not break the challenge flow.
    return res.status(200).json(await deterministicProvider.supervisorFeedback(req.body));
  }
}
