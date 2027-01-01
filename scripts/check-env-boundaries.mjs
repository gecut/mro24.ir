import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";

const root = new URL("../", import.meta.url).pathname;
const seen = new Map();
for (const app of await readdir(join(root, "apps"))) {
  const content = await readFile(join(root, "apps", app, ".env.example"), "utf8");
  for (const line of content.split("\n")) {
    const key = line.match(/^([A-Z][A-Z0-9_]*)=/)?.[1];
    if (!key || key.startsWith("NEXT_PUBLIC_") || ["NODE_ENV", "PORT"].includes(key)) continue;
    const owners = seen.get(key) ?? [];
    owners.push(app);
    seen.set(key, owners);
  }
}
const explicitlyShared = new Set([
  "CMS_URL",
  "CUSTOMER_ASSERTION_SECRET",
  // Public: it reaches the browser. The CMS only asks if it is set.
  "NESHAN_WEB_KEY",
  "PAYMENT_SERVICE_TOKEN",
  "SITE_URL",
  "SMS_SERVICE_TOKEN",
  "WEB_REVALIDATION_SECRET",
]);
const sealPrivateKeyOwners = seen.get("NEXLOAD_SEAL_PRIVATE_KEY") ?? [];
if (sealPrivateKeyOwners.some((app) => app !== "api")) {
  console.error("NEXLOAD_SEAL_PRIVATE_KEY must belong to apps/api only");
  process.exitCode = 1;
}
// What only the vendor may hold must never stand where a shop is deployed from: with the key a shop signs its own license.
const shopDeploymentFiles = [".env.example", "docker-compose.prod.yml", "apps/api/.env.example", "apps/cms/.env.example", "apps/web/.env.example"];
const vendorOnly = /LICENSE_(?:SIGNING_PRIVATE_KEY|ADMIN_TOKEN|DATABASE_PATH)|apps\/license|\/license[:@]/;
for (const file of shopDeploymentFiles) {
  if (!vendorOnly.test(await readFile(join(root, file), "utf8"))) continue;
  console.error(`${file}: the license service and its secrets belong to the server of the vendor only`);
  process.exitCode = 1;
}
const sharedSecrets = [...seen].filter(
  ([key, owners]) => owners.length > 1 && !explicitlyShared.has(key),
);
if (sharedSecrets.length) {
  console.error(sharedSecrets.map(([key, owners]) => `${key}: ${owners.join(", ")}`).join("\n"));
  process.exitCode = 1;
} else {
  console.log("Environment secret ownership is app-local.");
}
