import { createEnv } from "@t3-oss/env-nextjs";
import "server-only";
import * as z from "zod";

import { enforceSecrets, secretSchema } from "./_secret.util";

const localHosts = new Set(["127.0.0.1", "[::1]", "localhost"]);

// Same rule as @nexload-sdk/seo `assertSiteUrl`: an https origin (http only on localhost), no credentials, path, query or hash.
function isSiteOrigin(value: string): boolean {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  const secure = url.protocol === "https:" || (url.protocol === "http:" && localHosts.has(url.hostname));

  return secure
    && url.username === ""
    && url.password === ""
    && url.pathname === "/"
    && url.search === ""
    && url.hash === "";
}

const enforce = enforceSecrets(process.env);

const env = createEnv({
  experimental__runtimeEnv: {},
  server: {
    API_INTERNAL_URL: z.url().default("http://localhost:3002/rpc"),
    CMS_URL: z.string().default("http://localhost:3001"),
    /** The vendor's central server for the remote license verdict. Needed only when LICENSE_ENFORCE is `on`. */
    LICENSE_CENTRAL_URL: z.url().or(z.literal("")).default(""),
    /** `on` lets the vendor suspend or slow this deployment from the central server; `off` is a no-op for dev, test and CI. */
    LICENSE_ENFORCE: z.enum(["off", "on"]).default("off"),
    /** Past this long without a valid verdict the shop degrades; default 6 hours. */
    LICENSE_GRACE_MS: z.coerce.number().int().positive().default(21_600_000),
    /** Past this long without a valid verdict the shop is suspended; default 72 hours. */
    LICENSE_HARD_GRACE_MS: z.coerce.number().int().positive().default(259_200_000),
    /** How often the poller asks the central server for a verdict; default 5 minutes. */
    LICENSE_POLL_INTERVAL_MS: z.coerce.number().int().positive().default(300_000),
    /** The embedded ed25519 public key, base64 of its 32 raw bytes. Not a secret. Needed only when LICENSE_ENFORCE is `on`. */
    LICENSE_PUBLIC_KEY: z.string().default(""),
    /** Identifies this deployment to the central server. Needed only when LICENSE_ENFORCE is `on`. */
    LICENSE_SHOP_ID: z.string().default(""),
    /** The web key of Neshan for the map of the address form. It reaches the browser, so the panel of Neshan must limit it to the domain of the shop. Without it there is no map. */
    NESHAN_WEB_KEY: z.string().default(""),
    NODE_ENV: z.string().default("development"),
    PORT: z.coerce.number().int().default(3000),
    SITE_URL: z.string()
      .refine(isSiteOrigin, "SITE_URL must be an https origin (http only on localhost) without path, query or hash")
      .default("http://localhost:3000"),
    WEB_HEALTHCHECK_TOKEN: z.string().default(""),
    WEB_REVALIDATION_SECRET: secretSchema(enforce),
    /** Fills the pages after a start. `off` only for a test that looks at the pages of the image itself. */
    WEB_WARM_UP: z.enum(["off", "on"]).default("on"),
  },
});

export const webEnv = {
  apiInternalUrl: env.API_INTERNAL_URL,
  cmsUrl: env.CMS_URL,
  healthcheckToken: env.WEB_HEALTHCHECK_TOKEN,
  neshanWebKey: env.NESHAN_WEB_KEY || null,
  nodeEnv: env.NODE_ENV,
  /** The server itself, past the edge. */
  ownOrigin: `http://127.0.0.1:${env.PORT}`,
  revalidationSecret: env.WEB_REVALIDATION_SECRET,
  siteUrl: env.SITE_URL,
  warmUp: env.NODE_ENV === "production" && env.WEB_WARM_UP === "on",
};

/** The remote license kill-switch. Off by default, so the whole layer is a no-op unless the deployment turns it on. */
export const licenseEnv = {
  centralUrl: env.LICENSE_CENTRAL_URL,
  enforce: env.LICENSE_ENFORCE === "on",
  graceMs: env.LICENSE_GRACE_MS,
  hardGraceMs: env.LICENSE_HARD_GRACE_MS,
  pollIntervalMs: env.LICENSE_POLL_INTERVAL_MS,
  publicKeyBase64: env.LICENSE_PUBLIC_KEY,
  shopId: env.LICENSE_SHOP_ID,
};
