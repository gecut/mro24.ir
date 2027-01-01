"use client";

import { Button } from "@heroui/react";

export type OrderSheetFooterProps = {
  closeLabel: string;
  /** Without it the sheet is only read. */
  confirm?: { isDanger?: boolean; isDisabled: boolean; label: string; onPress: () => void };
  onClose: () => void;
};

/** The two buttons under every sheet of an order. */
export function OrderSheetFooter({ closeLabel, confirm, onClose }: OrderSheetFooterProps) {
  return (
    <div className="flex w-full items-center gap-2">
      <Button
        className="shrink-0 rounded-lg bg-foreground px-4 text-xs font-bold text-background hover:bg-foreground/90 sm:text-sm"
        onPress={onClose}
        size="md"
        variant="secondary"
      >
        {closeLabel}
      </Button>
      {confirm ? (
        <Button
          className="rounded-lg text-xs font-bold sm:text-sm"
          fullWidth
          isDisabled={confirm.isDisabled}
          onPress={confirm.onPress}
          size="md"
          variant={confirm.isDanger ? "danger" : "primary"}
        >
          {confirm.label}
        </Button>
      ) : null}
    </div>
  );
}
