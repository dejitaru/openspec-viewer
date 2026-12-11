import type { ParsedSpec } from "./specParser";

export type SpecSection = "purpose" | "requirements" | "scenarios" | "limitations" | "nonGoals" | "openQuestions";

/** First section of a spec that has content, in display order. */
export function defaultSpecSection(parsed: ParsedSpec | null): SpecSection {
  if (parsed?.purpose) return "purpose";
  if (parsed?.requirements.length) return "requirements";
  if (parsed?.topScenarios.length) return "scenarios";
  if (parsed?.limitations) return "limitations";
  if (parsed?.nonGoals) return "nonGoals";
  return "openQuestions";
}
