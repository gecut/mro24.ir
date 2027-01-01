import type { Payload } from "payload";

import { randomInt, randomUUID } from "node:crypto";

import { handleEndpoints } from "payload";

import type { Staff } from "@/generated/payload-types";

type RestAnswer = { body: { doc?: { id: number } }; status: number };

/** Sends any request to the REST API of Payload as a signed-in member of the staff, through the token of a real login. */
export async function requestAsStaff(
  payload: Payload,
  role: Staff["role"],
): Promise<(path: string, init: RequestInit) => Promise<Response>> {
  const { default: config } = await import("../src/payload.config");
  const credentials = {
    password: randomUUID(),
    username: `+9894${String(randomInt(0, 100_000_000)).padStart(8, "0")}`,
  };

  await payload.create({
    collection: "staff",
    data: { ...credentials, firstName: "کارمند", lastName: "آزمایشی", role, status: "active", },
    overrideAccess: true,
  });
  const { token } = await payload.login({ collection: "staff", data: credentials, });

  return (path, init) => handleEndpoints({
    config,
    request: new Request(`http://localhost:3001/api/${path}`, {
      ...init,
      headers: { authorization: `JWT ${token}`, ...init.headers as Record<string, string>, },
    }),
  });
}

/** The same for JSON. */
export async function restAsStaff(
  payload: Payload,
  role: Staff["role"],
): Promise<(method: "PATCH" | "POST", path: string, data: object) => Promise<RestAnswer>> {
  const request = await requestAsStaff(payload, role);

  return async (method, path, data) => {
    const response = await request(path, {
      body: JSON.stringify(data),
      headers: { "content-type": "application/json", },
      method,
    });

    return { body: await response.json() as RestAnswer["body"], status: response.status, };
  };
}
