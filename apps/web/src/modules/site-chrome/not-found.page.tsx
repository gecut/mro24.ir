import Link from "next/link";

const linkClassName = "inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2.5 text-xs font-bold transition-colors sm:text-sm";

export function NotFoundPage() {
  return (
    <div className="mx-auto grid min-h-[70svh] max-w-7xl place-items-center px-4 pb-8 sm:px-6">
      <section className="w-full max-w-xl space-y-4 rounded-3xl bg-default/60 p-6 text-center">
        <p className="text-2xl font-black text-primary">۴۰۴</p>
        <h1 className="text-lg font-black text-foreground">این صفحه پیدا نشد</h1>
        <p className="text-xs leading-relaxed text-muted">
          ممکن است نشانی تغییر کرده باشد یا محتوا دیگر منتشر نشده باشد.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <Link className={`${linkClassName} bg-primary text-primary-foreground hover:bg-primary-hover`} href="/shop">
            مشاهده محصولات
          </Link>
          <Link className={`${linkClassName} bg-background text-foreground hover:bg-surface-secondary`} href="/">
            صفحه خانه
          </Link>
        </div>
      </section>
    </div>
  );
}
