import { createHash, timingSafeEqual } from "node:crypto";

const digest = (text: string) => createHash("sha256").update(text)
  .digest();

/** Whether the request carries the admin token. The digests have one length, so the time says nothing about the token. */
export function isAdminRequest(request: Request, adminToken: string): boolean {
  const [scheme, token = ""] = (request.headers.get("authorization") ?? "").split(" ");

  return scheme?.toLowerCase() === "bearer" && timingSafeEqual(digest(token), digest(adminToken));
}
