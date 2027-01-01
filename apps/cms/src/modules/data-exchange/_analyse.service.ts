import type { PayloadRequest } from "payload";

import { createHash } from "node:crypto";

import type { ExchangeCollection, LinkTarget } from "./dataset.types";
import type { PlanPreview, PlanProblem } from "./plan.types";

import { datasets } from "./_datasets.constants";
import { headingProblem, type Importable, type ImportPlan, planImport, type SheetRow, toSheetRows } from "./_plan.util";
import { readRecords } from "./_read-records.service";
import { parseSheet } from "./_sheet.util";

export const MAXIMUM_FILE_BYTES = 10 * 1024 * 1024;
const MAXIMUM_ROWS = 20_000;
/** All changes are one transaction that holds the changed entries, so a file may not hold them for long. */
const MAXIMUM_CHANGED_ROWS = 1000;
const CHUNK = 500;

/** The id of each linked entry, by `<collection>/<link>`. */
export type LinkIds = ReadonlyMap<string, number>;
export type Analysis = { links: LinkIds; plan: ImportPlan; preview: PlanPreview };

const refused = (...problems: PlanProblem[]): Analysis => ({
  links: new Map(),
  plan: { problems, rows: [], unchanged: 0 },
  preview: { confirmation: null, problems, rows: [], unchanged: 0 },
});

export const linkName = (collection: LinkTarget, slug: string) => `${collection}/${slug}`;

/** The entries of `collection` whose `field` is one of `values`: the value and the id. */
async function findByText(
  req: PayloadRequest,
  collection: ExchangeCollection,
  field: string,
  values: string[],
): Promise<[string, number][]> {
  const found: [string, number][] = [];

  for (let start = 0; start < values.length; start += CHUNK) {
    const { docs } = await req.payload.find({
      collection,
      depth: 0,
      overrideAccess: false,
      pagination: false,
      req,
      select: { [field]: true, },
      where: { [field]: { in: values.slice(start, start + CHUNK), }, },
    });

    found.push(...docs.map((doc): [string, number] => [String((doc as unknown as Record<string, unknown>)[field]), doc.id]));
  }

  return found;
}

/** Finds the entries that the changes link to, and names the links that lead nowhere. */
async function resolveLinks(
  req: PayloadRequest,
  { columns }: Importable,
  { rows }: ImportPlan,
): Promise<{ links: LinkIds; problems: PlanProblem[] }> {
  const wanted = rows.flatMap(({ row, values }) => columns.flatMap((column) => {
    if (column.kind !== "link" && column.kind !== "links") return [];

    return [values[column.path] ?? []].flat().map((slug) => ({ column: column.heading, row, slug: String(slug), to: column.to }));
  }));
  const links = new Map<string, number>();

  for (const to of ["brands", "categories", "products"] as const) {
    const slugs = [...new Set(wanted.filter((link) => link.to === to).map(({ slug }) => slug))];

    for (const [slug, id] of await findByText(req, to, "slug", slugs)) links.set(linkName(to, slug), id);
  }

  return {
    links,
    problems: wanted.filter(({ slug, to }) => !links.has(linkName(to, slug)))
      .map(({ column, row, slug }) => ({ column, message: `«${slug}» در سایت پیدا نشد.`, row })),
  };
}

async function readStored(req: PayloadRequest, collection: ExchangeCollection, rows: SheetRow[], keyPath: string) {
  const ids = rows.flatMap(({ version }) => (version !== null && version !== "unreadable" ? [version.id] : []));
  const newKeys = rows.flatMap(({ key, version }) => (version === null && key !== null ? [key] : []));

  return {
    records: await readRecords(req, collection, [...new Set(ids)]),
    takenKeys: new Set((await findByText(req, collection, keyPath, [...new Set(newKeys)])).map(([key]) => key)),
  };
}

/** Reads the file against the shop as it is now. Writes nothing. */
export async function analyseFile(req: PayloadRequest, collection: ExchangeCollection, data: Uint8Array): Promise<Analysis> {
  const dataset = datasets[collection] as Importable;
  const sheet = parseSheet(data);

  if (typeof sheet === "string") return refused({ message: sheet, row: null });
  const heading = headingProblem(sheet.headings, dataset.columns);

  if (heading !== null) return refused({ message: heading, row: 1 });
  if (sheet.rows.length > MAXIMUM_ROWS) return refused({ message: "این فایل بیش از ۲۰٬۰۰۰ ردیف دارد. آن را کوچک‌تر کنید.", row: null });
  const rows = toSheetRows(sheet, dataset);
  const plan = planImport(rows, dataset, await readStored(req, collection, rows, dataset.import.key));

  if (plan.rows.length > MAXIMUM_CHANGED_ROWS) {
    return refused({ message: "در هر بار حداکثر ۱٬۰۰۰ ردیف می‌تواند تغییر کند. فایل را دو بخش کنید.", row: null });
  }
  const { links, problems } = await resolveLinks(req, dataset, plan);
  const allProblems = [...plan.problems, ...problems].sort((left, right) => (left.row ?? 0) - (right.row ?? 0));
  const isReady = allProblems.length === 0 && plan.rows.length > 0;

  return {
    links,
    plan: { ...plan, problems: allProblems },
    preview: {
      confirmation: isReady
        ? createHash("sha256").update(JSON.stringify([collection, plan.rows])).digest("hex")
        : null,
      problems: allProblems,
      rows: plan.rows.map(({ changes, id, name, row }) => ({ changes, id, name, row })),
      unchanged: plan.unchanged,
    },
  };
}
