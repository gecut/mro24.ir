import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { getPayload } from "payload";

import config from "@/payload.config";
import { cmsEnv } from "@/shared/lib";

import { importRefusal, parseImportOptions } from "./options";
import { runImport } from "./run";

const options = parseImportOptions(process.argv.slice(2));
const refusal = importRefusal(options, {
  databaseUrl: cmsEnv.databaseUrl,
  nodeEnv: process.env.NODE_ENV,
  repository: path.resolve(import.meta.dirname, "../../../.."),
});

if (refusal !== null) throw new Error(refusal);

const file = await readFile(options.file);
const payload = await getPayload({ config, });

try {
  const startedAt = performance.now();
  const { counts, report, result } = await runImport(payload, file, options);

  process.stdout.write(`${report}\n`);
  if (options.report !== null) await writeFile(options.report, report, { mode: 0o600, });
  payload.logger.info({
    counts,
    durationMs: Math.round(performance.now() - startedAt),
    event: "cms.warehouse.imported",
    outcome: "success",
    result,
  }, options.write ? "Warehouse import completed" : "Warehouse import checked, nothing written");
} finally {
  await payload.destroy();
}
