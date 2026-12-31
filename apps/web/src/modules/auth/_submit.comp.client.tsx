"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";

/** The one main button of a step. */
export function AuthSubmit({ children, isDisabled }: { children: ReactNode; isDisabled: boolean }) {
  return (
    <Button className="w-full rounded-xl text-sm font-black" fullWidth isDisabled={isDisabled} size="lg" type="submit" variant="primary">
      {children}
    </Button>
  );
}
