import { describe, expect, it } from "vitest";
import {
  compareVersions,
  nextVersion,
  readCargoTomlVersion,
  releaseChangelog,
  setCargoLockVersion,
  setCargoTomlVersion,
  setJsonVersion,
} from "../version.mjs";

describe("nextVersion", () => {
  it("bumps major, minor and patch", () => {
    expect(nextVersion("1.2.3", "major")).toBe("2.0.0");
    expect(nextVersion("1.2.3", "minor")).toBe("1.3.0");
    expect(nextVersion("1.2.3", "patch")).toBe("1.2.4");
  });

  it("promotes a prerelease on patch", () => {
    expect(nextVersion("1.0.0-beta.1", "patch")).toBe("1.0.0");
  });

  it("accepts an explicit greater version", () => {
    expect(nextVersion("0.1.0", "0.2.0-rc.1")).toBe("0.2.0-rc.1");
  });

  it("rejects invalid or non-increasing versions", () => {
    expect(() => nextVersion("0.1.0", "banana")).toThrow(/semver/);
    expect(() => nextVersion("0.2.0", "0.1.9")).toThrow(/greater/);
    expect(() => nextVersion("0.2.0", "0.2.0")).toThrow(/greater/);
  });
});

describe("compareVersions", () => {
  it("orders prereleases before the release", () => {
    expect(compareVersions("1.0.0-rc.1", "1.0.0")).toBeLessThan(0);
    expect(compareVersions("1.10.0", "1.9.0")).toBeGreaterThan(0);
  });
});

describe("file updaters", () => {
  it("updates only the top-level JSON version", () => {
    const json = '{\n  "name": "x",\n  "version": "0.1.0",\n  "deps": { "a": "1" }\n}\n';
    expect(setJsonVersion(json, "0.2.0")).toBe(json.replace("0.1.0", "0.2.0"));
  });

  it("updates the [package] version in Cargo.toml but not dependency versions", () => {
    const toml = '[package]\nname = "app"\nversion = "0.1.0"\n\n[dependencies]\nfoo = { version = "0.1.0" }\n';
    const out = setCargoTomlVersion(toml, "0.2.0");
    expect(readCargoTomlVersion(out)).toBe("0.2.0");
    expect(out).toContain('foo = { version = "0.1.0" }');
  });

  it("updates the right crate in Cargo.lock", () => {
    const lock =
      '[[package]]\nname = "other"\nversion = "0.1.0"\n\n[[package]]\nname = "app"\nversion = "0.1.0"\ndependencies = []\n';
    const out = setCargoLockVersion(lock, "app", "0.2.0");
    expect(out).toContain('name = "other"\nversion = "0.1.0"');
    expect(out).toContain('name = "app"\nversion = "0.2.0"');
    expect(() => setCargoLockVersion(lock, "missing", "1.0.0")).toThrow();
  });
});

describe("releaseChangelog", () => {
  const changelog = [
    "# Changelog",
    "",
    "## [Unreleased]",
    "",
    "### Added",
    "- Thing",
    "",
    "## [0.1.0] - 2026-10-20",
    "",
    "- First",
    "",
    "[Unreleased]: https://github.com/o/r/compare/v0.1.0...HEAD",
    "[0.1.0]: https://github.com/o/r/releases/tag/v0.1.0",
    "",
  ].join("\n");

  it("moves Unreleased into a dated section and updates links", () => {
    const out = releaseChangelog(changelog, "0.2.0", "2026-12-11");
    expect(out).toContain("## [Unreleased]\n\n## [0.2.0] - 2026-12-11\n\n### Added\n- Thing");
    expect(out).toContain("[Unreleased]: https://github.com/o/r/compare/v0.2.0...HEAD");
    expect(out).toContain("[0.2.0]: https://github.com/o/r/compare/v0.1.0...v0.2.0");
    expect(out).toContain("[0.1.0]: https://github.com/o/r/releases/tag/v0.1.0");
  });

  it("refuses to release an empty Unreleased section", () => {
    const released = releaseChangelog(changelog, "0.2.0", "2026-12-11");
    expect(() => releaseChangelog(released, "0.3.0", "2026-12-12")).toThrow(/empty/);
  });

  it("refuses a version that already has a section", () => {
    expect(() => releaseChangelog(changelog, "0.1.0", "2026-12-11")).toThrow(/already/);
  });
});
