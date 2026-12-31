"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { match } from "ts-pattern";

export type AuthGhostButtonProps = {
  children: ReactNode;
  isDisabled: boolean;
  onPress: () => void;
  tone: "brand" | "muted" | "strong";
};

/** A quiet way to another step of the sign-in. */
export function AuthGhostButton({ children, isDisabled, onPress, tone }: AuthGhostButtonProps) {
  const look = match(tone)
    .with("brand", () => "font-bold text-primary hover:bg-primary/10")
    .with("muted", () => "font-bold text-muted hover:bg-surface hover:text-foreground")
    .with("strong", () => "font-extrabold text-foreground hover:bg-surface")
    .exhaustive();

  return (
    <Button className={`h-auto! min-h-9! rounded-lg px-3 py-1.5 text-xs ${look}`} isDisabled={isDisabled} onPress={onPress} size="sm" variant="ghost">
      {children}
    </Button>
  );
}
