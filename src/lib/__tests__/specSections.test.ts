import { describe, expect, it } from "vitest";
import { defaultSpecSection } from "../specSections";
import { parseSpec } from "../specParser";

describe("defaultSpecSection", () => {
  it("prefers purpose when present", () => {
    expect(defaultSpecSection(parseSpec("## Purpose\nx\n## Requirements\n- a"))).toBe("purpose");
  });

  it("falls through to the first non-empty section", () => {
    expect(defaultSpecSection(parseSpec("## Requirements\n- a"))).toBe("requirements");
    expect(defaultSpecSection(parseSpec("### Scenario: s\nbody"))).toBe("scenarios");
    expect(defaultSpecSection(parseSpec("## Known limitations\nx"))).toBe("limitations");
    expect(defaultSpecSection(parseSpec("## Non-goals\nx"))).toBe("nonGoals");
  });

  it("defaults to open questions for empty or missing specs", () => {
    expect(defaultSpecSection(parseSpec(""))).toBe("openQuestions");
    expect(defaultSpecSection(null)).toBe("openQuestions");
  });
});
