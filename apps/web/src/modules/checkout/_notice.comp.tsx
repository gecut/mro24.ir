import type { ReactNode } from "react";

export type CheckoutNoticeProps = {
  /** The one way on: a link or a button. */
  children: ReactNode;
  message: null | string;
  title: string;
};

/** Stands in the place of the checkout when there is nothing to pay on this page. */
export function CheckoutNotice({ children, message, title }: CheckoutNoticeProps) {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-4 rounded-3xl bg-default/60 p-6" role="status">
      <p className="text-base font-extrabold text-foreground">{title}</p>
      {message === null ? null : <p className="text-xs text-muted">{message}</p>}
      {children}
    </div>
  );
}
