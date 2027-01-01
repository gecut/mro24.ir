import { toEnglishDigits, toPersianDigits } from "@nexload-sdk/persian/digits";

/** Each measure with the ways in which the warehouse writes it, the longer ones first. */
const amounts = {
  "کیلوگرم": ["کیلوگرمی", "کیلوگرم", "کیلویی", "کیلو"],
  "گرم": ["گرمی", "گرم", "گ"],
  "لیتر": ["لیتری", "لیتر"],
  "میلی‌لیتر": ["میلی لیتری", "میلی لیتر", "میلی‌لیتری", "میلی‌لیتر", "میلی", "میل", "سی سی", "سی‌سی"],
} as const;
const counts = {
  "برگ": ["برگی", "برگ"],
  "عدد": ["عددی", "عدد", "تایی"],
} as const;

function measuresIn(text: string, units: Record<string, readonly string[]>): string[] {
  return Object.entries(units).flatMap(([unit, spellings]) => {
    // A number beside a sign of calculation, as in «2*100 گرم», is only a part of the content.
    const pattern = new RegExp(`(?<![\\d./*+×-])(\\d+(?:[./]\\d+)?)\\s*(?:${spellings.join("|")})(?![\\p{L}\\d])(?!\\s*[*+×])`, "gu");

    return [...text.matchAll(pattern)].flatMap(([, number = ""]) => {
      // «1/5 لیتری» is one and a half.
      const value = Number(number.replace("/", "."));

      return value > 0 ? [`${toPersianDigits(value)} ${unit}`] : [];
    });
  });
}

/** The net content that a name states, such as «۱.۵ لیتر»; null when it states none, or more than one. */
export function netContentOf(name: string): null | string {
  const text = toEnglishDigits(name);

  // A sign between two numbers makes any single one of them a half truth.
  if (/\d\s*[*×+]\s*\d/u.test(text)) return null;
  const measured = measuresIn(text, amounts);

  if (measured.length > 0) return measured.length === 1 ? measured[0] ?? null : null;
  const counted = measuresIn(text, counts);

  return counted.length === 1 ? counted[0] ?? null : null;
}
