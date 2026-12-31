"use client";

import { BottomSheet } from "@/components/ui/BottomSheet";
import type { AuthModalOptions, AuthUser } from "@/types/auth";
import { AuthFlow } from "./AuthFlow";

interface AuthModalProps {
  isOpen: boolean;
  options: AuthModalOptions | null;
  onClose: () => void;
  onAuthenticated: (result: { user: AuthUser; isNewUser: boolean }) => void;
}

export function AuthModal({
  isOpen,
  options,
  onClose,
  onAuthenticated,
}: AuthModalProps) {
  return (
    <BottomSheet
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title="حساب کاربری مستر اُ"
      size="sm"
      hideHeaderTitle
      fullHeight
      closeAriaLabel="بستن پنجره ورود"
    >
      {isOpen ? (
        <AuthFlow
          mode="modal"
          initialPhone={options?.initialPhone}
          redirectTo={options?.redirectTo}
          reasonMessage={options?.reason}
          onSuccess={onAuthenticated}
        />
      ) : null}
    </BottomSheet>
  );
}
