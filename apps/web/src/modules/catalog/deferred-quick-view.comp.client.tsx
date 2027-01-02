"use client";

import { useState } from "react";

import { LatePart, preloadPart, useOverlay } from "@/shared/ui";

import { quickViewTarget } from "./_quick-view-overlay.util";

const loadSheet = () => import("./_quick-view-sheet.comp.client").then((module) => module.QuickViewSheet);

/** For what opens the quick view, on pointer down. */
export const preloadQuickView = () => preloadPart(loadSheet);

/** The one quick view of the page, for every card on it. Its code comes after the page or with the first opening. */
export function DeferredQuickView() {
  const { activeOverlay, closeOverlay } = useOverlay();
  const target = quickViewTarget(activeOverlay);
  const [last, setLast] = useState(target);

  // The sheet keeps its product while it leaves the screen.
  if (target !== null && (target.slug !== last?.slug || target.title !== last.title)) setLast(target);

  return (
    <LatePart isOpen={target !== null} load={loadSheet} onUnavailable={closeOverlay}>
      {(QuickViewSheet) => (last === null ? null : <QuickViewSheet isOpen={target !== null} onClose={closeOverlay} product={last} />)}
    </LatePart>
  );
}
