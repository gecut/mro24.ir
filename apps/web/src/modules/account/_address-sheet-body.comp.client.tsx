"use client";

import { Button } from "@heroui/react";
import { MapPointAdd } from "@solar-icons/react-perf/category/map/Linear";
import { match } from "ts-pattern";

import { BottomSheet, showToast } from "@/shared/ui";

import type { AddressSheetProps } from "./address-sheet.comp.client";

import { AddressField } from "./_address-field.comp.client";
import { AddressMap } from "./_address-map.comp.client";
import { useAddressForm } from "./address-form.feature.client";

type SheetTexts = { closeLabel: string; description: string; missing: string; needsLabel: boolean; placeholder: string; save: string; title: string };

/** Each place asks for an address in its own words. Without the map nothing speaks of it. */
function sheetTexts({ address, mapKey, place }: Pick<AddressSheetProps, "address" | "mapKey" | "place">): SheetTexts {
  return match(place)
    .with("dashboard", () => ({
      closeLabel: "بستن فرم آدرس",
      description: mapKey
        ? "موقعیت را روی نقشه انتخاب کنید یا نشانی دقیق تحویل سفارش را وارد نمایید."
        : "نشانی دقیق تحویل سفارش را وارد نمایید.",
      missing: "لطفاً عنوان، شهر و نشانی کامل را وارد کنید.",
      needsLabel: true,
      placeholder: "نشانی کامل پستی",
      save: address ? "به‌روزرسانی آدرس" : "ذخیره آدرس جدید",
      title: address ? "ویرایش آدرس انتخاب‌شده" : "افزودن آدرس جدید",
    }))
    .with("checkout", () => ({
      closeLabel: "بستن فرم آدرس",
      description: mapKey ? "موقعیت را روی نقشه انتخاب کنید یا نشانی دقیق تحویل را وارد نمایید." : "نشانی دقیق تحویل را وارد نمایید.",
      missing: "لطفاً شهر و نشانی کامل را وارد کنید.",
      needsLabel: false,
      placeholder: "نشانی کامل پستی",
      save: "ذخیره و انتخاب آدرس",
      title: "ثبت آدرس جدید",
    }))
    .with("header", () => ({
      closeLabel: "بستن انتخابگر آدرس",
      description: mapKey ? "پین را روی موقعیت دقیق قرار دهید تا نشانی به‌صورت خودکار دریافت شود." : "نشانی دقیق تحویل را وارد نمایید.",
      missing: mapKey ? "لطفاً موقعیت روی نقشه یا نشانی کامل را وارد کنید." : "لطفاً شهر و نشانی کامل را وارد کنید.",
      needsLabel: false,
      placeholder: "خیابان، کوچه، پلاک، واحد",
      save: "ذخیره و انتخاب آدرس",
      title: mapKey ? "ثبت آدرس از روی نقشه" : "ثبت آدرس جدید",
    }))
    .exhaustive();
}

/** The form of one address with its own state; a new opening starts it anew. */
export function AddressSheetBody({ address = null, isOpen, mapKey, onOpenChange, onSaved, place }: AddressSheetProps) {
  const texts = sheetTexts({ address, mapKey, place });
  const form = useAddressForm({
    address,
    hasMap: mapKey !== null,
    missing: texts.missing,
    needsLabel: texts.needsLabel,
    onSaved: (saved) => {
      onOpenChange(false);
      onSaved(saved);
    },
    tell: showToast,
  });

  return (
    <BottomSheet
      closeAriaLabel={texts.closeLabel}
      description={texts.description}
      footer={
        <div className="flex w-full items-center gap-2">
          <Button
            className="shrink-0 rounded-lg bg-foreground px-4 text-xs font-bold text-background hover:bg-foreground/90 sm:text-sm"
            onPress={() => onOpenChange(false)}
            size="md"
            variant="secondary"
          >
            بازگشت
          </Button>
          <Button className="rounded-lg text-xs font-bold sm:text-sm" fullWidth isDisabled={form.isSaving} onPress={() => void form.save()} size="md" variant="primary">
            {texts.save}
          </Button>
        </div>
      }
      fullHeight
      icon={<MapPointAdd size={17} />}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      size="md"
      title={texts.title}
    >
      <div className="space-y-3">
        {mapKey === null ? null : <AddressMap form={form} mapKey={mapKey} />}

        <div className="space-y-2.5 rounded-2xl bg-default/60 p-3">
          <div className="grid grid-cols-2 gap-2.5">
            <AddressField label="عنوان آدرس" name="address-label" onChange={(value) => form.change("label", value)} placeholder="مثلاً منزل" value={form.values.label} />
            <AddressField label="شهر و محله" name="address-city" onChange={(value) => form.change("city", value)} placeholder="مثلاً تهران" value={form.values.city} />
          </div>
          <AddressField
            label="نشانی کامل پستی"
            name="address-line"
            onChange={(value) => form.change("addressLine", value)}
            placeholder={texts.placeholder}
            value={form.values.addressLine}
          />
        </div>
      </div>
    </BottomSheet>
  );
}
