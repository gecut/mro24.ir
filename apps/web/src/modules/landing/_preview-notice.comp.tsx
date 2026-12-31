export type PreviewNoticeProps = {
  description: string;
  /** Announces the notice while the page is on its way. */
  isLoading?: boolean;
  title: string;
};

/** A short message in place of the page, on the panel of the hero. */
export function PreviewNotice({ description, isLoading = false, title }: PreviewNoticeProps) {
  return (
    <section className="site-container pt-header-clear pb-section" data-landing-hero="" role={isLoading ? "status" : undefined}>
      <div className="bg-accent text-accent-foreground rounded-surface landing-hero-min-height flex flex-col items-center justify-center p-6 text-center">
        <h1 className="type-page-title max-w-xl text-balance">{title}</h1>
        <p className="type-body mt-3 max-w-lg text-pretty">{description}</p>
      </div>
    </section>
  );
}
