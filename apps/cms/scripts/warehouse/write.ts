import type { Payload, PayloadRequest } from "payload";

import { sql } from "@payloadcms/db-postgres/drizzle";
import { createLocalReq } from "payload";

import { applyStockCounts } from "@/modules/catalog";
import { importTags, revalidator } from "@/modules/integration";
import { EMPTY_REVIEW_AGGREGATES } from "@/modules/reviews";
import { enqueueCatalogSearchRebuild, SKIP_SEARCH_SYNC } from "@/modules/search";
import { postgresTransaction } from "@/shared/lib";
import { withTransaction } from "@nexload-sdk/payload-hooks";
import { slugify } from "@nexload-sdk/persian/text";

import type { ImportPlan, ProductUpdate } from "./plan";
import type { WarehouseProduct } from "./product";

import { shopCategories } from "./categories";
import { isPublishable } from "./plan";

export type ImportResult = { categories: number; created: number; published: number; stockChanged: number; updated: number };

const BATCH = 100;

function batchesOf<Item>(items: readonly Item[]): Item[][] {
  return Array.from({ length: Math.ceil(items.length / BATCH), }, (_, index) => items.slice(index * BATCH, (index + 1) * BATCH));
}

/**
 * One transaction for each batch, so a run that stops leaves whole products behind and the next run goes on. The hooks
 * send no cache message and no search job for each row: `announce` does that once.
 */
async function inBatch<Result>(payload: Payload, work: (req: PayloadRequest) => Promise<Result>): Promise<Result> {
  const req = await createLocalReq({ context: { ...SKIP_SEARCH_SYNC, skipRevalidate: true, }, }, payload);

  return withTransaction(req, () => work(req));
}

/** The categories by their title. A missing one is made; staff may rename it, move it or give it a picture later. */
async function ensureCategories(payload: Payload): Promise<{ created: number; ids: Map<string, number> }> {
  return inBatch(payload, async (req) => {
    const { docs } = await req.payload.find({ collection: "categories", depth: 0, joins: false, overrideAccess: true, pagination: false, req, });
    const ids = new Map(docs.map(({ id, title }) => [title, id]));
    let created = 0;

    for (const [sortOrder, { title }] of shopCategories.entries()) {
      if (ids.has(title)) continue;
      const { id } = await req.payload.create({
        collection: "categories",
        data: { active: true, showOnHome: true, slug: slugify(title), slugLock: false, sortOrder, title, },
        overrideAccess: true,
        req,
      });

      ids.set(title, id);
      created += 1;
    }

    return { created, ids, };
  });
}

async function createProduct(
  req: PayloadRequest,
  { product, slug }: ImportPlan["creates"][number],
  categories: ReadonlyMap<string, number>,
  importedAt: string,
): Promise<number> {
  const { id } = await req.payload.create({
    collection: "products",
    data: {
      ...EMPTY_REVIEW_AGGREGATES,
      salesScore: 0,
      slug,
      slugLock: false,
      source: { ...product.source, importedAt, },
      status: "draft",
      title: product.title,
    },
    depth: 0,
    overrideAccess: true,
    req,
  });

  await req.payload.create({
    collection: "product-variants",
    data: {
      // Without a price the model stays off, so nobody can publish the product by mistake.
      active: product.price !== null,
      barcodes: product.barcodes,
      price: product.price ?? 0,
      product: id,
      sku: product.sku,
      stockQuantity: Math.max(0, product.stockInFile),
      title: product.variantTitle,
    },
    depth: 0,
    overrideAccess: true,
    req,
  });
  const category = product.category === null ? undefined : categories.get(product.category);

  if (category !== undefined) {
    await req.payload.create({ collection: "product-categories", data: { category, product: id, sortOrder: 0, }, depth: 0, overrideAccess: true, req, });
  }

  return id;
}

async function updateProduct(req: PayloadRequest, { product, stored, variant, writesSource }: ProductUpdate, importedAt: string): Promise<void> {
  if (Object.keys(variant).length > 0) {
    await req.payload.update({ collection: "product-variants", data: variant, depth: 0, id: stored.variantId, overrideAccess: true, req, });
  }
  if (writesSource) {
    await req.payload.update({
      collection: "products",
      data: { source: { ...product.source, importedAt, }, },
      depth: 0,
      id: stored.productId,
      overrideAccess: true,
      req,
    });
  }
}

/** Notes when these products were last seen in a file. No visitor sees it, so it passes no hook. */
async function stampSeen(req: PayloadRequest, productIds: readonly number[], importedAt: string): Promise<void> {
  if (productIds.length === 0) return;
  await postgresTransaction(req).execute(sql`
    UPDATE products SET source_imported_at = ${importedAt}::timestamptz
    WHERE id IN (${sql.join(productIds.map((id) => sql`${id}`), sql`, `)}) AND source_name IS NOT NULL
  `);
}

/** Publishes the drafts that can be sold as they are. Only for a shop on this machine. */
async function publishDrafts(payload: Payload, products: readonly WarehouseProduct[]): Promise<number[]> {
  const published: number[] = [];

  for (const batch of batchesOf(products.filter(isPublishable))) {
    published.push(...await inBatch(payload, async (req) => {
      const { rows } = await postgresTransaction(req).execute<{ id: number }>(sql`
        SELECT DISTINCT product.id
        FROM products AS product
        JOIN product_variants AS model ON model.product_id = product.id
        JOIN product_categories AS link ON link.product_id = product.id
        WHERE model.sku IN (${sql.join(batch.map(({ sku }) => sql`${sku}`), sql`, `)})
          AND product.status = 'draft' AND model.active AND model.stock_quantity > 0
        ORDER BY product.id
      `);

      for (const { id } of rows) {
        await req.payload.update({ collection: "products", data: { status: "published", }, depth: 0, id, overrideAccess: true, req, });
      }

      return rows.map(({ id }) => id);
    }));
  }

  return published;
}

/** Tells the search and the storefront about the whole run, with one message each. */
async function announce(payload: Payload, input: { hasNewCategories: boolean; productIds: number[] }): Promise<void> {
  const req = await createLocalReq({}, payload);

  await withTransaction(req, async () => {
    if (input.productIds.length > 0) await enqueueCatalogSearchRebuild(req);
    const tags = importTags(input);

    if (tags.length > 0) revalidator.enqueue(req, { tags, });
  });
  await revalidator.flush();
}

export type WriteInput = {
  /** When the file was written; null leaves the stock of the products that the shop has. */
  exportedAt: Date | null
  now: Date
  plan: ImportPlan
  products: readonly WarehouseProduct[]
  publish: boolean
};

/** Writes the plan. Everything new is a draft with the stock of the file. */
export async function writeImport(payload: Payload, { exportedAt, now, plan, products, publish }: WriteInput): Promise<ImportResult> {
  const importedAt = now.toISOString();
  const result: ImportResult = { categories: 0, created: 0, published: 0, stockChanged: 0, updated: 0, };
  /** What a visitor may see otherwise now. */
  const visible = new Set<number>();

  try {
    const categories = await ensureCategories(payload);

    result.categories = categories.created;
    for (const batch of batchesOf(plan.creates)) {
      await inBatch(payload, async (req) => {
        for (const item of batch) await createProduct(req, item, categories.ids, importedAt);
      });
      result.created += batch.length;
    }
    for (const batch of batchesOf(plan.updates)) {
      await inBatch(payload, async (req) => {
        for (const update of batch) await updateProduct(req, update, importedAt);
      });
      result.updated += batch.length;
      for (const { stored } of batch) if (stored.status === "published") visible.add(stored.productId);
    }
    const known = [...plan.updates, ...plan.unchanged];

    for (const batch of batchesOf(known)) await inBatch(payload, (req) => stampSeen(req, batch.map(({ stored }) => stored.productId), importedAt));
    if (exportedAt !== null) {
      const publicIds = new Set(known.filter(({ stored }) => stored.status === "published").map(({ stored }) => stored.productId));

      for (const batch of batchesOf(known)) {
        const changes = await inBatch(payload, (req) => applyStockCounts(req, {
          countedAt: exportedAt,
          counts: batch.map(({ product, stored }) => ({ quantity: product.stockInFile, variantId: stored.variantId, })),
        }));

        result.stockChanged += changes.length;
        for (const { productId } of changes) if (publicIds.has(productId)) visible.add(productId);
      }
    }
    if (publish) {
      const published = await publishDrafts(payload, products);

      result.published = published.length;
      for (const id of published) visible.add(id);
    }
  } finally {
    // Also after a failure: the batches before it are stored.
    await announce(payload, { hasNewCategories: result.categories > 0, productIds: [...visible], });
  }

  return result;
}
