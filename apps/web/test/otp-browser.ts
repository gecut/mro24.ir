type Request = { otp: { transport: string[] }; signal: AbortSignal };
type Pending = Request & { fail: (error: unknown) => void; receive: (code: string) => void };

/** Gives the browser of a test the WebOTP API. Call it while the page is drawn, before its effects run. */
export function otpBrowser() {
  const requests: Pending[] = [];
  const get = ({ otp, signal }: Request) => new Promise((resolve, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason as Error));
    requests.push({ fail: reject, otp, receive: (code) => resolve({ code, type: "otp" }), signal });
  });

  return {
    install: () => {
      Object.defineProperty(window, "OTPCredential", { configurable: true, value: class {} });
      Object.defineProperty(window.navigator, "credentials", { configurable: true, value: { get } });
    },
    requests,
  };
}
