import type { ChallengeKind } from "./types";
import { redFlagKind } from "./kinds/redflags";
import { covenantKind } from "./kinds/covenant";
import { forecastKind } from "./kinds/forecast";
import { analysisKind } from "./kinds/analysis";
import { portfolioKind } from "./kinds/portfolio";
import { dialogueKind } from "./kinds/dialogue";

/** kind id (ChallengeDef.kind) → implementation. New kinds register here. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const challengeKinds: Record<string, ChallengeKind<any, any>> = {
  redflags: redFlagKind,
  covenant: covenantKind,
  forecast: forecastKind,
  analysis: analysisKind,
  portfolio: portfolioKind,
  dialogue: dialogueKind,
};
