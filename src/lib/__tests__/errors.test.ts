import { describe, expect, it } from "vitest";
import { errorKind, errorMessage, isCommandError } from "../errors";

describe("errorMessage", () => {
  it("uses the message of structured command errors", () => {
    expect(errorMessage({ kind: "notFound", message: "No such file" })).toBe("No such file");
  });

  it("handles plain strings, Error instances and other values", () => {
    expect(errorMessage("boom")).toBe("boom");
    expect(errorMessage(new Error("bad"))).toBe("bad");
    expect(errorMessage(42)).toBe("42");
    expect(errorMessage(null)).toBe("null");
  });
});

describe("errorKind / isCommandError", () => {
  it("recognises command errors", () => {
    expect(isCommandError({ kind: "io", message: "x" })).toBe(true);
    expect(errorKind({ kind: "pathEscape", message: "x" })).toBe("pathEscape");
  });

  it("rejects look-alikes", () => {
    expect(isCommandError({ kind: 1, message: "x" })).toBe(false);
    expect(isCommandError("io")).toBe(false);
    expect(errorKind(new Error("x"))).toBe("unknown");
  });
});
