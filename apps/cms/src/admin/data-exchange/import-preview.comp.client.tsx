"use client";

import { useDocumentInfo, useField, useFormFields } from "@payloadcms/ui";
import { match, P } from "ts-pattern";

import type { PlanPreview, PlanRow } from "@/modules/data-exchange";

import { formatStaffNumber } from "@/shared/lib/staff-format.util";

import { useImportCheck } from "./_import-check.hook";
import { PlanProblems, PlanTable } from "./_plan-table.comp";

function summaryOf({ rows, unchanged }: Pick<PlanPreview, "rows" | "unchanged">): string {
  const createdCount = rows.filter(({ id }) => id === null).length;

  return [
    `${formatStaffNumber(rows.length - createdCount)} مورد تغییر می‌کند`,
    `${formatStaffNumber(createdCount)} مورد تازه ساخته می‌شود`,
    `${formatStaffNumber(unchanged)} مورد بدون تغییر می‌ماند`,
  ].join("، ");
}

function Preview({ preview }: { preview: PlanPreview }) {
  const { problems, rows } = preview;

  if (problems.length > 0) {
    return (
      <>
        <p>این فایل {formatStaffNumber(problems.length)} ایراد دارد و تا درست نشود چیزی ثبت نمی‌شود:</p>
        <PlanProblems problems={problems} />
      </>
    );
  }
  if (rows.length === 0) return <p>در این فایل چیزی تغییر نکرده است.</p>;

  return (
    <>
      <p>{summaryOf(preview)}. اگر درست است، «ثبت تغییرها» را بزنید.</p>
      <PlanTable rows={rows} />
    </>
  );
}

/** Before the save: what the chosen file would change. On the page of a file that came in: what it changed. */
export function ImportPreview() {
  const { id } = useDocumentInfo();
  const { value: collection } = useField<string>({ path: "collectionSlug" });
  const { value: changes } = useField<PlanRow[] | undefined>({ path: "changes" });
  const { setValue: setConfirmation } = useField<null | string>({ path: "confirmation" });
  const chosen: unknown = useFormFields(([fields]) => fields.file?.value);
  const isNew = id === undefined;
  const check = useImportCheck(isNew ? collection : undefined, chosen instanceof File ? chosen : undefined, setConfirmation);

  return (
    <section aria-live="polite" className="import-plan">
      {isNew
        ? match(check)
          .with({ state: "waiting" }, () => (
            <p>
              از منوی همین فهرست خروجی بگیرید، فایل را در اکسل تغییر دهید، با نوع «CSV UTF-8» ذخیره کنید و این‌جا بگذارید.
              قبل از ثبت، همه تغییرها را می‌بینید.
            </p>
          ))
          .with({ state: "checking" }, () => <p>در حال بررسی فایل…</p>)
          .with({ message: P.select(), state: "failed" }, (message) => <p role="alert">{message}</p>)
          .with({ preview: P.select(), state: "ready" }, (preview) => <Preview preview={preview} />)
          .exhaustive()
        : <PlanTable rows={changes ?? []} />}
    </section>
  );
}
