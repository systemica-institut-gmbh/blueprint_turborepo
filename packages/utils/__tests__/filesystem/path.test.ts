import { describe, expect, it } from "bun:test";
import os from "os";
import path from "path";

import { validateAndResolvePath } from "../../src";

describe("filesystem/validateAndResolvePath", () => {
  const root = path.join(os.tmpdir(), "utils-path-root");

  it("rejects absolute paths", () => {
    const absolute = path.resolve(root, "abs.txt");
    expect(() => validateAndResolvePath(absolute, root)).toThrow(
      "Absolute paths are not allowed",
    );
  });

  it("rejects parent directory traversal", () => {
    expect(() => validateAndResolvePath("../secret.txt", root)).toThrow(
      "Parent directory traversal not allowed",
    );
  });

  it("resolves within root and normalizes separators", () => {
    const relative = path.join("uploads", "image.png");
    const resolved = validateAndResolvePath(relative, root);
    expect(resolved).toBe(path.resolve(root, "uploads", "image.png"));

    const withBackslashes = "uploads\\nested\\file.txt";
    const resolved2 = validateAndResolvePath(withBackslashes, root);
    expect(resolved2).toBe(path.resolve(root, "uploads", "nested", "file.txt"));
  });
});
