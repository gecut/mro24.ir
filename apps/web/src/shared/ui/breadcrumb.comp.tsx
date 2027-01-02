import Link from "next/link";

export type BreadcrumbProps = {
  /** From the home page down; the last one is the page itself and has no `href`. */
  items: ReadonlyArray<{ href?: string; label: string }>;
};

export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav aria-label="مسیر راهنما" className="flex flex-wrap items-center gap-2 text-xs text-muted">
      {items.map((item, index) => (
        <span key={item.label} className="flex items-center gap-2">
          {index > 0 ? <span aria-hidden="true">/</span> : null}
          {item.href ? (
            <Link className="font-medium transition-colors hover:text-foreground" data-press="text" href={item.href}>
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="font-bold text-foreground">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
