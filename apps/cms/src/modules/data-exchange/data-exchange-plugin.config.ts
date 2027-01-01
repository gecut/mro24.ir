import type { CollectionConfig, Config, Plugin } from "payload";

import path from "node:path";

import { importExportPlugin } from "@payloadcms/plugin-import-export";

import { nobody, quietFileFields } from "@/shared/lib";

import type { ExchangeCollection } from "./dataset.types";

import { datasets, exchangeCollections, importableCollections } from "./_datasets.constants";
import { exportRows } from "./_export-rows.service";
import { importCollection } from "./_import-collection.config";
import { guardedDownload } from "./export.endpoint";

const PLUGIN_EXPORT_ITEM = "@payloadcms/plugin-import-export/rsc#ExportListMenuItem";
const EXPORT_ITEM = "@/admin/data-exchange/export-menu-item.comp.client#ExportMenuItem";

/** Nothing is stored here: a file goes straight to the person. The plugin needs the collection for its download. */
function exportCollection(collection: CollectionConfig): CollectionConfig {
  const download = (collection.endpoints || []).find((endpoint) => endpoint.path === "/download");

  if (!download) throw new Error("plugin-import-export has no download endpoint");

  return {
    ...collection,
    access: { create: nobody, delete: nobody, read: nobody, update: nobody },
    admin: { ...collection.admin, hidden: true, description: "فایل‌های خروجی اینجا نگه داشته نمی‌شوند.", useAsTitle: "filename" },
    endpoints: [guardedDownload(download.handler)],
    fields: quietFileFields(),
    hooks: {},
    labels: { plural: "خروجی‌ها", singular: "خروجی" },
    upload: { ...(typeof collection.upload === "object" ? collection.upload : {}), staticDir: path.resolve(process.cwd(), "private/exports") },
  };
}

/**
 * The jobs of the plugin. Its import writes each row in a transaction of its own and skips the rules of this module, so
 * nothing may start it.
 */
const pluginTasks = new Set(["createCollectionExport", "createCollectionImport"]);

/** One click downloads the list, in place of the form of the plugin with its formats, limits and field names. */
const withExportItem = (collection: CollectionConfig): CollectionConfig => {
  const items = collection.admin?.components?.listMenuItems;

  return items ? {
    ...collection,
    admin: {
      ...collection.admin,
      components: {
        ...collection.admin?.components,
        listMenuItems: items.map((item) => (
          typeof item === "object" && item.path === PLUGIN_EXPORT_ITEM
            ? {
                clientProps: {
                  collectionSlug: collection.slug,
                  isAdminOnly: datasets[collection.slug as ExchangeCollection].access === "admin",
                },
                path: EXPORT_ITEM,
              }
            : item
        )),
      },
    },
  } : collection;
};

/**
 * Lists of the shop as CSV files. The official plugin streams the export, keeps the uploaded files and adds the entries
 * to the menu of a list; what stands in a file, who may have it and how it is written are decided in this module.
 */
export function createDataExchangePlugin(): Plugin {
  const plugin = importExportPlugin({
    collections: exchangeCollections.map((slug) => ({
      export: {
        batchSize: 500,
        disableSave: true,
        format: "csv" as const,
        hooks: {
          before: ({ originalData, req }) => exportRows(req, slug, originalData.map(({ id }) => Number(id))),
        },
      },
      import: importableCollections.includes(slug) ? { disableJobsQueue: true } : false,
      slug,
    })),
    overrideExportCollection: ({ collection }) => exportCollection(collection),
    overrideImportCollection: ({ collection }) => importCollection(collection),
  });

  return async (config: Config) => {
    const extended = await plugin(config);

    return {
      ...extended,
      collections: (extended.collections ?? []).map(withExportItem),
      jobs: { ...extended.jobs, tasks: (extended.jobs?.tasks ?? []).filter(({ slug }) => !pluginTasks.has(slug)) },
    };
  };
}
