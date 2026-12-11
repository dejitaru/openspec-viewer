import { describe, expect, it } from "vitest";
import {
  changeFolderOf,
  changeLabel,
  filterEntries,
  groupChanges,
  isArchived,
  preferredTab,
  specCapabilityOf,
  type OpenSpecEntry,
} from "../changes";

const entry = (relative: string): OpenSpecEntry => ({
  path: `/repo/openspec/changes/${relative}`,
  relative,
  section: "changes",
});

describe("changeFolderOf", () => {
  it("returns the first path segment for active changes", () => {
    expect(changeFolderOf("add-login/proposal.md")).toBe("add-login");
    expect(changeFolderOf("add-login/specs/auth/spec.md")).toBe("add-login");
  });

  it("keeps the archive prefix for archived changes", () => {
    expect(changeFolderOf("archive/2024-add-login/tasks.md")).toBe("archive/2024-add-login");
  });

  it("returns the input when there is no folder", () => {
    expect(changeFolderOf("README.md")).toBe("README.md");
    expect(changeFolderOf("archive/README.md")).toBe("archive/README.md");
  });
});

describe("changeLabel / isArchived", () => {
  it("strips the archive prefix", () => {
    expect(isArchived("archive/x")).toBe(true);
    expect(changeLabel("archive/x")).toBe("x");
    expect(isArchived("x")).toBe(false);
    expect(changeLabel("x")).toBe("x");
  });
});

describe("specCapabilityOf", () => {
  it("detects delta specs", () => {
    expect(specCapabilityOf("add-login", "add-login/specs/auth/spec.md")).toBe("auth");
    expect(specCapabilityOf("archive/a", "archive/a/specs/billing/spec.md")).toBe("billing");
  });

  it("ignores other files", () => {
    expect(specCapabilityOf("add-login", "add-login/proposal.md")).toBeNull();
    expect(specCapabilityOf("add-login", "add-login/specs/auth/notes.md")).toBeNull();
  });
});

describe("groupChanges", () => {
  const groups = groupChanges([
    entry("add-login/tasks.md"),
    entry("add-login/notes.md"),
    entry("add-login/proposal.md"),
    entry("add-login/specs/auth/spec.md"),
    entry("add-login/specs/session/spec.md"),
    entry("add-login/design.md"),
    entry("archive/old/proposal.md"),
  ]);

  it("creates one group per change folder", () => {
    expect(groups.map((g) => g.folder)).toEqual(["add-login", "archive/old"]);
  });

  it("orders tabs proposal, design, tasks, specs, then others", () => {
    expect(groups[0].tabs.map((t) => t.kind)).toEqual(["proposal", "design", "tasks", "specs", "other"]);
    expect(groups[0].tabs[4].label).toBe("notes");
  });

  it("collects delta specs separately and points the Specs tab at the first one", () => {
    expect(groups[0].specFiles.map((s) => s.capability)).toEqual(["auth", "session"]);
    const specsTab = groups[0].tabs.find((t) => t.kind === "specs")!;
    expect(specsTab.relative).toBe("add-login/specs/auth/spec.md");
  });
});

describe("preferredTab", () => {
  it("prefers proposal, then design, then tasks", () => {
    const [g] = groupChanges([entry("x/tasks.md"), entry("x/design.md")]);
    expect(preferredTab(g)?.kind).toBe("design");
  });

  it("returns null when the change only has specs", () => {
    const [g] = groupChanges([entry("x/specs/a/spec.md")]);
    expect(preferredTab(g)).toBeNull();
  });
});

describe("filterEntries", () => {
  const list = [entry("add-login/proposal.md"), entry("fix-billing/tasks.md")];

  it("returns everything for an empty query", () => {
    expect(filterEntries(list, "  ")).toBe(list);
  });

  it("matches case-insensitively", () => {
    expect(filterEntries(list, "BILLING").map((e) => e.relative)).toEqual(["fix-billing/tasks.md"]);
  });
});
