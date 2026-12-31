import Link from 'next/link'

interface BreadcrumbItem {
  label: string
  href?: string
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
}

export function Breadcrumb({ items }: BreadcrumbProps) {
  return (
    <nav
      aria-label="مسیر راهنما"
      className="flex flex-wrap items-center gap-2 text-xs text-muted"
    >
      {items.map((item, index) => (
        <span key={item.label} className="flex items-center gap-2">
          {index > 0 ? <span>/</span> : null}
          {item.href ? (
            <Link
              href={item.href}
              className="font-medium transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ) : (
            <span className="font-bold text-foreground">{item.label}</span>
          )}
        </span>
      ))}
    </nav>
  )
}
