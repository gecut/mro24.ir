import { useEffect, useState } from "react";

import type { PlanPreview } from "@/modules/data-exchange";

import { checkFile } from "./_exchange.adapter";

export type ImportCheck =
  | { message: string; state: "failed" }
  | { preview: PlanPreview; state: "ready" }
  | { state: "checking" }
  | { state: "waiting" };

type Answer = { check: ImportCheck; collection: string; file: File };

/** Checks the chosen file at once and again after each change of the file or the list. `onConfirm` gets what the save names. */
export function useImportCheck(
  collection: string | undefined,
  file: File | undefined,
  onConfirm: (confirmation: null | string) => void,
): ImportCheck {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    onConfirm(null);
    if (!collection || !file) return undefined;
    const controller = new AbortController();

    checkFile(collection, file, controller.signal).then((preview) => {
      setAnswer({ check: { preview, state: "ready" }, collection, file });
      onConfirm(preview.confirmation);
    }, (error: unknown) => {
      if (controller.signal.aborted) return;
      const message = error instanceof Error ? error.message : "فایل بررسی نشد. دوباره تلاش کنید.";

      setAnswer({ check: { message, state: "failed" }, collection, file });
    });

    return () => controller.abort();
  }, [collection, file, onConfirm]);
  if (!collection || !file) return { state: "waiting" };

  return answer?.collection === collection && answer.file === file ? answer.check : { state: "checking" };
}
