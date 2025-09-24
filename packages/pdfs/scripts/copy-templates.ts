import fs from "fs/promises";
import path from "path";

async function copyDir(src: string, dest: string) {
  await fs.mkdir(dest, { recursive: true });
  const entries = await fs.readdir(src, { withFileTypes: true });
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      await copyDir(srcPath, destPath);
    } else {
      await fs.copyFile(srcPath, destPath);
    }
  }
}

async function main() {
  const src = path.resolve(process.cwd(), "src", "templates");
  const dest = path.resolve(process.cwd(), "dist", "templates");
  await copyDir(src, dest);
  console.log(`[pdfs] Copied templates → ${dest}`);
}

main().catch((err) => {
  console.error(`[pdfs] Failed to copy templates:`, err);
  process.exit(1);
});
