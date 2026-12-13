import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "dist");

const entriesToCopy = ["index.html", "style.css", "src", "assets"];

fs.rmSync(distDir, { recursive: true, force: true });
fs.mkdirSync(distDir, { recursive: true });

for (const entry of entriesToCopy) {
  const srcPath = path.join(__dirname, entry);
  const destPath = path.join(distDir, entry);
  if (!fs.existsSync(srcPath)) {
    throw new Error(`Missing required entry for build: ${entry}`);
  }
  fs.cpSync(srcPath, destPath, { recursive: true });
}

console.log(`Built static distribution in ${distDir}`);
