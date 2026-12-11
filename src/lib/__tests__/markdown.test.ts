import { describe, expect, it } from "vitest";
import { renderMd } from "../markdown";

describe("renderMd", () => {
  it("renders basic markdown", () => {
    expect(renderMd("**bold**")).toBe("<p><strong>bold</strong></p>\n");
  });

  it("escapes raw HTML instead of rendering it", () => {
    const out = renderMd('<img src=x onerror="alert(1)">');
    expect(out).not.toContain("<img");
    expect(out).toContain("&lt;img");
  });

  it("turns single newlines into line breaks", () => {
    expect(renderMd("a\nb")).toContain("<br>");
  });
});
