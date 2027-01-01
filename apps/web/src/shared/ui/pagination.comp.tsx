import type { MouseEvent, ReactNode } from "react";

import { cn } from "@heroui/styles";
import Link from "next/link";

import { formatNumber } from "@/shared/lib";

import { isPlainClick, listedPages } from "./_pagination.util";

type PaginationBaseProps = { className?: string; currentPage: number; totalPages: number };

/** Pages with an address. A Server Component gives only `hrefFor`; `onNavigate` needs a client caller. */
type PaginationLinkProps = PaginationBaseProps & {
  hrefFor: (page: number) => string;
  /** Takes over a plain primary click; any other click keeps the address. */
  onNavigate?: (page: number) => void;
};

/** Pages without an address. */
type PaginationButtonProps = PaginationBaseProps & { onPageChange: (page: number) => void };

export type PaginationProps = PaginationButtonProps | PaginationLinkProps;

type PageItemProps = {
  children: ReactNode;
  className: string;
  isCurrent?: boolean;
  label: string;
  /** Where the item leads to and what a press does. */
  page: number;
  pagination: PaginationProps;
};

function PageItem({ children, className, isCurrent = false, label, page, pagination }: PageItemProps) {
  const shared = { "aria-current": isCurrent ? "page" as const : undefined, "aria-label": label, className: `pagination__link ${className}` };

  if (!("hrefFor" in pagination)) {
    return <button {...shared} onClick={() => pagination.onPageChange(page)} type="button">{children}</button>;
  }
  const { hrefFor, onNavigate } = pagination;

  return (
    <Link
      {...shared}
      href={hrefFor(page)}
      onClick={onNavigate && ((event: MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        onNavigate(page);
      })}
      scroll={false}
    >
      {children}
    </Link>
  );
}

const edgeClass = "pagination__link--nav min-h-11 rounded-lg bg-default/60 px-4 py-2.5 text-xs font-bold text-foreground";

/** The numbered pages of a list, with the way back and on. */
export function Pagination(props: PaginationProps) {
  const { className, currentPage, totalPages } = props;

  if (totalPages <= 1) return null;

  return (
    <div className={cn("flex w-full justify-center pt-2", className)}>
      <nav aria-label="صفحه‌بندی" className="pagination w-auto justify-center">
        <ul className="pagination__content flex flex-wrap items-center justify-center gap-2 self-center">
          <li className="pagination__item">
            <PageItem className={edgeClass} label="صفحه قبلی" page={Math.max(1, currentPage - 1)} pagination={props}>قبلی</PageItem>
          </li>
          {listedPages(currentPage, totalPages).map((page, index) => (
            page === null ? (
              <li key={`gap-${index}`} aria-hidden="true" className="pagination__ellipsis">…</li>
            ) : (
              <li key={page} className="pagination__item">
                <PageItem
                  className={`h-11 w-11 rounded-lg text-xs font-bold ${
                    page === currentPage ? "bg-primary! text-primary-foreground! hover:bg-primary!" : "bg-default/60 text-foreground"
                  }`}
                  isCurrent={page === currentPage}
                  label={`صفحه ${formatNumber(page)}`}
                  page={page}
                  pagination={props}
                >
                  {formatNumber(page)}
                </PageItem>
              </li>
            )
          ))}
          <li className="pagination__item">
            <PageItem className={edgeClass} label="صفحه بعدی" page={Math.min(totalPages, currentPage + 1)} pagination={props}>بعدی</PageItem>
          </li>
        </ul>
      </nav>
    </div>
  );
}
