import { authReturnParam, getSafeReturnUrl } from "./auth-return-url.util";

/** The login page URL that returns to `returnTo`; a path that is not local becomes `/`. Safe on server and client. */
export function loginRedirect(returnTo: string): string {
  return `/auth?${authReturnParam}=${encodeURIComponent(getSafeReturnUrl(returnTo) ?? "/")}`;
}
