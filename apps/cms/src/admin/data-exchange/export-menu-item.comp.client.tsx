"use client";

import type { Where } from "payload";

import { PopupList, toast, useAuth, useListQuery, useSelection } from "@payloadcms/ui";

import { formatJalaliPattern } from "@nexload-sdk/persian/date";

import { downloadList } from "./_exchange.adapter";

type ExportMenuItemProps = {
  collectionSlug: string;
  /** Personal data: an employee does not see the entry. The server checks it again. */
  isAdminOnly: boolean;
};

const isNarrow = (where: undefined | Where): where is Where => JSON.stringify(where ?? {}).includes('":{"');

/** The entries of the menu of a list that download it: all of it, and the part that is chosen or filtered now. */
export function ExportMenuItem({ collectionSlug, isAdminOnly }: ExportMenuItemProps) {
  const { user } = useAuth();
  const { query } = useListQuery();
  const { selectAll, selected } = useSelection();
  const chosen = [...selected].filter(([, isChosen]) => isChosen).map(([id]) => id);

  if (isAdminOnly && user?.role !== "admin") return null;
  const download = async (where: Where) => {
    const day = formatJalaliPattern(new Date(), "yyyy-MM-dd", { digits: "latin" }) ?? "";

    try {
      await downloadList(collectionSlug, where, `${collectionSlug}-${day}.csv`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "فایل ساخته نشد. دوباره تلاش کنید.");
    }
  };

  return (
    <>
      {chosen.length > 0 && selectAll !== "allAvailable" && (
        <PopupList.Button onClick={() => void download({ id: { in: chosen } })}>خروجی از موارد انتخاب‌شده</PopupList.Button>
      )}
      {!query.search && isNarrow(query.where) && (
        <PopupList.Button onClick={() => void download(query.where ?? {})}>خروجی با فیلتر فعلی</PopupList.Button>
      )}
      <PopupList.Button onClick={() => void download({})}>خروجی از همه (CSV)</PopupList.Button>
    </>
  );
}
