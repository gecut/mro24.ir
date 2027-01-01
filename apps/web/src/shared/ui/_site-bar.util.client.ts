"use client";

/** Often enough that a message does not stand on a bar that the next page brings. */
const FOLLOW_MS = 100;

function measureSiteBar(): void {
  const ends = Array.from(document.querySelectorAll("[data-site-bar]"), (bar) => bar.getBoundingClientRect().bottom);

  document.documentElement.style.setProperty("--site-bar-end", `${Math.round(Math.max(0, ...ends))}px`);
}

/**
 * Tells the styles where the bar of the site ends on the screen (`--site-bar-end`), so that a message stands below it, and
 * goes on until the returned function is called: a message outlives a navigation, and on a phone half of the bar scrolls away.
 */
export function followSiteBar(): () => void {
  measureSiteBar();
  const timer = setInterval(() => {
    // A message that no region ever showed is never closed: its page may be gone first, as in a test.
    if (typeof document === "undefined") clearInterval(timer);
    else measureSiteBar();
  }, FOLLOW_MS);

  return () => clearInterval(timer);
}
