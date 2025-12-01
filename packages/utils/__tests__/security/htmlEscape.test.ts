import { describe, it, expect } from "bun:test";
import { escapeHtml } from "../../src";

describe("security/htmlEscape", () => {
  it("escapes special HTML characters", () => {
    const input = `<div title="x" data='y'>& content ></div>`;
    const escaped = escapeHtml(input);
    expect(escaped).toBe(
      "&lt;div title=&quot;x&quot; data=&#039;y&#039;&gt;&amp; content &gt;&lt;/div&gt;",
    );
  });

  it("removes null and control characters", () => {
    const input = "a\0b\x01c\x0Bd\x1Fe\x7Ff";
    const escaped = escapeHtml(input);
    expect(escaped).toBe("abcdef");
  });

  it("returns input when empty", () => {
    expect(escapeHtml("")).toBe("");
  });
});


