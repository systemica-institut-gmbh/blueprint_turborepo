import path from "path";

// Minimal .env loader for tests: reads __tests__/.env.test
(async () => {
  try {
    const envPath = path.join(__dirname, ".env.test");
    const file = Bun.file(envPath);
    if (await file.exists()) {
      const text = await file.text();
      for (const line of text.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const idx = trimmed.indexOf("=");
        if (idx === -1) continue;
        const key = trimmed.slice(0, idx).trim();
        const value = trimmed.slice(idx + 1).trim();
        if (!(key in process.env)) process.env[key] = value;
      }
    }
  } catch {
    // ignore
  }
})();
