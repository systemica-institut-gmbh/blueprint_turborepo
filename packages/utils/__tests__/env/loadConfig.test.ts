import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import fs from "fs";
import os from "os";
import path from "path";
import { loadConfig } from "../../src";

const createTempDir = (): string => {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "utils-loadconfig-"));
  return base;
};

const writeEnvFile = (dir: string, name: string, content: string) => {
  fs.writeFileSync(path.join(dir, name), content, "utf8");
};

const deleteDirRecursive = (dir: string) => {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) deleteDirRecursive(full);
    else fs.unlinkSync(full);
  }
  fs.rmdirSync(dir);
};

const ORIGINAL_ENV = { ...process.env };

describe("env/loadConfig", () => {
  let tempDir: string;
  let originalLog: typeof console.log;
  let originalWarn: typeof console.warn;
  let logs: string[] = [];
  let warns: string[] = [];

  beforeEach(() => {
    tempDir = createTempDir();
    logs = [];
    warns = [];
    originalLog = console.log;
    originalWarn = console.warn;
    console.log = (msg?: unknown, ...rest: unknown[]) => {
      logs.push(String(msg), ...rest.map(String));
    };
    console.warn = (msg?: unknown, ...rest: unknown[]) => {
      warns.push(String(msg), ...rest.map(String));
    };
    process.env = { ...ORIGINAL_ENV };
    delete process.env.FOO;
    delete process.env.BAR;
    delete process.env.BAZ;
    process.env.NODE_ENV = "development";
  });

  afterEach(() => {
    console.log = originalLog;
    console.warn = originalWarn;
    process.env = { ...ORIGINAL_ENV };
    deleteDirRecursive(tempDir);
  });

  it("prefers .env when both .env and .env.development exist", () => {
    writeEnvFile(tempDir, ".env", "FOO=from_base\nBAR=${FOO}");
    writeEnvFile(tempDir, ".env.development", "FOO=from_env\nBAR=${FOO}");
    loadConfig(tempDir);
    expect(process.env.FOO).toBe("from_base");
    expect(process.env.BAR).toBe("from_base");
    expect(logs.join("\n")).toContain(path.join(tempDir, ".env"));
  });

  it("falls back to .env.${env} when .env is absent", () => {
    writeEnvFile(tempDir, ".env.development", "FOO=from_env\nBAZ=${FOO}");
    loadConfig(tempDir);
    expect(process.env.FOO).toBe("from_env");
    expect(process.env.BAZ).toBe("from_env");
    expect(logs.join("\n")).toContain(path.join(tempDir, ".env.development"));
  });

  it("warns when no env files exist", () => {
    loadConfig(tempDir);
    expect(warns.join("\n")).toContain("No environment file found");
  });

  it("expands variables using dotenv-expand", () => {
    writeEnvFile(tempDir, ".env", "FOO=123\nBAR=${FOO}\nQUX=$FOO");
    loadConfig(tempDir);
    expect(process.env.FOO).toBe("123");
    expect(process.env.BAR).toBe("123");
    // dotenv-expand also expands $FOO syntax
    expect(process.env.QUX).toBe("123");
  });
});


