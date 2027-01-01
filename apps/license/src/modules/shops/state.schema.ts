import { match } from "ts-pattern";
import * as z from "zod";

/** Above this a page fails at a proxy instead of being slow, and that would be a suspension without its notice. */
const MAX_DELAY_MS = 10_000;

export const shopStateSchema = z.discriminatedUnion("status", [
  z.strictObject({ status: z.literal("active"), }),
  z.strictObject({
    delayMs: z.int().min(1)
      .max(MAX_DELAY_MS),
    status: z.literal("slow"),
  }),
  z.strictObject({ status: z.literal("suspended"), })
]);

export type ShopState = z.infer<typeof shopStateSchema>;

/** The number that a verdict carries for a state. */
export function verdictValueOf(state: ShopState): number {
  return match(state)
    .with({ status: "active", }, () => 0)
    .with({ status: "slow", }, ({ delayMs, }) => delayMs)
    .with({ status: "suspended", }, () => -1)
    .exhaustive();
}
