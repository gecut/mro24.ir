import type { PlanProblem, PlanRow } from "@/modules/data-exchange";

import { formatStaffNumber } from "@/shared/lib/staff-format.util";

const EMPTY = "خالی";

/** Each changed cell with its value before and after. */
export function PlanTable({ rows }: { rows: PlanRow[] }) {
  return (
    <div className="import-plan__scroll">
      <table className="import-plan__table">
        <thead>
          <tr>
            <th>ردیف</th>
            <th>نام</th>
            <th>ستون</th>
            <th>قبل</th>
            <th>بعد</th>
          </tr>
        </thead>
        {rows.map(({ changes, id, name, row }) => (
          <tbody key={row}>
            {changes.map(({ column, from, to }, index) => (
              <tr key={column}>
                <td>{index === 0 && formatStaffNumber(row)}</td>
                <td>{index === 0 && name}</td>
                <td>{column}</td>
                <td>{id === null ? "تازه" : from || EMPTY}</td>
                <td>{to || EMPTY}</td>
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </div>
  );
}

/** What to correct in the file, in the order of its rows. */
export function PlanProblems({ problems }: { problems: PlanProblem[] }) {
  return (
    <ul className="import-plan__problems">
      {problems.map(({ column, message, row }, index) => (
        <li key={index}>
          {[row !== null && `ردیف ${formatStaffNumber(row)}`, column && `ستون «${column}»`].filter(Boolean).join("، ")}
          {row !== null && ": "}
          {message}
        </li>
      ))}
    </ul>
  );
}
