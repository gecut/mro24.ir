import { createEnv } from "@t3-oss/env-core";
import * as z from "zod";

// No defaults for the two secrets, also not in development: a service with a known key would sign for anybody.
const env = createEnv({
  emptyStringAsUndefined: true,
  runtimeEnv: process.env,
  server: {
    LICENSE_ADMIN_TOKEN: z.string().min(32),
    LICENSE_DATABASE_PATH: z.string().default("./data/license.sqlite"),
    LICENSE_SIGNING_PRIVATE_KEY: z.string().min(1),
    NODE_ENV: z.string().default("development"),
    PORT: z.coerce.number().int()
      .min(1)
      .default(3010),
  },
});

export const licenseServiceEnv = {
  adminToken: env.LICENSE_ADMIN_TOKEN,
  databasePath: env.LICENSE_DATABASE_PATH,
  nodeEnv: env.NODE_ENV,
  port: env.PORT,
  // A panel for variables often keeps one line only, so the line breaks of the PEM may be written as \n.
  signingPrivateKey: env.LICENSE_SIGNING_PRIVATE_KEY.replaceAll("\\n", "\n"),
};
