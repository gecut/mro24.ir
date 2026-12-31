import { Button } from "@heroui/react";

export type CartLoadErrorProps = { onRetry: () => void };

/** The cart never loaded: says so and offers another try instead of an empty cart. */
export function CartLoadError({ onRetry }: CartLoadErrorProps) {
  return (
    <div className="flex w-full flex-col items-center justify-center gap-4 rounded-3xl bg-default/60 p-6">
      <p className="text-base font-extrabold text-foreground" role="alert">
        سبد خرید بارگذاری نشد
      </p>
      <Button className="rounded-lg px-6 text-sm font-bold" onPress={onRetry} variant="primary">
        تلاش دوباره
      </Button>
    </div>
  );
}
