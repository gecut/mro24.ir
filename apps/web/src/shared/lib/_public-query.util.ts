import type { QueryKey } from "@tanstack/react-query";

/** True for `catalog` and `content`. Everything else belongs to a person. Keys look like `[["wishlist", "list"], { input, type }]`. */
export function isPublicQueryKey(key: QueryKey): boolean {
  const [path] = key;

  return Array.isArray(path) && (path[0] === "catalog" || path[0] === "content");
}
