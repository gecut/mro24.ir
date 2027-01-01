import type { Where } from "payload";

import type { PlanPreview } from "@/modules/data-exchange";

const LOST = "پاسخی از سرور نرسید. اینترنت خود را بررسی کنید و دوباره تلاش کنید.";

/** The sentence of a refusal; the server writes it in Persian for staff. */
async function refusalOf(response: Response): Promise<Error> {
  const body = await response.json().catch(() => null) as { errors?: { message?: string }[] } | null;

  return new Error(body?.errors?.[0]?.message ?? LOST);
}

/** Asks what the file would change. Nothing is written. */
export async function checkFile(collection: string, file: File, signal: AbortSignal): Promise<PlanPreview> {
  const response = await fetch(`/api/imports/check?collection=${encodeURIComponent(collection)}`, {
    body: file,
    credentials: "include",
    headers: { "Content-Type": "text/csv" },
    method: "POST",
    signal,
  });

  if (!response.ok) throw await refusalOf(response);

  return response.json() as Promise<PlanPreview>;
}

/** Downloads a list as a CSV file with this name. */
export async function downloadList(collection: string, where: Where, fileName: string): Promise<void> {
  const response = await fetch("/api/exports/download", {
    body: JSON.stringify({ collection, where }),
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });

  if (!response.ok) throw await refusalOf(response);
  const link = document.createElement("a");

  link.href = URL.createObjectURL(await response.blob());
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(link.href);
}
