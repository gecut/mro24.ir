"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { Modal, Sheet } from "@heroui/react";
import { CloseCircleIcon } from "@solar-icons/react/linear";

export type BottomSheetSize = "sm" | "md" | "wide";

export interface BottomSheetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  icon?: ReactNode;
  badge?: ReactNode;
  headerActions?: ReactNode;
  footer?: ReactNode;
  footerClassName?: string;
  children: ReactNode;
  size?: BottomSheetSize;
  headerAlign?: "start" | "center";
  hideHeaderTitle?: boolean;
  /**
   * When true, the mobile bottom sheet opens to `calc(100dvh - 48px)` leaving a 48px
   * blurred backdrop strip at the top (ideal for forms & sheets with text inputs).
   * When false (default), the sheet sizes naturally to its content.
   */
  fullHeight?: boolean;
  isDetached?: boolean;
  isDismissable?: boolean;
  closeAriaLabel?: string;
}

const SHEET_SIZE_CLASSES: Record<BottomSheetSize, string> = {
  sm: "mx-auto w-full",
  md: "mx-auto w-full",
  wide: "mx-auto w-full",
};

const MODAL_SIZE_CLASSES: Record<BottomSheetSize, string> = {
  sm: "w-[min(92vw,30rem)] max-w-none!",
  md: "w-[min(92vw,38rem)] max-w-none!",
  wide: "w-[min(94vw,52rem)] max-w-none!",
};

const MODAL_MEDIA_QUERY = "(min-width: 640px)";

function subscribeModalMedia(callback: () => void) {
  const mql = window.matchMedia(MODAL_MEDIA_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getModalSnapshot() {
  return window.matchMedia(MODAL_MEDIA_QUERY).matches;
}

function getServerSnapshot() {
  return false;
}

/**
 * Unified HeroUI v3 responsive overlay: renders a bottom Sheet only on mobile (< sm / 640px)
 * and a centered Modal on tablet & desktop (sm+ / 640px+).
 */
export function BottomSheet({
  isOpen,
  onOpenChange,
  title,
  description,
  icon,
  badge,
  headerActions,
  footer,
  footerClassName,
  children,
  size = "md",
  headerAlign = "start",
  hideHeaderTitle = false,
  fullHeight = false,
  isDetached = false,
  isDismissable = true,
  closeAriaLabel = "بستن",
}: BottomSheetProps) {
  const isModalViewport = useSyncExternalStore(
    subscribeModalMedia,
    getModalSnapshot,
    getServerSnapshot,
  );
  const isCenteredHeader = headerAlign === "center";

  if (isModalViewport) {
    return (
      <Modal.Backdrop
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        isDismissable={isDismissable}
        variant="blur"
      >
        <Modal.Container placement="center" scroll="inside">
          <Modal.Dialog
            dir="rtl"
            className={`${MODAL_SIZE_CLASSES[size]} max-h-[88dvh] overflow-hidden rounded-3xl bg-background p-0! text-right text-foreground shadow-none`}
          >
            <Modal.Header
              className={`px-6 pt-6 ${
                hideHeaderTitle
                  ? "pb-0"
                  : isCenteredHeader
                    ? "pb-4 text-center"
                    : "pb-3 text-right"
              }`}
            >
              {hideHeaderTitle ? (
                <div className="flex items-center justify-end gap-1.5">
                  <Modal.Heading className="sr-only">{title}</Modal.Heading>
                  {headerActions}
                  <Modal.CloseTrigger
                    aria-label={closeAriaLabel}
                    className="static! top-auto! end-auto! right-auto! size-9 shrink-0 rounded-lg bg-surface p-2 text-muted hover:bg-surface-secondary hover:text-foreground"
                  >
                    <CloseCircleIcon size={18} />
                  </Modal.CloseTrigger>
                </div>
              ) : isCenteredHeader ? (
                <div className="relative flex flex-col items-center text-center">
                  <div className="flex flex-col items-center gap-2.5 px-10">
                    {icon ? (
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        {icon}
                      </span>
                    ) : null}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Modal.Heading className="text-base font-black text-foreground">
                          {title}
                        </Modal.Heading>
                        {badge}
                      </div>
                      {description ? (
                        <p className="text-xs leading-relaxed text-muted">
                          {description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="absolute top-0 end-0 flex shrink-0 items-center gap-1.5">
                    {headerActions}
                    <Modal.CloseTrigger
                      aria-label={closeAriaLabel}
                      className="static! top-auto! end-auto! right-auto! size-9 shrink-0 rounded-lg bg-surface p-2 text-muted hover:bg-surface-secondary hover:text-foreground"
                    >
                      <CloseCircleIcon size={18} />
                    </Modal.CloseTrigger>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {icon ? (
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                          {icon}
                        </span>
                      ) : null}
                      <Modal.Heading className="text-base font-black text-foreground">
                        {title}
                      </Modal.Heading>
                      {badge}
                    </div>
                    {description ? (
                      <p className="text-xs text-muted">{description}</p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {headerActions}
                    <Modal.CloseTrigger
                      aria-label={closeAriaLabel}
                      className="static! top-auto! end-auto! right-auto! size-9 shrink-0 rounded-lg bg-surface p-2 text-muted hover:bg-surface-secondary hover:text-foreground"
                    >
                      <CloseCircleIcon size={18} />
                    </Modal.CloseTrigger>
                  </div>
                </div>
              )}
            </Modal.Header>

            <Modal.Body
              className={`m-0! mt-0! flex flex-col overflow-y-auto px-6 text-foreground scrollbar-none ${
                footer
                  ? "py-4"
                  : hideHeaderTitle
                    ? "pt-2 pb-6"
                    : "pt-3 pb-6"
              }`}
            >
              {children}
            </Modal.Body>

            {footer ? (
              <Modal.Footer
                className={
                  footerClassName
                    ? `mt-0! ${footerClassName}`
                    : "mt-0! flex-col! items-stretch! justify-normal! gap-2.5 bg-surface p-6"
                }
              >
                {footer}
              </Modal.Footer>
            ) : null}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    );
  }

  const radiusClass = isDetached ? "rounded-3xl!" : "rounded-t-3xl";
  const contentHeightClass = fullHeight
    ? "h-[calc(100dvh-48px)]! max-h-[calc(100dvh-48px)]!"
    : "";
  const dialogHeightClass = fullHeight ? "h-full" : "h-auto";
  const bodyHeightClass = fullHeight ? "min-h-0 flex-1" : "max-h-[75dvh]";

  return (
    <Sheet
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      placement="bottom"
      isDetached={isDetached}
      isDismissable={isDismissable}
    >
      <Sheet.Backdrop variant="blur">
        <Sheet.Content
          className={`${SHEET_SIZE_CLASSES[size]} ${contentHeightClass}`}
        >
          <Sheet.Dialog
            dir="rtl"
            className={`${dialogHeightClass} w-full ${radiusClass} bg-background text-right text-foreground shadow-none`}
          >
            <Sheet.Handle className="pt-2.5 pb-1.5 sm:pt-3 sm:pb-2" />

            <Sheet.Header
              className={`px-5 pt-0 sm:px-6 ${
                hideHeaderTitle
                  ? "pb-0"
                  : isCenteredHeader
                    ? "pb-4 text-center"
                    : "pb-3 text-right"
              }`}
            >
              {hideHeaderTitle ? (
                <div className="flex items-center justify-end gap-1.5">
                  <Sheet.Heading className="sr-only">{title}</Sheet.Heading>
                  {headerActions}
                  <Sheet.CloseTrigger
                    aria-label={closeAriaLabel}
                    className="static! top-auto! right-auto! size-8 shrink-0 rounded-lg bg-surface p-1.5 text-muted hover:bg-surface-secondary hover:text-foreground sm:size-9 sm:p-2"
                  >
                    <CloseCircleIcon size={18} />
                  </Sheet.CloseTrigger>
                </div>
              ) : isCenteredHeader ? (
                <div className="relative flex flex-col items-center text-center">
                  <div className="flex flex-col items-center gap-2 px-10">
                    {icon ? (
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                        {icon}
                      </span>
                    ) : null}
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        <Sheet.Heading className="text-sm font-black text-foreground sm:text-base">
                          {title}
                        </Sheet.Heading>
                        {badge}
                      </div>
                      {description ? (
                        <p className="text-[11px] leading-relaxed text-muted sm:text-xs">
                          {description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="absolute top-0 end-0 flex shrink-0 items-center gap-1.5">
                    {headerActions}
                    <Sheet.CloseTrigger
                      aria-label={closeAriaLabel}
                      className="static! top-auto! right-auto! size-8 shrink-0 rounded-lg bg-surface p-1.5 text-muted hover:bg-surface-secondary hover:text-foreground sm:size-9 sm:p-2"
                    >
                      <CloseCircleIcon size={18} />
                    </Sheet.CloseTrigger>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      {icon ? (
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                          {icon}
                        </span>
                      ) : null}
                      <Sheet.Heading className="text-sm font-black text-foreground sm:text-base">
                        {title}
                      </Sheet.Heading>
                      {badge}
                    </div>
                    {description ? (
                      <p className="text-[11px] text-muted sm:text-xs">
                        {description}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5">
                    {headerActions}
                    <Sheet.CloseTrigger
                      aria-label={closeAriaLabel}
                      className="static! top-auto! right-auto! size-8 shrink-0 rounded-lg bg-surface p-1.5 text-muted hover:bg-surface-secondary hover:text-foreground sm:size-9 sm:p-2"
                    >
                      <CloseCircleIcon size={18} />
                    </Sheet.CloseTrigger>
                  </div>
                </div>
              )}
            </Sheet.Header>

            <Sheet.Body
              className={`flex ${bodyHeightClass} flex-col overflow-y-auto px-5 scrollbar-none sm:px-6 ${
                footer
                  ? "py-3 sm:py-4"
                  : hideHeaderTitle
                    ? "pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pt-3 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
                    : "pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pt-4 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
              }`}
            >
              {children}
            </Sheet.Body>

            {footer ? (
              <Sheet.Footer
                className={
                  footerClassName ??
                  "flex-col items-stretch gap-2.5 bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-6 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
                }
              >
                {footer}
              </Sheet.Footer>
            ) : null}
          </Sheet.Dialog>
        </Sheet.Content>
      </Sheet.Backdrop>
    </Sheet>
  );
}
