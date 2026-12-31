import { normalizePersianText } from "@nexload-sdk/persian/text";

const CITY_WORD = /^شهر\s+/u;
const SPACES_AND_JOINERS = /[\s\u200C\u200D]/gu;

/** The name of a city as it is compared: «شهر اسلام شهر», «اسلام‌شهر» and «اسلامشهر» are one city. */
export function cityKey (name: string): string {
  return normalizePersianText(name).replace(CITY_WORD, "")
    .replace(SPACES_AND_JOINERS, "");
}
