import { describe, expect, it } from "bun:test";

import { replaceCssVariables } from "../../src";

describe("css/replaceCssVariables", () => {
  it("replaces variables in provided content", () => {
    const vars = { "--primary": "#007bff", "--accent": "#ff00ff" };
    const input = `<div style="color: var(--primary); background: var(--accent);">`;
    const output = replaceCssVariables(vars, input);
    expect(output).toBe(`<div style="color: #007bff; background: #ff00ff;">`);
  });

  it("escapes regex-special characters in variable names", () => {
    const vars = { "--a.b": "x" };
    const input = '<span style="content: var(--a.b);">';
    const output = replaceCssVariables(vars, input);
    expect(output).toBe(`<span style="content: x;">`);
  });

  it("generates :root block when no content provided", () => {
    const css = replaceCssVariables({ "--primary": "#007bff" });
    expect(css).toBe(":root {\n  --primary: #007bff;\n}\n");
  });

  it("returns input content when no variables provided", () => {
    const input = "<div>no vars</div>";
    expect(replaceCssVariables({}, input)).toBe(input);
    expect(replaceCssVariables({})).toBe("");
  });
});
