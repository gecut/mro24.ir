import type { AuthFlow } from "./auth-flow.feature.client";

/** `page`: the page `/auth`, which puts the cursor into the first field. `modal`: over another page. */
export type AuthMode = "modal" | "page";

export type AuthStepProps = { flow: AuthFlow; mode: AuthMode };
