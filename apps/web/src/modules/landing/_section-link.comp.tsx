import type { ReactNode } from "react";

import { cn } from "@heroui/styles";
import Link from "next/link";
import { match } from "ts-pattern";

export type SectionLinkProps = {
  children: ReactNode;
  className?: string;
  href: string;
  /** `ink` stands on a coloured band. */
  tone?: "ink" | "soft";
};

/** The way from a section of the home page to the whole list. */
export function SectionLink({ children, className, href, tone = "soft" }: SectionLinkProps) {
  const toneClass = match(tone)
    .with("soft", () => "bg-surface-secondary text-foreground pointer-fine:hover:bg-surface-tertiary")
    .with("ink", () => "bg-ink text-ink-foreground pointer-fine:hover:bg-ink-deep")
    .exhaustive();

  return (
    <Link
      className={cn(
        "type-label min-h-control-sm rounded-soft duration-fast ease-standard inline-flex shrink-0 items-center px-4 font-semibold transition-colors",
        toneClass,
        className,
      )}
      href={href}
    >
      {children}
    </Link>
  );
}
