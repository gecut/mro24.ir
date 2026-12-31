import Link from "next/link";

interface SectionHeadingProps {
  title: string;
  subtitle?: string;
  actionHref?: string;
  actionLabel?: string;
}

export function SectionHeading({
  title,
  actionHref,
  actionLabel,
}: SectionHeadingProps) {
  return (
    <div className="flex justify-between  items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:text-right">
      <div className="space-y-1">
        <h2 className="text-lg font-black text-foreground sm:text-[clamp(1.25rem,1.2vw+0.85rem,1.625rem)]">
          {title}
        </h2>
      </div>

      {actionHref && actionLabel ? (
        <Link
          href={actionHref}
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-default/60 px-4 py-2.5 text-[11px] font-bold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground sm:px-5 sm:text-sm"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
