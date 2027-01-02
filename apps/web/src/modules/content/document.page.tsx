import { formatDate } from "@/shared/lib";
import { Breadcrumb, CmsRichText } from "@/shared/ui";

type ContentPageProps = {
  content: unknown;
  title: string;
  updatedOn?: null | string;
};

/** A legal page: its text on one panel, as an article stands. */
export function ContentPage({ content, title, updatedOn }: ContentPageProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 pb-8 sm:px-6">
      <Breadcrumb items={[{ href: "/", label: "خانه" }, { label: title }]} />

      <article className="space-y-6 rounded-3xl bg-default/60 p-6" data-page-frame="">
        <h1 className="text-2xl font-black leading-snug text-foreground sm:text-3xl">{title}</h1>
        {updatedOn ? (
          <p className="text-xs text-muted">
            آخرین به‌روزرسانی: <time dateTime={updatedOn}>{formatDate(updatedOn)}</time>
          </p>
        ) : null}
        <div className="rich-text text-sm leading-loose text-foreground sm:text-base [&>div>:first-child]:mt-0 [&>div>:last-child]:mb-0">
          <CmsRichText data={content} />
        </div>
      </article>
    </div>
  );
}
