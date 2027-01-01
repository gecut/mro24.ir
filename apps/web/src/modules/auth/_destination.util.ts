import { getSafeReturnUrl } from "@/shared/lib";

/** Where the sign-in page goes afterwards: the return address, or the dashboard when it is missing, unsafe or the page itself. */
export function signInTarget(returnTo: null | string): string {
  const target = getSafeReturnUrl(returnTo);

  return target === null || /^\/auth(?:[/?#]|$)/u.test(target) ? "/profile" : target;
}
