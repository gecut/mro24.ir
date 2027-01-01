"use client";

import { useId } from "react";

export type OrderChoicesProps<Id extends string> = {
  error?: string;
  isDisabled?: boolean;
  label: string;
  onChange: (id: Id) => void;
  options: ReadonlyArray<{ hint?: string; id: Id; label: string }>;
  value: Id | null;
};

/** One question with a few answers, each a button. */
export function OrderChoices<Id extends string>({ error, isDisabled = false, label, onChange, options, value }: OrderChoicesProps<Id>) {
  const labelId = useId();
  const errorId = useId();

  return (
    <div aria-describedby={error ? errorId : undefined} aria-labelledby={labelId} className="space-y-1.5" role="group">
      <p className="text-xs font-bold text-foreground" id={labelId}>
        {label}
      </p>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const isSelected = option.id === value;

          return (
            <button
              key={option.id}
              aria-pressed={isSelected}
              className={`flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-lg p-3 text-right text-xs font-bold transition-colors disabled:opacity-60 ${
                isSelected ? "bg-primary text-primary-foreground" : "bg-default/60 text-foreground hover:bg-default/30"
              }`}
              disabled={isDisabled}
              onClick={() => onChange(option.id)}
              type="button"
            >
              <span className="min-w-0 break-words">{option.label}</span>
              {option.hint ? <span className="shrink-0 text-[11px]">{option.hint}</span> : null}
            </button>
          );
        })}
      </div>
      {error ? (
        <p className="text-xs font-bold text-danger" id={errorId} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
