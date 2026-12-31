import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const SRC_DIR = path.join(ROOT_DIR, "src");
const TARGET_FILE = path.join(ROOT_DIR, "data", "data.json");

const EXTENSIONS = [".ts", ".tsx", ".js", ".mjs", "/index.ts", "/index.tsx"];

function resolveWithExtension(basePath) {
  if (existsSync(basePath) && !basePath.endsWith("/")) {
    return basePath;
  }
  for (const ext of EXTENSIONS) {
    const candidate = `${basePath}${ext}`;
    if (existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

// Map tsconfig `@/*` aliases and extensionless TS imports natively in Node 24+
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith("@/")) {
      const target = resolveWithExtension(
        path.join(SRC_DIR, specifier.slice(2)),
      );
      if (target) {
        return { url: pathToFileURL(target).href, shortCircuit: true };
      }
    }

    if (
      (specifier.startsWith("./") || specifier.startsWith("../")) &&
      context.parentURL?.startsWith("file://")
    ) {
      const parentDir = path.dirname(fileURLToPath(context.parentURL));
      const target = resolveWithExtension(path.resolve(parentDir, specifier));
      if (target) {
        return { url: pathToFileURL(target).href, shortCircuit: true };
      }
    }

    return nextResolve(specifier, context);
  },
});

const { buildSeedDatabase } = await import(
  pathToFileURL(path.join(SRC_DIR, "lib", "server", "seed-data.ts")).href
);

const db = buildSeedDatabase();
await mkdir(path.dirname(TARGET_FILE), { recursive: true });
await writeFile(TARGET_FILE, `${JSON.stringify(db, null, 2)}\n`, "utf-8");

const primaryUser = db.users[0];
console.log(
  `[seed] data/data.json generated successfully:\n` +
    `  - ${db.categories.length} categories\n` +
    `  - ${db.brands.length} brands\n` +
    `  - ${db.products.length} products\n` +
    `  - ${db.articles.length} articles\n` +
    `  - ${db.testimonials.length} testimonials\n` +
    `  - ${db.users.length} users (demo phone: ${primaryUser?.phone ?? 'n/a'})\n` +
    `  - ${primaryUser?.addresses.length ?? 0} addresses\n` +
    `  - ${primaryUser?.orders.length ?? 0} orders\n` +
    `  - ${primaryUser?.cart.length ?? 0} cart items`,
);
