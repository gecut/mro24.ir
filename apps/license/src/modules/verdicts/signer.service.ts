import type { SignedVerdict, Verdict } from "@repo/contracts/license";

import { createPrivateKey, createPublicKey, sign } from "node:crypto";

export type VerdictSigner = {
  /** Base64 of the 32 raw bytes: the value of `LICENSE_PUBLIC_KEY` of every shop. */
  publicKeyBase64: string;
  sign: (verdict: Verdict) => SignedVerdict;
};

/** Signs with the private key of the service. Throws at the start when the key is no ed25519 key, never the key itself. */
export function createVerdictSigner(privateKeyPem: string): VerdictSigner {
  const privateKey = createPrivateKey(privateKeyPem);

  if (privateKey.asymmetricKeyType !== "ed25519") throw new Error("LICENSE_SIGNING_PRIVATE_KEY must be an ed25519 key");
  const { x = "", } = createPublicKey(privateKey).export({ format: "jwk", });

  return {
    publicKeyBase64: Buffer.from(x, "base64url").toString("base64"),
    sign: (verdict) => {
      const payload = JSON.stringify(verdict);

      return { payload, signature: sign(null, Buffer.from(payload), privateKey).toString("base64"), };
    },
  };
}
