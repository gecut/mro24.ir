"use client";

import {
  useEffect,
  useReducer,
  type ClipboardEvent,
  type FormEvent,
} from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Alert,
  Button,
  FieldError,
  Form,
  Input,
  InputOTP,
  TextField,
  toast,
} from "@heroui/react";
import {
  LockPasswordIcon,
  ShieldKeyholeIcon,
  SmartphoneIcon,
} from "@solar-icons/react/bold";
import {
  usePasswordLoginMutation,
  useRequestOtpMutation,
  useResetPasswordMutation,
  useSetPasswordMutation,
  useVerifyOtpMutation,
  useVerifyResetOtpMutation,
} from "@/hooks/queries/useAuthQueries";
import { ApiError } from "@/lib/api";
import { consumeAuthReturnPath } from "@/lib/checkout-storage";
import {
  formatCountdown,
  formatIranPhone,
  isValidIranPhone,
  MIN_PASSWORD_LENGTH,
  normalizeIranPhone,
  OTP_INPUT_PATTERN,
  OTP_LENGTH,
  sanitizeRedirectPath,
  toEnglishDigits,
  toPersianDigits,
} from "@/lib/phone";
import type { AuthUser, OtpPurpose } from "@/types/auth";
import {
  authFlowReducer,
  createInitialAuthFlowState,
  type AuthStep,
} from "./auth-flow.reducer";

export interface AuthFlowProps {
  mode?: "page" | "modal";
  initialPhone?: string;
  redirectTo?: string;
  reasonMessage?: string;
  onSuccess?: (result: { user: AuthUser; isNewUser: boolean }) => void;
}

const STEP_TITLES: Record<AuthStep, string> = {
  phone: "ورود به مستر اُ",
  otp: "تایید شماره موبایل",
  password: "ورود با رمز عبور",
  "reset-otp": "تایید کد بازیابی",
  "reset-password": "تعیین رمز عبور جدید",
  "set-password": "تعیین رمز عبور",
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

export function AuthFlow({
  mode = "page",
  initialPhone = "",
  redirectTo,
  reasonMessage,
  onSuccess,
}: AuthFlowProps) {
  const router = useRouter();
  const [state, dispatch] = useReducer(
    authFlowReducer,
    normalizeIranPhone(initialPhone),
    createInitialAuthFlowState,
  );

  const requestOtpMutation = useRequestOtpMutation();
  const verifyOtpMutation = useVerifyOtpMutation();
  const passwordLoginMutation = usePasswordLoginMutation();
  const verifyResetOtpMutation = useVerifyResetOtpMutation();
  const resetPasswordMutation = useResetPasswordMutation();
  const setPasswordMutation = useSetPasswordMutation();

  const isBusy =
    requestOtpMutation.isPending ||
    verifyOtpMutation.isPending ||
    passwordLoginMutation.isPending ||
    verifyResetOtpMutation.isPending ||
    resetPasswordMutation.isPending ||
    setPasswordMutation.isPending;

  const isOtpStep = state.step === "otp" || state.step === "reset-otp";

  useEffect(() => {
    if (!isOtpStep || state.secondsLeft <= 0) return;

    const timer = window.setInterval(() => {
      dispatch({ type: "TICK_COUNTDOWN" });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [isOtpStep, state.secondsLeft]);

  const completeAuthFlow = (user: AuthUser, isNewUser: boolean) => {
    if (onSuccess) {
      onSuccess({ user, isNewUser });
      return;
    }

    const storedPath = consumeAuthReturnPath();
    const destination = sanitizeRedirectPath(
      redirectTo ?? storedPath,
      "/dashboard",
    );
    router.replace(destination);
    router.refresh();
  };

  const handlePhoneChange = (value: string) => {
    dispatch({ type: "SET_PHONE", phone: normalizeIranPhone(value) });
  };

  const handlePhonePaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text");
    if (!pasted) return;
    event.preventDefault();
    handlePhoneChange(pasted);
  };

  const sendOtp = async (purpose: OtpPurpose, isResend = false) => {
    if (!isValidIranPhone(state.phone)) {
      dispatch({
        type: "SET_FIELD_ERROR",
        message: "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.",
      });
      return;
    }

    dispatch({ type: "SET_GENERAL_ERROR", message: null });
    dispatch({ type: "SET_FIELD_ERROR", message: null });

    try {
      const response = await requestOtpMutation.mutateAsync({
        phone: state.phone,
        purpose,
      });

      if (isResend) {
        dispatch({
          type: "OTP_RESENT",
          secondsLeft: response.resendAfterSeconds,
        });
      } else if (purpose === "reset-password") {
        dispatch({
          type: "ENTER_RESET_OTP",
          phone: response.phone,
          secondsLeft: response.resendAfterSeconds,
        });
      } else {
        dispatch({
          type: "ENTER_OTP",
          phone: response.phone,
          secondsLeft: response.resendAfterSeconds,
          hasPassword: response.hasPassword,
          isRegistered: response.isRegistered,
        });
      }

      const hintSuffix = response.mockOtpHint
        ? ` (کد آزمایشی: ${toPersianDigits(response.mockOtpHint)})`
        : "";

      toast.info(isResend ? "کد تایید مجدداً ارسال شد" : "کد تایید ارسال شد", {
        description: `کد ۴ رقمی به شماره ${formatIranPhone(response.phone)} ارسال شد.${hintSuffix}`,
      });
    } catch (error) {
      dispatch({
        type: "SET_GENERAL_ERROR",
        message: getErrorMessage(error, "خطا در ارسال کد تایید."),
      });
    }
  };

  const handlePhoneSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBusy) return;
    void sendOtp("login");
  };

  const handleSwitchToPasswordFromPhone = () => {
    if (!isValidIranPhone(state.phone)) {
      dispatch({
        type: "SET_FIELD_ERROR",
        message: "ابتدا شماره موبایل معتبر وارد کنید.",
      });
      return;
    }
    dispatch({ type: "ENTER_PASSWORD", phone: state.phone });
  };

  const submitLoginOtp = async (codeToVerify: string) => {
    if (verifyOtpMutation.isPending) return;
    const normalizedCode = toEnglishDigits(codeToVerify)
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (normalizedCode.length < OTP_LENGTH) {
      const msg = "لطفاً کد تایید ۴ رقمی را به‌طور کامل وارد کنید.";
      dispatch({
        type: "SET_OTP_ERROR",
        message: msg,
      });
      toast.danger("کد تایید ناقص است", { description: msg });
      return;
    }

    try {
      const result = await verifyOtpMutation.mutateAsync({
        phone: state.phone,
        code: normalizedCode,
      });

      if (result.isNewUser) {
        toast.success("حساب کاربری شما ساخته شد", {
          description:
            "در صورت تمایل می‌توانید رمز عبور تعیین کنید یا ادامه دهید.",
        });
        dispatch({ type: "ENTER_SET_PASSWORD", user: result.user });
        return;
      }

      toast.success("ورود با موفقیت انجام شد");
      completeAuthFlow(result.user, false);
    } catch (error) {
      const msg = getErrorMessage(error, "کد تایید واردشده صحیح نیست.");
      dispatch({
        type: "SET_OTP_ERROR",
        message: msg,
      });
      toast.danger("کد تایید اشتباه است", { description: msg });
    }
  };

  const submitResetOtp = async (codeToVerify: string) => {
    if (verifyResetOtpMutation.isPending) return;
    const normalizedCode = toEnglishDigits(codeToVerify)
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);

    if (normalizedCode.length < OTP_LENGTH) {
      const msg = "لطفاً کد بازیابی ۴ رقمی را به‌طور کامل وارد کنید.";
      dispatch({
        type: "SET_OTP_ERROR",
        message: msg,
      });
      toast.danger("کد تایید ناقص است", { description: msg });
      return;
    }

    try {
      await verifyResetOtpMutation.mutateAsync({
        phone: state.phone,
        code: normalizedCode,
      });
      toast.success("کد تایید شد", {
        description: "اکنون رمز عبور جدید خود را وارد کنید.",
      });
      dispatch({ type: "ENTER_RESET_PASSWORD" });
    } catch (error) {
      const msg = getErrorMessage(error, "کد بازیابی صحیح نیست.");
      dispatch({
        type: "SET_OTP_ERROR",
        message: msg,
      });
      toast.danger("کد بازیابی اشتباه است", { description: msg });
    }
  };

  const handleOtpChange = (nextValue: string) => {
    const normalized = toEnglishDigits(nextValue)
      .replace(/\D/g, "")
      .slice(0, OTP_LENGTH);
    dispatch({ type: "SET_OTP", otp: normalized });
  };

  const handleOtpPasteTransform = (pasted: string) =>
    toPersianDigits(
      toEnglishDigits(pasted).replace(/\D/g, "").slice(0, OTP_LENGTH),
    );

  const handleVerifyOtpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state.step === "reset-otp") {
      void submitResetOtp(state.otp);
    } else {
      void submitLoginOtp(state.otp);
    }
  };

  const handleOtpComplete = (completedCode: string) => {
    if (state.step === "reset-otp") {
      void submitResetOtp(completedCode);
    } else {
      void submitLoginOtp(completedCode);
    }
  };

  const handlePasswordLoginSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (passwordLoginMutation.isPending) return;

    if (!state.password.trim()) {
      dispatch({
        type: "SET_FIELD_ERROR",
        message: "لطفاً رمز عبور خود را وارد کنید.",
      });
      return;
    }

    try {
      const result = await passwordLoginMutation.mutateAsync({
        phone: state.phone,
        password: state.password,
      });
      toast.success("ورود با موفقیت انجام شد");
      completeAuthFlow(result.user, false);
    } catch (error) {
      dispatch({
        type: "SET_GENERAL_ERROR",
        message: getErrorMessage(error, "شماره موبایل یا رمز عبور اشتباه است."),
      });
    }
  };

  const handleResetPasswordSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (resetPasswordMutation.isPending) return;

    if (state.newPassword.trim().length < MIN_PASSWORD_LENGTH) {
      dispatch({
        type: "SET_FIELD_ERROR",
        message: `رمز عبور باید حداقل ${toPersianDigits(String(MIN_PASSWORD_LENGTH))} کاراکتر باشد.`,
      });
      return;
    }

    if (state.newPassword !== state.confirmPassword) {
      dispatch({
        type: "SET_FIELD_ERROR",
        message: "تکرار رمز عبور با رمز عبور جدید یکسان نیست.",
      });
      return;
    }

    try {
      const result = await resetPasswordMutation.mutateAsync({
        phone: state.phone,
        newPassword: state.newPassword,
      });
      toast.success("رمز عبور با موفقیت تغییر یافت و وارد شدید");
      completeAuthFlow(result.user, false);
    } catch (error) {
      dispatch({
        type: "SET_GENERAL_ERROR",
        message: getErrorMessage(error, "خطا در تغییر رمز عبور."),
      });
    }
  };

  const handleSetOptionalPasswordSubmit = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (setPasswordMutation.isPending || !state.authenticatedUser) return;

    if (state.newPassword.trim().length < MIN_PASSWORD_LENGTH) {
      dispatch({
        type: "SET_FIELD_ERROR",
        message: `رمز عبور باید حداقل ${toPersianDigits(String(MIN_PASSWORD_LENGTH))} کاراکتر باشد.`,
      });
      return;
    }

    if (state.newPassword !== state.confirmPassword) {
      dispatch({
        type: "SET_FIELD_ERROR",
        message: "تکرار رمز عبور با رمز عبور یکسان نیست.",
      });
      return;
    }

    try {
      const result = await setPasswordMutation.mutateAsync({
        newPassword: state.newPassword,
      });
      toast.success("رمز عبور شما ذخیره شد");
      completeAuthFlow(result.user, true);
    } catch (error) {
      dispatch({
        type: "SET_GENERAL_ERROR",
        message: getErrorMessage(error, "خطا در ذخیره رمز عبور."),
      });
    }
  };

  const handleSkipOptionalPassword = () => {
    if (!state.authenticatedUser) return;
    completeAuthFlow(state.authenticatedUser, true);
  };

  const isModal = mode === "modal";

  const stepIcon =
    state.step === "phone" ? (
      mode === "page" ? (
        <Link
          href="/"
          aria-label="صفحه اصلی مستر اُ"
          className="inline-flex transition-opacity hover:opacity-85"
        >
          <Image
            src="/images/mro-logo.png"
            alt="مستر اُ"
            width={56}
            height={56}
            priority
            className="size-14 object-contain"
          />
        </Link>
      ) : (
        <Image
          src="/images/mro-logo.png"
          alt="مستر اُ"
          width={48}
          height={48}
          priority
          className="size-12 object-contain"
        />
      )
    ) : isOtpStep ? (
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <SmartphoneIcon size={28} />
      </span>
    ) : state.step === "set-password" ? (
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <ShieldKeyholeIcon size={28} />
      </span>
    ) : (
      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <LockPasswordIcon size={28} />
      </span>
    );

  const stepSubtitle =
    state.step === "phone" ? (
      <p className="max-w-[280px] text-xs leading-relaxed text-muted">
        {reasonMessage ?? "یا ساخت حساب کاربری جدید"}
      </p>
    ) : isOtpStep ? (
      <div className="space-y-0.5">
        <p className="text-xs leading-relaxed text-muted">
          {state.step === "reset-otp"
            ? "کد بازیابی ۴ رقمی ارسال‌شده به"
            : "کد تایید ۴ رقمی ارسال‌شده به"}
        </p>
        <p
          dir="ltr"
          className="text-xs font-black tracking-wider text-foreground tabular-nums"
        >
          {formatIranPhone(state.phone)}
        </p>
      </div>
    ) : state.step === "password" ? (
      <div className="space-y-0.5">
        <p className="text-xs leading-relaxed text-muted">
          رمز عبور حساب کاربری
        </p>
        <p
          dir="ltr"
          className="text-xs font-black tracking-wider text-foreground tabular-nums"
        >
          {formatIranPhone(state.phone)}
        </p>
      </div>
    ) : state.step === "reset-password" ? (
      <div className="space-y-0.5">
        <p className="text-xs leading-relaxed text-muted">
          رمز عبور جدید برای شماره
        </p>
        <p
          dir="ltr"
          className="text-xs font-black tracking-wider text-foreground tabular-nums"
        >
          {formatIranPhone(state.phone)}
        </p>
      </div>
    ) : (
      <p className="max-w-[290px] text-xs leading-relaxed text-muted">
        حساب شما با شماره{" "}
        <span dir="ltr" className="font-black text-foreground tabular-nums">
          {formatIranPhone(state.phone)}
        </span>{" "}
        ساخته شد. تعیین رمز عبور اختیاری است.
      </p>
    );

  const changePhoneButton = (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      isDisabled={isBusy}
      onPress={() => dispatch({ type: "EDIT_PHONE" })}
      className="h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs font-extrabold text-foreground hover:bg-surface"
    >
      تغییر شماره موبایل
    </Button>
  );

  const content = (
    <div
      className={
        isModal
          ? "mx-auto flex w-full max-w-[360px] flex-col items-center space-y-6 pt-3 pb-2 text-center"
          : "w-full max-w-[380px] space-y-6 text-center"
      }
    >
      <div className="flex flex-col items-center gap-3 text-center">
        {stepIcon}

        <div className="space-y-1.5">
          {mode === "page" ? (
            <h1 className="text-xl font-black tracking-tight text-foreground">
              {STEP_TITLES[state.step]}
            </h1>
          ) : (
            <p className="text-xl font-black tracking-tight text-foreground">
              {STEP_TITLES[state.step]}
            </p>
          )}
          {stepSubtitle}
        </div>
      </div>

      {state.generalError ? (
        <Alert
          status="danger"
          role="alert"
          aria-live="assertive"
          className="w-full justify-center rounded-xl bg-red-50 text-center text-red-600"
        >
          <Alert.Indicator className="text-red-600" />
          <Alert.Content>
            <Alert.Description className="text-xs font-bold leading-relaxed text-red-600">
              {state.generalError}
            </Alert.Description>
          </Alert.Content>
        </Alert>
      ) : null}

      {state.step === "phone" ? (
        <Form
          onSubmit={handlePhoneSubmit}
          validationBehavior="aria"
          className="flex w-full flex-col gap-4"
        >
          <TextField
            name="phone"
            aria-label="شماره موبایل"
            isInvalid={Boolean(state.fieldError)}
            className="w-full space-y-2 text-center"
          >
            <Input
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              autoFocus={mode === "page"}
              dir="ltr"
              variant="secondary"
              aria-label="شماره موبایل"
              placeholder="۰۹۱۲ ۳۴۵ ۶۷۸۹"
              value={formatIranPhone(state.phone)}
              onChange={(e) => handlePhoneChange(e.target.value)}
              onPaste={handlePhonePaste}
              className="w-full rounded-xl bg-surface px-4 text-center text-sm font-bold tracking-wider text-foreground tabular-nums placeholder:text-center placeholder:text-field-placeholder"
            />
            {state.fieldError ? (
              <FieldError className="block w-full text-center text-xs font-bold text-red-600">
                {state.fieldError}
              </FieldError>
            ) : null}
          </TextField>

          <Button
            type="submit"
            fullWidth
            size="lg"
            variant="primary"
            isDisabled={isBusy}
            className="w-full rounded-xl text-sm font-black"
          >
            {requestOtpMutation.isPending
              ? "در حال ارسال کد..."
              : "دریافت کد تایید ۴ رقمی"}
          </Button>

          <div className="flex flex-col items-center gap-2 pt-1">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              isDisabled={isBusy}
              onPress={handleSwitchToPasswordFromPhone}
              className="h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs font-bold text-muted hover:bg-surface hover:text-foreground"
            >
              ورود با رمز عبور
            </Button>

            <p className="max-w-[260px] text-[11px] leading-relaxed text-muted/80">
              با ادامه، قوانین و حریم خصوصی مستر اُ را می‌پذیرید.
            </p>
          </div>
        </Form>
      ) : null}

      {isOtpStep ? (
        <Form
          onSubmit={handleVerifyOtpSubmit}
          validationBehavior="aria"
          className="flex w-full flex-col items-center gap-5"
        >
          <div className="flex w-full flex-col items-center gap-4">
            <div dir="ltr" className="flex w-full justify-center">
              <InputOTP
                maxLength={OTP_LENGTH}
                value={toPersianDigits(state.otp)}
                onChange={handleOtpChange}
                onComplete={handleOtpComplete}
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus={mode === "page"}
                pattern={OTP_INPUT_PATTERN}
                pasteTransformer={handleOtpPasteTransform}
                isInvalid={state.isOtpInvalid}
                isDisabled={isBusy}
                aria-label="کد تایید ۴ رقمی"
                className="mx-auto flex justify-center"
              >
                <InputOTP.Group className="flex items-center justify-center gap-3">
                  {Array.from({ length: OTP_LENGTH }, (_, index) => (
                    <InputOTP.Slot
                      key={index}
                      index={index}
                      data-filled={state.otp[index] ? "true" : undefined}
                      data-invalid={state.isOtpInvalid ? "true" : undefined}
                      className="size-14 rounded-xl bg-surface text-2xl font-black text-foreground tabular-nums sm:size-15"
                    />
                  ))}
                </InputOTP.Group>
              </InputOTP>
            </div>

            {changePhoneButton}
          </div>

          <Button
            type="submit"
            fullWidth
            size="lg"
            variant="primary"
            isDisabled={state.otp.length < OTP_LENGTH || isBusy}
            className="w-full rounded-xl text-sm font-black"
          >
            {verifyOtpMutation.isPending || verifyResetOtpMutation.isPending
              ? "در حال بررسی کد..."
              : state.step === "reset-otp"
                ? "تایید کد بازیابی"
                : "تایید و ورود"}
          </Button>

          <div className="flex flex-col items-center gap-1.5">
            {state.secondsLeft > 0 ? (
              <p aria-live="polite" className="text-xs font-bold text-muted">
                ارسال مجدد کد تایید تا{" "}
                <span dir="ltr" className="inline-block tabular-nums">
                  {formatCountdown(state.secondsLeft)}
                </span>
              </p>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                isDisabled={isBusy}
                onPress={() =>
                  void sendOtp(
                    state.step === "reset-otp" ? "reset-password" : "login",
                    true,
                  )
                }
                className="h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/10"
              >
                ارسال مجدد کد تایید
              </Button>
            )}

            {state.step === "otp" && state.hasPassword ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                isDisabled={isBusy}
                onPress={() => dispatch({ type: "ENTER_PASSWORD" })}
                className="h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs font-bold text-muted hover:bg-surface hover:text-foreground"
              >
                ورود با رمز عبور
              </Button>
            ) : null}

            {state.step === "reset-otp" ? (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                isDisabled={isBusy}
                onPress={() => dispatch({ type: "ENTER_PASSWORD" })}
                className="h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs font-bold text-muted hover:bg-surface hover:text-foreground"
              >
                بازگشت به ورود با رمز عبور
              </Button>
            ) : null}
          </div>
        </Form>
      ) : null}

      {state.step === "password" ? (
        <Form
          onSubmit={handlePasswordLoginSubmit}
          validationBehavior="aria"
          className="flex w-full flex-col items-center gap-4"
        >
          <TextField
            name="password"
            aria-label="رمز عبور"
            isInvalid={Boolean(state.fieldError)}
            className="w-full space-y-2 text-center"
          >
            <Input
              type="password"
              autoComplete="current-password"
              autoFocus={mode === "page"}
              dir="ltr"
              variant="secondary"
              aria-label="رمز عبور"
              placeholder="رمز عبور خود را وارد کنید"
              value={state.password}
              onChange={(e) =>
                dispatch({ type: "SET_PASSWORD", password: e.target.value })
              }
              className="w-full rounded-xl bg-surface px-4 text-center text-sm font-bold text-foreground placeholder:text-center placeholder:text-field-placeholder"
            />
            {state.fieldError ? (
              <FieldError className="block w-full text-center text-xs font-bold text-danger">
                {state.fieldError}
              </FieldError>
            ) : null}
          </TextField>

          <Button
            type="submit"
            fullWidth
            size="lg"
            variant="primary"
            isDisabled={isBusy || !state.password.trim()}
            className="w-full rounded-xl text-sm font-black"
          >
            {passwordLoginMutation.isPending ? "در حال ورود..." : "ورود"}
          </Button>

          <div className="flex flex-col items-center gap-1 pt-1">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                isDisabled={isBusy}
                onPress={() => void sendOtp("login")}
                className="h-auto! min-h-9! rounded-lg px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/10"
              >
                ورود با کد یکبارمصرف
              </Button>

              <Button
                type="button"
                size="sm"
                variant="ghost"
                isDisabled={isBusy}
                onPress={() => void sendOtp("reset-password")}
                className="h-auto! min-h-9! rounded-lg px-2.5 py-1.5 text-xs font-bold text-muted hover:bg-surface hover:text-foreground"
              >
                فراموشی رمز عبور
              </Button>
            </div>

            {changePhoneButton}
          </div>
        </Form>
      ) : null}

      {state.step === "reset-password" ? (
        <Form
          onSubmit={handleResetPasswordSubmit}
          validationBehavior="aria"
          className="flex w-full flex-col items-center gap-4"
        >
          <TextField
            name="new-password"
            aria-label="رمز عبور جدید"
            isInvalid={Boolean(state.fieldError)}
            className="w-full space-y-2 text-center"
          >
            <Input
              type="password"
              autoComplete="new-password"
              autoFocus={mode === "page"}
              dir="ltr"
              variant="secondary"
              aria-label="رمز عبور جدید"
              placeholder="رمز عبور جدید (حداقل ۶ کاراکتر)"
              value={state.newPassword}
              onChange={(e) =>
                dispatch({ type: "SET_NEW_PASSWORD", value: e.target.value })
              }
              className="w-full rounded-xl bg-surface px-4 text-center text-sm font-bold text-foreground placeholder:text-center placeholder:text-field-placeholder"
            />
          </TextField>

          <TextField
            name="confirm-password"
            aria-label="تکرار رمز عبور جدید"
            isInvalid={Boolean(state.fieldError)}
            className="w-full space-y-2 text-center"
          >
            <Input
              type="password"
              autoComplete="new-password"
              dir="ltr"
              variant="secondary"
              aria-label="تکرار رمز عبور جدید"
              placeholder="تکرار رمز عبور جدید"
              value={state.confirmPassword}
              onChange={(e) =>
                dispatch({
                  type: "SET_CONFIRM_PASSWORD",
                  value: e.target.value,
                })
              }
              className="w-full rounded-xl bg-surface px-4 text-center text-sm font-bold text-foreground placeholder:text-center placeholder:text-field-placeholder"
            />
            {state.fieldError ? (
              <FieldError className="block w-full text-center text-xs font-bold text-danger">
                {state.fieldError}
              </FieldError>
            ) : null}
          </TextField>

          <Button
            type="submit"
            fullWidth
            size="lg"
            variant="primary"
            isDisabled={isBusy}
            className="w-full rounded-xl text-sm font-black"
          >
            {resetPasswordMutation.isPending
              ? "در حال ذخیره رمز..."
              : "ذخیره رمز جدید و ورود"}
          </Button>

          {changePhoneButton}
        </Form>
      ) : null}

      {state.step === "set-password" ? (
        <Form
          onSubmit={handleSetOptionalPasswordSubmit}
          validationBehavior="aria"
          className="flex w-full flex-col items-center gap-4"
        >
          <TextField
            name="optional-password"
            aria-label="رمز عبور (اختیاری)"
            isInvalid={Boolean(state.fieldError)}
            className="w-full space-y-2 text-center"
          >
            <Input
              type="password"
              autoComplete="new-password"
              autoFocus={mode === "page"}
              dir="ltr"
              variant="secondary"
              aria-label="رمز عبور (اختیاری)"
              placeholder="رمز عبور اختیاری (حداقل ۶ کاراکتر)"
              value={state.newPassword}
              onChange={(e) =>
                dispatch({ type: "SET_NEW_PASSWORD", value: e.target.value })
              }
              className="w-full rounded-xl bg-surface px-4 text-center text-sm font-bold text-foreground placeholder:text-center placeholder:text-field-placeholder"
            />
          </TextField>

          <TextField
            name="optional-password-confirm"
            aria-label="تکرار رمز عبور"
            isInvalid={Boolean(state.fieldError)}
            className="w-full space-y-2 text-center"
          >
            <Input
              type="password"
              autoComplete="new-password"
              dir="ltr"
              variant="secondary"
              aria-label="تکرار رمز عبور"
              placeholder="تکرار رمز عبور"
              value={state.confirmPassword}
              onChange={(e) =>
                dispatch({
                  type: "SET_CONFIRM_PASSWORD",
                  value: e.target.value,
                })
              }
              className="w-full rounded-xl bg-surface px-4 text-center text-sm font-bold text-foreground placeholder:text-center placeholder:text-field-placeholder"
            />
            {state.fieldError ? (
              <FieldError className="block w-full text-center text-xs font-bold text-danger">
                {state.fieldError}
              </FieldError>
            ) : null}
          </TextField>

          <Button
            type="submit"
            fullWidth
            size="lg"
            variant="primary"
            isDisabled={isBusy}
            className="w-full rounded-xl text-sm font-black"
          >
            {setPasswordMutation.isPending
              ? "در حال ذخیره..."
              : "ذخیره رمز عبور و ادامه"}
          </Button>

          <Button
            type="button"
            fullWidth
            size="md"
            variant="ghost"
            isDisabled={isBusy}
            onPress={handleSkipOptionalPassword}
            className="h-auto! min-h-10! w-full rounded-xl text-xs font-bold text-muted hover:bg-surface hover:text-foreground"
          >
            رد کردن و ادامه
          </Button>
        </Form>
      ) : null}
    </div>
  );

  if (mode === "modal") {
    return content;
  }

  return (
    <main
      dir="rtl"
      className="flex min-h-dvh w-full items-center justify-center bg-background px-4 py-8"
    >
      {content}
    </main>
  );
}
