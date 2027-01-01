import "server-only";
import { connection } from "next/server";
import { cache } from "react";

const delayKey = Symbol.for("web.visit.delay");
const shared = globalThis as { [delayKey]?: number };

/** How long every page that is rendered for one visitor waits, in ms. On `globalThis`, because each bundle has its own modules. */
export function setVisitDelay(ms: number): void {
  shared[delayKey] = ms;
}

/** Once for each request, however many reads a page makes. */
const waitOnce = cache(async () => {
  const ms = shared[delayKey] ?? 0;

  if (ms > 0) await new Promise((resolve) => setTimeout(resolve, ms));
});

/**
 * Goes on only for a real visit: Next.js also renders ahead, for links and for stored pages, and ends the render here. A
 * read that is not cached starts with it. It is also the only place where the license delays a page: a timer in a stored
 * page breaks its render.
 */
export async function realVisit(): Promise<void> {
  await connection();
  await waitOnce();
}
