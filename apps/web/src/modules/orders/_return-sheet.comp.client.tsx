"use client";

import { orderReturnBounds } from "@repo/contracts/return-labels";
import { RestartCircle } from "@solar-icons/react-perf/category/arrows/Linear";

import { formatNumber } from "@/shared/lib";
import { BottomSheet, QuantityCounter } from "@/shared/ui";

import type { OrderDetail, ReturnOptions } from "./_api.types";
import type { OrderReturns } from "./returns.feature.client";

import { OrderChoices } from "./_choices.comp.client";
import { ReturnPhotoPicker } from "./_return-photo-picker.comp.client";
import { OrderSheetFooter } from "./_sheet-footer.comp.client";
import { OrderTextArea } from "./_text-area.comp.client";
import { useOrderReturnForm } from "./return-form.feature.client";

export type ReturnSheetProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  options: ReturnOptions;
  order: Pick<OrderDetail, "number" | "returns">;
  returns: OrderReturns;
};

/** One request for one item of the order. The conditions of the shop and the deadline come before the first question. */
export function ReturnSheet({ isOpen, onOpenChange, options, order, returns }: ReturnSheetProps) {
  const form = useOrderReturnForm({ ...returns.formContext, options });
  const { conditions, errors, isPending, isPreparing, item, items, notice, refusedItems, values } = form;

  async function send() {
    if ((await form.send()) !== "open") onOpenChange(false);
  }

  return (
    <BottomSheet
      closeAriaLabel="بستن فرم مرجوعی"
      description={conditions.deadline ?? "برای هر کالا یک درخواست جدا بفرستید."}
      footer={
        <OrderSheetFooter
          closeLabel="انصراف"
          confirm={{
            isDisabled: isPending || isPreparing,
            label: isPreparing ? "در حال آماده‌سازی عکس..." : isPending ? "در حال ارسال..." : "ثبت درخواست",
            onPress: () => void send(),
          }}
          onClose={() => onOpenChange(false)}
        />
      }
      fullHeight
      icon={<RestartCircle size={17} />}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="sm"
      title={`درخواست مرجوعی سفارش ${order.number}`}
    >
      <div className="space-y-4">
        {conditions.text ? <p className="rounded-xl bg-default/60 p-4 text-xs leading-relaxed whitespace-pre-line text-muted">{conditions.text}</p> : null}

        <OrderChoices
          error={errors.itemId}
          isDisabled={isPending}
          label="کدام کالا را بازمی‌گردانید؟"
          onChange={form.setItem}
          options={items.map(({ id, returnableQuantity, title, variantTitle }) => ({
            hint: `${formatNumber(returnableQuantity)} عدد`,
            id: String(id),
            label: variantTitle ? `${title} (${variantTitle})` : title,
          }))}
          value={values.itemId || null}
        />
        {refusedItems.length > 0 ? (
          <ul className="space-y-1 text-[11px] leading-relaxed text-muted">
            {refusedItems.map(({ item: refused, text }) => (
              <li key={String(refused.id)} className="break-words">
                {refused.variantTitle ? `${refused.title} (${refused.variantTitle})` : refused.title}: {text}
              </li>
            ))}
          </ul>
        ) : null}

        {item && form.asksForQuantity ? (
          <div className="flex items-center justify-between gap-2.5">
            <span className="text-xs font-bold text-foreground">تعداد (از {formatNumber(item.returnableQuantity)} عدد)</span>
            <QuantityCounter ariaLabel="تعداد کالایی که بازمی‌گردانید" className="w-36" maxValue={item.returnableQuantity} minValue={1} onChange={form.setQuantity} value={values.quantity} />
          </div>
        ) : null}

        <OrderChoices error={errors.reason} isDisabled={isPending} label="دلیل مرجوعی" onChange={form.setReason} options={form.reasons} value={values.reason} />

        <OrderTextArea
          error={errors.description}
          isDisabled={isPending}
          label="توضیح"
          maxLength={orderReturnBounds.description.maxLength}
          name="return-description"
          onChange={form.setDescription}
          placeholder="هرچه دقیق‌تر بنویسید، زودتر پاسخ می‌گیرید."
          value={values.description}
        />

        <ReturnPhotoPicker isDisabled={isPending} photos={form.photos} />

        {notice ? (
          <p className={`text-xs font-bold ${notice.tone === "danger" ? "text-danger" : "text-muted"}`} role="alert">
            {notice.text}
          </p>
        ) : null}
      </div>
    </BottomSheet>
  );
}
