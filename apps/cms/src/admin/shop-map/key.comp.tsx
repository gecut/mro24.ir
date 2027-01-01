import type { ReactNode } from "react";

import { cmsEnv } from "@/shared/lib/env.constants";
import { MapKeyProvider } from "@/shared/ui/map-key.provider";

type ShopMapKeyProps = { children: ReactNode };

/** Reads the key on the server. Payload puts this around the whole panel. */
export const ShopMapKey = ({ children }: ShopMapKeyProps) => <MapKeyProvider mapKey={cmsEnv.neshanWebKey}>{children}</MapKeyProvider>;
