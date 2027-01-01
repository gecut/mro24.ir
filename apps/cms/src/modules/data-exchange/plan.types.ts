/** One cell that will change, in the words of the file. */
export type PlanChange = { column: string; from: string; to: string };

/** One row that will be written. `id` is null for a new entry. */
export type PlanRow = { changes: PlanChange[]; id: null | number; name: string; row: number };

/** `row` is the number that the spreadsheet shows; null for the whole file. */
export type PlanProblem = { column?: string; message: string; row: null | number };

/** What the file would do, as the panel shows it before anything is written. */
export type PlanPreview = {
  /** Names exactly these changes; the server writes nothing else. Null while there is a problem or nothing to do. */
  confirmation: null | string;
  problems: PlanProblem[];
  rows: PlanRow[];
  unchanged: number;
};
