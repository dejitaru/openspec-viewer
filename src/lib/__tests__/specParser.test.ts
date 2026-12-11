import { describe, expect, it } from "vitest";
import { parseSpec } from "../specParser";

describe("parseSpec", () => {
  it("extracts purpose, requirements and nested scenarios", () => {
    const spec = [
      "# Accounts",
      "## Purpose",
      "Manage user accounts.",
      "## Requirements",
      "### Requirement: Sign up",
      "Users can create an account.",
      "#### Scenario: Valid email",
      "- WHEN a valid email is given",
      "- THEN the account is created",
      "### Requirement: Log in",
      "Users can log in.",
    ].join("\n");

    const parsed = parseSpec(spec);

    expect(parsed.purpose).toBe("Manage user accounts.");
    expect(parsed.requirements).toHaveLength(2);
    expect(parsed.requirements[0].name).toBe("Sign up");
    expect(parsed.requirements[0].description).toBe("Users can create an account.");
    expect(parsed.requirements[0].scenarios).toEqual([
      { name: "Valid email", body: "- WHEN a valid email is given\n- THEN the account is created" },
    ]);
    expect(parsed.requirements[1].scenarios).toEqual([]);
  });

  it("collects scenarios outside any requirement as top-level scenarios", () => {
    const parsed = parseSpec("## Scenarios\n### Scenario: Happy path\nIt works.");
    expect(parsed.topScenarios).toEqual([{ name: "Happy path", body: "It works." }]);
    expect(parsed.requirements).toEqual([]);
  });

  it("recognises Spanish section and heading names", () => {
    const spec = [
      "## Propósito",
      "Gestionar cuentas.",
      "## Requisitos",
      "### Requisito: Registro",
      "#### Escenario: Email válido",
      "Se crea la cuenta.",
      "## Limitaciones conocidas",
      "Sin SSO.",
      "## No objetivos",
      "Facturación.",
    ].join("\n");

    const parsed = parseSpec(spec);

    expect(parsed.purpose).toBe("Gestionar cuentas.");
    expect(parsed.requirements[0].name).toBe("Registro");
    expect(parsed.requirements[0].scenarios[0].name).toBe("Email válido");
    expect(parsed.limitations).toBe("Sin SSO.");
    expect(parsed.nonGoals).toBe("Facturación.");
  });

  it("falls back to list items when the requirements section has no headings", () => {
    const parsed = parseSpec("## Requirements\n- [ ] First thing\n- [x] Second thing\n-   \n");
    expect(parsed.requirements.map((r) => r.name)).toEqual(["First thing", "Second thing"]);
  });

  it("maps 'out of scope' to non-goals and ignores unknown sections", () => {
    const parsed = parseSpec("## Out of scope\nMobile.\n## Random\nnoise");
    expect(parsed.nonGoals).toBe("Mobile.");
    expect(parsed.purpose).toBe("");
  });

  it("returns empty structures for empty input", () => {
    expect(parseSpec("")).toEqual({
      purpose: "",
      requirements: [],
      topScenarios: [],
      limitations: "",
      nonGoals: "",
    });
  });
});
