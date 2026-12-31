import Link from "next/link";

export type SectionHeadingProps = {
  /** Both or none: the way to the whole list. */
  actionHref?: string;
  actionLabel?: string;
  /** The heading of the page itself is an `h1`. */
  as?: "h1" | "h2";
  title: string;
};

export function SectionHeading({ actionHref, actionLabel, as: Title = "h2", title }: SectionHeadingProps) {
  return (
    <div className="flex justify-between items-center gap-3 text-center sm:flex-row sm:flex-wrap sm:items-end sm:justify-between sm:gap-4 sm:text-right">
      <div className="space-y-1">
        <Title className="text-lg font-black text-foreground sm:text-[clamp(1.25rem,1.2vw+0.85rem,1.625rem)]">
          {title}
        </Title>
      </div>

      {actionHref && actionLabel ? (
        <Link
          className="inline-flex min-h-11 items-center justify-center rounded-lg bg-default/60 px-4 py-2.5 text-[11px] font-bold text-foreground transition-colors hover:bg-primary hover:text-primary-foreground sm:px-5 sm:text-sm"
          href={actionHref}
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
