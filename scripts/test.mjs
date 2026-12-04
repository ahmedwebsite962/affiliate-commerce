import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const fixDrive = (p) => p.replace(/^[a-z]:/, (d) => d.toUpperCase());
const root = fixDrive(path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."));
const bin = path.join(root, "node_modules", "vitest", "vitest.mjs");

const run = spawnSync(process.execPath, [bin, ...process.argv.slice(2)], { cwd: root, stdio: "inherit" });
process.exit(run.status ?? 1);
