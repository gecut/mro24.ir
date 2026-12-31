"use client";

import type { ReactNode } from "react";

import { Button } from "@heroui/react";
import { ShieldKeyhole } from "@solar-icons/react-perf/category/security/Linear";

import { BottomSheet } from "@/shared/ui";

export type ProfileSheetProps = {
  children: ReactNode;
  description: string;
  isDisabled: boolean;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: () => void;
  submitLabel: string;
  title: string;
};

/** The sheet that asks for a proof before the number or the first password changes. */
export function ProfileSheet({ children, description, isDisabled, isOpen, onOpenChange, onSubmit, submitLabel, title }: ProfileSheetProps) {
  return (
    <BottomSheet
      closeAriaLabel={`بستن ${title}`}
      description={description}
      footer={
        <div className="flex w-full items-center gap-2">
          <Button
            className="shrink-0 rounded-lg bg-foreground px-4 text-xs font-bold text-background hover:bg-foreground/90 sm:text-sm"
            onPress={() => onOpenChange(false)}
            size="md"
            variant="secondary"
          >
            انصراف
          </Button>
          <Button className="rounded-lg text-xs font-bold sm:text-sm" fullWidth isDisabled={isDisabled} onPress={onSubmit} size="md" variant="primary">
            {submitLabel}
          </Button>
        </div>
      }
      fullHeight
      icon={<ShieldKeyhole size={17} />}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="sm"
      title={title}
    >
      {children}
    </BottomSheet>
  );
}
