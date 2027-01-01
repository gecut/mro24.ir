"use client";

import { toast } from "@heroui/react";
import { match } from "ts-pattern";

import type { ToastMessage } from "@/shared/lib";

import { followSiteBar } from "./_site-bar.util.client";

/** Puts a message into the queue of HeroUI. It waits there until the region is on the page. */
export function queueToast({ description, title, tone }: ToastMessage): void {
  const options = { onClose: followSiteBar(), ...(description === undefined ? {} : { description }) };

  match(tone)
    .with("danger", () => toast.danger(title, options))
    .with("info", () => toast.info(title, options))
    .with("success", () => toast.success(title, options))
    .with("warning", () => toast.warning(title, options))
    .exhaustive();
}
