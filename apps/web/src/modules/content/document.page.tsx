import { formatDate } from "@/shared/lib";
import { Breadcrumbs, CmsRichText } from "@/shared/ui";

type ContentPageProps = {
  content: unknown;
  title: string;
  updatedOn?: string | null;
};

export function ContentPage({ content, title, updatedOn }: ContentPageProps) {
  return (
    <article className="bg-background pb-section pt-header-clear">
      <div className="site-container">
        <Breadcrumbs items={[{ label: "خانه", href: "/" }, { label: title }]} />
        <header className="mt-6">
          <h1 className="type-page-title text-balance">{title}</h1>
          {updatedOn ? (
            <p className="type-caption text-muted mt-2 font-semibold">
              آخرین به‌روزرسانی:{" "}
              <time dateTime={updatedOn}>{formatDate(updatedOn)}</time>
            </p>
          ) : null}
        </header>
        <div className="bg-surface-secondary rounded-surface mt-6 p-5 sm:p-6 lg:p-block">
          <div className="rich-text type-body max-w-176">
            <CmsRichText data={content} />
          </div>
        </div>
      </div>
    </article>
  );
}
