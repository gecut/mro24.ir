"use client";

import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";

import { BottomSheet } from "@/shared/ui";

import type { OrderCard } from "./card.feature.client";

import { cancelReasonBounds } from "./_cancel-reason.util";
import { OrderSheetFooter } from "./_sheet-footer.comp.client";
import { OrderTextArea } from "./_text-area.comp.client";

export type OrderCancelSheetProps = {
  cancel: OrderCard["cancel"];
  isOpen: boolean;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  orderNumber: string;
};

export function OrderCancelSheet({ cancel, isOpen, isPending, onOpenChange, orderNumber }: OrderCancelSheetProps) {
  return (
    <BottomSheet
      closeAriaLabel="بستن فرم لغو سفارش"
      description={cancel.explanation}
      footer={
        <OrderSheetFooter
          closeLabel="انصراف"
          confirm={{
            isDanger: true,
            isDisabled: isPending,
            label: isPending ? "در حال ثبت..." : "لغو سفارش",
            onPress: () => void cancel.run().then((isDone) => {
              if (isDone) onOpenChange(false);
            }),
          }}
          onClose={() => onOpenChange(false)}
        />
      }
      fullHeight
      icon={<CloseCircle size={17} />}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="sm"
      title={`لغو سفارش ${orderNumber}`}
    >
      <OrderTextArea
        label="دلیل لغو سفارش"
        maxLength={cancelReasonBounds.maxLength}
        name="cancel-reason"
        onChange={cancel.setReason}
        value={cancel.reason}
      />
    </BottomSheet>
  );
}
