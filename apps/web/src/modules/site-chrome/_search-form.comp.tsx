import { SearchField } from "@heroui/react";
import { cn } from "@heroui/styles";

import { catalogResultsPath } from "@/shared/lib";

type HeaderSearchFormProps = {
  className?: string;
};

/**
 * The search field of the phone, and of the header that stands in while the site chrome loads: a real GET form to
 * `/shop/results`, so it searches before hydration and without JavaScript. The input carries `data-search-trigger` for
 * the search sheet to take the focus from.
 */
export function HeaderSearchForm({ className }: HeaderSearchFormProps) {
  return (
    <form action={catalogResultsPath} className={cn("min-w-0", className)} method="get" role="search">
      <SearchField aria-label="جست‌وجو در محصولات" className="w-full" name="q">
        {/* flat-exception: focus ring. */}
        <SearchField.Group className="data-focus-within:ring-focus rounded-soft bg-surface-secondary h-12 w-full border-0 shadow-none data-focus-within:ring-2 lg:h-control">
          <SearchField.SearchIcon className="text-muted ms-4 size-5" />
          {/* text-base: 16px, so iOS Safari does not zoom the page when the field takes focus. */}
          <SearchField.Input
            autoComplete="off"
            className="placeholder:text-muted h-full min-w-0 px-3 text-base"
            data-search-trigger=""
            enterKeyHint="search"
            placeholder="جست‌وجوی محصول یا برند"
          />
        </SearchField.Group>
      </SearchField>
    </form>
  );
}
