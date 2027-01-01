import { createEnv } from "@t3-oss/env-nextjs";
import * as z from "zod";

import { enforceSecrets, secretSchema } from "./_secret.util";

const localHosts = new Set(["127.0.0.1", "[::1]", "localhost"]);

// Same rule as SITE_URL of apps/web: an https origin (http only on localhost), no credentials, path, query or hash.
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

const siteUrlSchema = z.string()
  .refine(isSiteOrigin, "SITE_URL must be an https origin (http only on localhost) without path, query or hash");

const enforce = enforceSecrets(process.env);

const flag = z.enum(["true", "false"]).default("false").transform((value) => value === "true");

// With the fixed login code anyone can sign in to any account, so a production process starts with it only on a server that
// says of itself that it is a test server.
const testOtpSchema = flag.refine(
  (enabled) => !enabled || !enforce || process.env.CMS_TEST_ENVIRONMENT === "true",
  "CMS_TEST_OTP_ENABLED must be false in production; a test server also sets CMS_TEST_ENVIRONMENT=true",
);

const env = createEnv({
  experimental__runtimeEnv: {},
  server: {
    CDN_URL: z.string().default(""),
    CMS_HEALTHCHECK_TOKEN: z.string().default(""),
    CUSTOMER_ASSERTION_SECRET: secretSchema(enforce),
    // Says that this server has no real customers. It does nothing but allow the next one in production.
    CMS_TEST_ENVIRONMENT: flag,
    // Test environments only: no login code is sent by SMS, and every code is 111111.
    CMS_TEST_OTP_ENABLED: testOtpSchema,
    DATABASE_URL: z.string().default("postgres://postgres:postgres@localhost:5432/nexload_commerce"),
    MEILISEARCH_API_KEY: z.string().default(""),
    // Empty disables search; otherwise an http(s) URL, so a missing scheme fails here and not on the first search.
    MEILISEARCH_URL: z.union([z.literal(""), z.url({ protocol: /^https?$/ })]).default(""),
    // The web key of the map, the same as in the storefront. The maps of the panel use it, and rings of the courier need it.
    // It goes to the browser, so its protection is the list of domains at Neshan: the domain of the panel must be in it.
    NESHAN_WEB_KEY: z.string().default(""),
    NEXLOAD_SEAL_PUBLIC_KEY: z.string().min(1),
    NODE_ENV: z.string().default("development"),
    PAYLOAD_SECRET: secretSchema(enforce),
    PAYMENT_SERVICE_TOKEN: secretSchema(enforce),
    // The public storefront: the preview links open it in the browser of the staff. Production has no default for it.
    SITE_URL: enforce ? siteUrlSchema : siteUrlSchema.default("http://localhost:3000"),
    SMS_SERVICE_TOKEN: secretSchema(enforce),
    WEB_REVALIDATION_SECRET: secretSchema(enforce),
    // The storefront as the CMS reaches it, for the revalidation call only. It may be a container name.
    WEB_URL: z.string().default("http://localhost:3000"),
  },
});

export const cmsEnv = {
  cdnUrl: env.CDN_URL,
  databaseUrl: env.DATABASE_URL,
  customerAssertionSecret: env.CUSTOMER_ASSERTION_SECRET,
  hasNeshanMap: env.NESHAN_WEB_KEY !== "",
  healthcheckToken: env.CMS_HEALTHCHECK_TOKEN,
  meilisearchApiKey: env.MEILISEARCH_API_KEY,
  meilisearchUrl: env.MEILISEARCH_URL,
  neshanWebKey: env.NESHAN_WEB_KEY || null,
  nodeEnv: env.NODE_ENV,
  paymentServiceToken: env.PAYMENT_SERVICE_TOKEN,
  sealPublicKey: env.NEXLOAD_SEAL_PUBLIC_KEY,
  siteUrl: env.SITE_URL,
  smsServiceToken: env.SMS_SERVICE_TOKEN,
  testOtpEnabled: env.CMS_TEST_OTP_ENABLED,
  payloadSecret: env.PAYLOAD_SECRET,
  webRevalidationSecret: env.WEB_REVALIDATION_SECRET,
  webUrl: env.WEB_URL,
};
