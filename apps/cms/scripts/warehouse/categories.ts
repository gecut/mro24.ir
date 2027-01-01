/** The categories of the shop and the groups of the warehouse that belong to each, in the order of the shop. */
const categoryGroups = [
  { groups: ["مواد غذایی", "روغن", "تخم مرغ"], title: "خواربار", },
  { groups: ["لبنیات"], title: "لبنیات", },
  { groups: ["نوشیدنی", "کافی و نسکافه"], title: "نوشیدنی", },
  { groups: ["خشکبار", "چیپس و پفک"], title: "تنقلات و خشکبار", },
  { groups: ["مواد پروتئینی", "مواد غذایی کنسروی"], title: "پروتئینی و کنسرو", },
  { groups: ["ترشیجات و مربا"], title: "چاشنی، ترشی و مربا", },
  { groups: ["بستنی"], title: "بستنی", },
  { groups: ["بهداشتی"], title: "بهداشتی", },
  { groups: ["اشپزخانه", "اسباب بازی", "تحریر", "لوازم جانبی و الکتریکی"], title: "خانه و سرگرمی", },
] as const;

/** Groups that say nothing about the goods: staff choose the category. */
const unsortedGroups = ["متفرقه", "گروه پیش فرض", "شل"];

/** Nobody has confirmed yet that the shop may sell these online, so they get no category and are never published here. */
export const restrictedGroups: readonly string[] = ["دخانیات"];

export const shopCategories: readonly { title: string }[] = categoryGroups;

const categoryOf = new Map<string, null | string>([
  ...categoryGroups.flatMap(({ groups, title }) => groups.map((group) => [group, title] as const)),
  ...[...unsortedGroups, ...restrictedGroups].map((group) => [group, null] as const),
]);

/** The category of a group; null when staff must choose; undefined for a group that nobody has mapped. */
export function categoryOfGroup(group: string): null | string | undefined {
  return categoryOf.get(group);
}
