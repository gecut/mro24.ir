import type { InferContractRouterOutputs } from "@orpc/contract";
import type { ApiContract } from "@repo/contracts/api";

type ApiOutputs = InferContractRouterOutputs<ApiContract>;

export type AccountAddress = ApiOutputs["customers"]["listAddresses"][number];
export type AccountUser = ApiOutputs["auth"]["me"];
export type WishlistProduct = ApiOutputs["wishlist"]["list"][number];
