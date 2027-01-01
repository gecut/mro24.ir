import { match } from "ts-pattern";

export type AuthStep = "otp" | "password" | "phone" | "reset-otp" | "reset-password" | "set-password" | "set-password-otp";

export type AuthFlowState = {
  confirmPassword: string;
  fieldError: null | string;
  generalError: null | string;
  isOtpInvalid: boolean;
  newPassword: string;
  otp: string;
  password: string;
  phone: string;
  step: AuthStep;
};

export type AuthFlowAction =
  | { field: "confirmPassword" | "newPassword" | "otp" | "password" | "phone"; type: "typed"; value: string }
  | { message: null | string; type: "field-error" }
  | { message: null | string; type: "general-error" }
  | { step: AuthStep; type: "step" }
  | { type: "otp-refused" };

export const firstAuthFlowState: AuthFlowState = {
  confirmPassword: "",
  fieldError: null,
  generalError: null,
  isOtpInvalid: false,
  newPassword: "",
  otp: "",
  password: "",
  phone: "",
  step: "phone",
};

const noErrors = { fieldError: null, generalError: null, isOtpInvalid: false };

/** What a step starts with. The new password stays while its code is asked for, and the code while the password is chosen. */
function emptied(step: AuthStep): Partial<AuthFlowState> {
  return match(step)
    .with("phone", () => ({ confirmPassword: "", newPassword: "", otp: "", password: "" }))
    .with("otp", () => ({ otp: "", password: "" }))
    .with("password", () => ({ password: "" }))
    .with("reset-otp", "set-password-otp", () => ({ otp: "" }))
    .with("reset-password", () => ({ confirmPassword: "", newPassword: "" }))
    .with("set-password", () => ({ confirmPassword: "", newPassword: "", otp: "" }))
    .exhaustive();
}

export function authFlowReducer(state: AuthFlowState, action: AuthFlowAction): AuthFlowState {
  return match(action)
    .with({ type: "typed" }, ({ field, value }) => ({ ...state, ...noErrors, [field]: value }))
    .with({ type: "field-error" }, ({ message }) => ({ ...state, fieldError: message }))
    .with({ type: "general-error" }, ({ message }) => ({ ...state, generalError: message }))
    .with({ type: "step" }, ({ step }) => ({ ...state, ...noErrors, ...emptied(step), step }))
    .with({ type: "otp-refused" }, () => ({ ...state, generalError: null, isOtpInvalid: true }))
    .exhaustive();
}
