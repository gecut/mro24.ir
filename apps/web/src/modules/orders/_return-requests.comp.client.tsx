"use client";

import { Chip } from "@heroui/react";
import { returnReasonLabels, type ReturnStatus, returnStatusLabels } from "@repo/contracts/return-labels";

import { formatDate, formatNumber } from "@/shared/lib";
import { CdnImage } from "@/shared/ui";

import type { OrderReturn } from "./_api.types";

export type ReturnRequestsProps = {
  photoUrl: (photoId: OrderReturn["photoIds"][number]) => string;
  requests: OrderReturn[];
};

const statusClasses: Record<ReturnStatus, string> = {
  approved: "bg-primary! text-primary-foreground!",
  closed: "bg-default/30! text-foreground!",
  pending: "bg-amber-400! text-zinc-950!",
  rejected: "bg-red-600! text-white!",
};

/** The return requests of an order as the customer follows them: status, their words and photos, and the reply of the shop. */
export function ReturnRequests({ photoUrl, requests }: ReturnRequestsProps) {
  return (
    <ul aria-label="درخواست‌های ثبت‌شده" className="space-y-2">
      {requests.map((request) => (
        <li key={String(request.id)} className="space-y-1.5 rounded-lg bg-default/60 p-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <p className="font-extrabold break-words text-foreground">
              {request.item.title}
              {request.item.variantTitle ? ` (${request.item.variantTitle}) × ${formatNumber(request.quantity)}` : ` × ${formatNumber(request.quantity)}`}
            </p>
            <Chip className={`shrink-0 rounded-lg px-3 py-1 text-xs font-bold ${statusClasses[request.status]}`} size="sm" variant="primary">
              {returnStatusLabels[request.status]}
            </Chip>
          </div>
          <p className="text-[11px] text-muted">
            {formatDate(request.createdAt)}، {returnReasonLabels[request.reason]}
          </p>
          <p className="leading-relaxed break-words whitespace-pre-line text-foreground">{request.description}</p>
          {request.outcome ? <p className="leading-relaxed break-words whitespace-pre-line text-foreground">نتیجه: {request.outcome}</p> : null}
          {request.staffReply ? <p className="leading-relaxed break-words whitespace-pre-line text-foreground">پاسخ فروشگاه: {request.staffReply}</p> : null}
          {request.photoIds.length > 0 ? (
            <ul aria-label="عکس‌های درخواست" className="flex flex-wrap gap-2">
              {request.photoIds.map((photoId, index) => (
                <li key={String(photoId)}>
                  <a
                    aria-label={`عکس ${formatNumber(index + 1)}، در صفحه تازه باز می‌شود`}
                    className="relative block size-16 overflow-hidden rounded-lg"
                    href={photoUrl(photoId)}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <CdnImage alt="" className="object-cover" fill sizes="4rem" src={photoUrl(photoId)} />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
