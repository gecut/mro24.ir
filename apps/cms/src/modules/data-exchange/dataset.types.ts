import type { CollectionSlug, PayloadRequest } from "payload";

/** What stands in one cell, without the form that a person reads. A link is the public link (`slug`) of the other entry. */
export type CellValue = boolean | null | number | string | string[];

/** The values of one entry, by the path of the column. */
export type RecordValues = Record<string, CellValue>;

type ColumnKind =
  | { kind: "barcodes" }
  /** Stored value to the word that staff read. */
  | { kind: "choice"; options: Readonly<Record<string, string>> }
  | { kind: "link" | "links"; to: LinkTarget }
  | { kind: "number"; minimum?: number }
  | { kind: "switch" }
  | { kind: "text"; maxLength?: number }
  | { kind: "time" };

export type LinkTarget = "brands" | "categories" | "products";

export type Column = ColumnKind & {
  heading: string;
  path: string;
  required?: boolean;
  /** `fixed` is written with a new row and never changes after that; `shown` is there only to be read. */
  use?: "fixed" | "shown";
};

export type ExchangeCollection = Extract<
  CollectionSlug,
  "brands" | "categories" | "customers" | "orders" | "product-variants" | "products"
>;

/** What a file of one collection holds. The registry in `_datasets.constants.ts` is the only list of it. */
export type Dataset = {
  /** `admin` for personal data. */
  access: "admin" | "staff";
  columns: readonly Column[];
  /** The one column whose values stand in another collection: its values by the id of the entry. */
  related?: { path: string; read: (req: PayloadRequest, ids: number[]) => Promise<ReadonlyMap<number, unknown>> };
  /** Without it the collection can only be exported. */
  import?: {
    /** What is wrong with a row as it will be stored; null when nothing is. */
    check?: (values: RecordValues, isNew: boolean) => null | string;
    /** The path of the column that names an entry: unique and never changed by a file. */
    key: string;
  };
};
