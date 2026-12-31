import { normalizePersianText } from "@nexload-sdk/persian/text";

export type BrandProposal = { count: number; name: string };

const MINIMUM_PRODUCTS = 5;
/** The names of the warehouse start with the brand: «کاله شیر کم چرب». A word that mostly stands later is a kind of goods. */
const MINIMUM_LEAD = 0.7;
/** From this share on, the second word belongs to the brand, as in «چی توز». */
const PAIR_SHARE = 0.9;

function countWords(lists: Iterable<readonly string[]>): Map<string, number> {
  const counts = new Map<string, number>();

  for (const words of lists) for (const word of new Set(words)) counts.set(word, (counts.get(word) ?? 0) + 1);

  return counts;
}

/** Words that look like brands, the most used first. A guess for staff: nothing is created from it. */
export function proposeBrands(names: readonly string[]): BrandProposal[] {
  const lists = names.map((name) => normalizePersianText(name).split(" ").filter((word) => /^\p{L}{2,}$/u.test(word)));
  const everywhere = countWords(lists);
  const leading = countWords(lists.map(([first]) => (first === undefined ? [] : [first])));

  return [...leading]
    .filter(([word, count]) => count >= MINIMUM_PRODUCTS && count / (everywhere.get(word) ?? count) >= MINIMUM_LEAD)
    .map(([word, count]) => {
      const seconds = countWords(lists.filter(([first, second]) => first === word && second !== undefined).map(([, second = ""]) => [second]));
      const [pair] = [...seconds].toSorted(([, first], [, second]) => second - first);

      return { count, name: pair !== undefined && pair[1] / count >= PAIR_SHARE ? `${word} ${pair[0]}` : word, };
    })
    .toSorted((first, second) => second.count - first.count || first.name.localeCompare(second.name, "fa"));
}
