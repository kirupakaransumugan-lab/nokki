// Diagnoses env files WITHOUT printing any values: only key names, found/missing, and file encoding.
// Run from the repo root:  corepack pnpm --filter @pingboard/db check-env
import fs from "node:fs";
import path from "node:path";
import { parse } from "dotenv";

const root = path.resolve(import.meta.dirname, "..", "..", "..");

const files = [
  {
    file: path.join(root, "packages", "db", ".env"),
    needs: [["DATABASE_HOST", "DATABASE_PORT", "DATABASE_NAME", "DATABASE_USER", "DATABASE_PASSWORD"]],
  },
  { file: path.join(root, "apps", "web", ".env.local"), needs: [["AUTH_SECRET"]] },
];

for (const { file, needs } of files) {
  console.log(`\n${path.relative(root, file)}`);
  if (!fs.existsSync(file)) {
    console.log("  ✗ file not found");
    continue;
  }

  const bytes = fs.readFileSync(file);
  if (bytes[0] === 0xff || bytes[0] === 0xfe || bytes.includes(0)) {
    console.log("  ✗ saved as UTF-16. Re-save it as UTF-8 (VS Code: click the encoding in the status bar)");
    continue;
  }

  const parsed = parse(bytes);
  const keys = Object.keys(parsed);
  console.log(`  keys found: ${keys.length ? keys.join(", ") : "(none: check the KEY=value format)"}`);

  // Each group is one acceptable way to configure it; report the best match.
  for (const group of needs) {
    const status = group.map((k) => `${k} ${parsed[k] === undefined ? "✗ missing" : parsed[k] === "" ? "⚠ empty" : "✓"}`);
    console.log(`  ${status.join(" | ")}`);
  }
}
