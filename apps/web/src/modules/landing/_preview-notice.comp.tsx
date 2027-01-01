export type PreviewNoticeProps = {
  description: string;
  /** Announces the notice while the page is on its way. */
  isLoading?: boolean;
  title: string;
};

/** A short message in place of the page. */
export function PreviewNotice({ description, isLoading = false, title }: PreviewNoticeProps) {
  return (
    <section className="mx-auto max-w-7xl px-4 pt-4 pb-8 sm:px-6" role={isLoading ? "status" : undefined}>
      <div className="space-y-2 rounded-3xl bg-default/60 p-10 text-center">
        <h1 className="text-lg font-black text-foreground sm:text-2xl">{title}</h1>
        <p className="text-xs leading-relaxed text-muted sm:text-sm">{description}</p>
      </div>
    </section>
  );
}
