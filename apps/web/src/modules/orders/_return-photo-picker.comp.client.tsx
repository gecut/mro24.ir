"use client";

import { Spinner } from "@heroui/react";
import { orderReturnBounds } from "@repo/contracts/return-labels";
import { CloseCircle } from "@solar-icons/react-perf/category/ui/Linear";
import { CameraAdd } from "@solar-icons/react-perf/category/video/Linear";
import { useId } from "react";
import { Button, FileTrigger } from "react-aria-components";

import { formatNumber } from "@/shared/lib";
import { CdnImage } from "@/shared/ui";

import type { ReturnPhotos } from "./_return.types";

export type ReturnPhotoPickerProps = {
  isDisabled: boolean;
  photos: ReturnPhotos;
};

/** Up to three photos with their previews. The three places keep their size, so nothing moves while a photo is prepared. */
export function ReturnPhotoPicker({ isDisabled, photos: { add, canAdd, notice, photos, remove } }: ReturnPhotoPickerProps) {
  const labelId = useId();

  return (
    <div aria-labelledby={labelId} className="space-y-1.5" role="group">
      <p className="text-xs font-bold text-foreground" id={labelId}>
        عکس (اختیاری، تا {formatNumber(orderReturnBounds.photos)} عکس)
      </p>
      <ul className="grid grid-cols-3 gap-2">
        {photos.map(({ id, ready }, index) => (
          <li key={id} aria-busy={ready === null} className="relative grid aspect-square place-items-center overflow-hidden rounded-lg bg-default/60">
            {ready ? (
              <CdnImage alt={`عکس ${formatNumber(index + 1)}`} className="object-cover" fill sizes="9rem" src={ready.previewUrl} />
            ) : (
              <Spinner aria-label="در حال آماده‌سازی عکس" size="sm" />
            )}
            <button
              aria-label={`حذف عکس ${formatNumber(index + 1)}`}
              className="absolute end-1 top-1 z-10 flex size-8 cursor-pointer items-center justify-center rounded-lg bg-background/95 text-foreground disabled:opacity-60"
              disabled={isDisabled}
              onClick={() => remove(id)}
              type="button"
            >
              <CloseCircle size={18} />
            </button>
          </li>
        ))}
        {canAdd ? (
          <li className="aspect-square">
            <FileTrigger acceptedFileTypes={["image/*"]} allowsMultiple onSelect={(files) => add([...(files ?? [])])}>
              <Button
                className="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-lg bg-default/60 text-[11px] font-bold text-foreground transition-colors hover:bg-default/30"
                isDisabled={isDisabled}
              >
                <CameraAdd className="text-primary" size={22} />
                افزودن عکس
              </Button>
            </FileTrigger>
          </li>
        ) : null}
      </ul>
      {notice ? (
        <p className="text-xs font-bold text-danger" role="alert">
          {notice.text}
        </p>
      ) : null}
    </div>
  );
}
