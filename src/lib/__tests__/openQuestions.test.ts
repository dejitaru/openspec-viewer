import { describe, expect, it } from "vitest";
import { parseOpenQuestions, withOpenQuestions } from "../openQuestions";

describe("parseOpenQuestions", () => {
  it("returns the section body up to the next h2", () => {
    const doc = "# T\n## Open Questions\n- Why?\n- How?\n## Next\nmore";
    expect(parseOpenQuestions(doc)).toBe("- Why?\n- How?");
  });

  it("returns the section body at the end of the document", () => {
    expect(parseOpenQuestions("## Open Questions\n- Last?\n")).toBe("- Last?");
  });

  it("returns an empty string when the section is missing", () => {
    expect(parseOpenQuestions("# Nothing here")).toBe("");
  });
});

describe("withOpenQuestions", () => {
  it("replaces an existing section without touching the next one", () => {
    const doc = "# T\n## Open Questions\n- Old?\n## Next\nkeep";
    const out = withOpenQuestions(doc, "- New?");
    expect(parseOpenQuestions(out)).toBe("- New?");
    expect(out).toContain("## Next\nkeep");
    expect(out).not.toContain("Old?");
  });

  it("appends the section when missing", () => {
    const out = withOpenQuestions("# T", "- Q?");
    expect(out).toBe("# T\n\n## Open Questions\n- Q?");
    expect(parseOpenQuestions(out)).toBe("- Q?");
  });
});
