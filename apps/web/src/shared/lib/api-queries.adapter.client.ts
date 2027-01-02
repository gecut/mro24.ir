"use client";

import { createTanstackQueryUtils } from "@orpc/tanstack-query";

import { browserApi } from "./api.adapter.client";

/** The query keys and options of every call of `browserApi`, such as `apiQueries.wishlist.list.queryOptions()`. */
export const apiQueries = createTanstackQueryUtils(browserApi);
