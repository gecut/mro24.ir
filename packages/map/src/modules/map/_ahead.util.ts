/** Where the library loads its tiles from. */
const tileHost = "https://api.neshan.org";

/**
 * Loads the map library before somebody opens a map, and opens the line to the tiles. Call it where a map is likely soon: the
 * library is heavy, so not on a page where few people open one. An opening loads it itself when this did not.
 */
export function loadMapAhead(): void {
  if (!document.querySelector(`link[rel="preconnect"][href="${tileHost}"]`)) {
    const link = document.createElement("link");

    link.rel = "preconnect";
    link.href = tileHost;
    // The library reads the tiles without cookies, and such a call has a line of its own.
    link.crossOrigin = "anonymous";
    document.head.append(link);
  }
  // The opening asks again and reports what went wrong.
  import("./_neshan.adapter").catch(() => undefined);
}
