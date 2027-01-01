import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

/** A review as everybody reads it. */
export type PublicReview = InferContractRouterOutputs<ApiContract>["reviews"]["list"]["items"][number];
