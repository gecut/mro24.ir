"use client";

import type { DrawerPopupProps, DrawerRootProps } from "@base-ui/react/drawer";
import type { ReactNode } from "react";

import { CloseButton } from "@heroui/react";
import { cn } from "@heroui/styles";
import { useEffect, useState } from "react";

import { CLOSE_LABEL } from "./close-labels.constants";
import { Drawer } from "./drawer.comp.client";

export type DrawerSheetProps = Omit<
  DrawerRootProps,
  "children" | "defaultOpen" | "defaultSnapPoint" | "onSnapPointChange" | "open" | "snapPoint" | "snapPoints"
> & {
  open: boolean;
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** `soft`: a grey foot with the answer to the sheet. `plain`: the foot goes on on the white of the content. */
  footerTone?: "plain" | "soft";
  finalFocus?: DrawerPopupProps["finalFocus"];
};

/**
 * A question or a list over the page: a sheet from the bottom of the phone, as high as its content and closed by a pull,
 * and a dialog in the middle of a wider screen.
 */
export function DrawerSheet({
  title,
  description,
  icon,
  children,
  footer,
  footerTone = "soft",
  finalFocus,
  ...props
}: DrawerSheetProps) {
  const [mounted, setMounted] = useState(false);
  // Start closed so Base UI can establish its entering transition.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setMounted(true));

    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <Drawer.Root
      swipeDirection="down"
      {...props}
      open={mounted && props.open}
    >
      <Drawer.VirtualKeyboardProvider>
        <Drawer.Portal>
          <Drawer.Backdrop />
          <Drawer.Viewport className="items-end justify-center sm:items-center">
            <Drawer.Popup dir="rtl" finalFocus={finalFocus}>
              <header className="shrink-0 touch-none px-4 pb-4 select-none sm:px-6">
                <div
                  aria-hidden="true"
                  className="bg-surface-tertiary mx-auto mt-3 h-1 w-10 rounded-full sm:invisible"
                />
                <div className="mt-3 flex items-start gap-3">
                  {icon ? (
                    <span
                      aria-hidden="true"
                      className="bg-accent text-accent-foreground rounded-soft grid size-9 shrink-0 place-items-center"
                    >
                      {icon}
                    </span>
                  ) : null}
                  <div className="min-w-0 flex-1">
                    <Drawer.Title className="type-section-title">
                      {title}
                    </Drawer.Title>
                    {description ? (
                      <Drawer.Description className="text-muted type-caption mt-1">
                        {description}
                      </Drawer.Description>
                    ) : null}
                  </div>
                  <Drawer.Close
                    data-base-ui-swipe-ignore
                    nativeButton
                    render={
                      <CloseButton
                        aria-label={CLOSE_LABEL}
                        className="bg-surface-secondary text-muted rounded-soft size-11 shrink-0"
                      />
                    }
                  />
                </div>
              </header>
              <Drawer.Content className="pt-1 pb-5">{children}</Drawer.Content>
              {/* drawer-footer-safe-padding clears the device safe area and */}
              {/* the on-screen keyboard (see globals.css). */}
              {footer ? (
                <footer
                  className={cn("drawer-footer-safe-padding shrink-0 px-4 sm:px-6", footerTone === "soft" ? "bg-surface-secondary pt-4" : "pt-1")}
                  data-base-ui-swipe-ignore
                >
                  {footer}
                </footer>
              ) : null}
            </Drawer.Popup>
          </Drawer.Viewport>
        </Drawer.Portal>
      </Drawer.VirtualKeyboardProvider>
    </Drawer.Root>
  );
}
