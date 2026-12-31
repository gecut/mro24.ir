import path from "node:path";
import { parseArgs } from "node:util";

import * as z from "zod";

export type ImportOptions = {
  /** When the warehouse software wrote the file; null leaves the stock of products that the shop has already. */
  exportedAt: Date | null
  file: string
  publish: boolean
  /** Where the report is written besides the screen. */
  report: null | string
  /** Off: nothing is written, only the report. */
  write: boolean
};

const usage = "Usage: pnpm --filter cms warehouse <file.xlsx> [--write] [--sync-stock --exported-at <time>] [--publish] [--report <file.md>]";

/** The words of the command line. A path is a whole one: the command runs in the folder of the CMS, not in the one of the person. */
export function parseImportOptions(args: readonly string[], now = new Date()): ImportOptions {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    args: args.filter((argument) => argument !== "--"),
    options: {
      "exported-at": { type: "string", },
      publish: { default: false, type: "boolean", },
      report: { type: "string", },
      "sync-stock": { default: false, type: "boolean", },
      write: { default: false, type: "boolean", },
    },
  });
  const [file, ...others] = positionals;

  if (file === undefined || others.length > 0) throw new Error(usage);
  for (const name of [file, values.report]) {
    if (name !== undefined && !path.isAbsolute(name)) throw new Error(`Give the whole path instead of "${name}".`);
  }
  if (values["sync-stock"] !== (values["exported-at"] !== undefined)) {
    throw new Error("--sync-stock and --exported-at go together: without the time of the file the units of open orders cannot be taken off.");
  }

  return {
    exportedAt: values["exported-at"] === undefined ? null : exportTime(values["exported-at"], now),
    file,
    publish: values.publish,
    report: values.report ?? null,
    write: values.write,
  };
}

function exportTime(text: string, now: Date): Date {
  // Without an offset the time would mean another moment on the server than at the desk of the owner.
  const parsed = z.iso.datetime({ offset: true, }).safeParse(text);

  if (!parsed.success) throw new Error("--exported-at needs a time with its offset, such as 2026-12-31T18:30:00+03:30.");
  const time = new Date(parsed.data);

  if (time > now) throw new Error("--exported-at lies in the future.");

  return time;
}

const localHosts = new Set(["127.0.0.1", "::1", "[::1]", "localhost"]);

/** Why these options must not run here, or null. The repository is public, and the report holds the goods of the shop. */
export function importRefusal(
  { publish, report }: Pick<ImportOptions, "publish" | "report">,
  { databaseUrl, nodeEnv, repository }: { databaseUrl: string; nodeEnv: string | undefined; repository: string },
): null | string {
  if (publish && (nodeEnv === "production" || !localHosts.has(new URL(databaseUrl).hostname))) {
    return "--publish is for a shop on this machine only. In a real shop staff publish each product in the panel.";
  }
  if (report !== null && !path.relative(repository, report).startsWith("..")) {
    return "--report must lie outside the repository, because the repository is public.";
  }

  return null;
}
