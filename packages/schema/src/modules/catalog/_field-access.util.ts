/**
 * A value of the warehouse for staff alone: neither an anonymous read nor a service account gets it, so it cannot reach
 * a public answer by accident.
 */
export function staffFieldOnly({ req, }: { req: { user?: unknown } }): boolean {
  const { user, } = req;

  return typeof user === "object" && user !== null && "collection" in user && user.collection === "staff";
}
