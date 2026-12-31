import { PhoneRounded } from "@solar-icons/react-perf/category/call/Linear";
import { Book2 } from "@solar-icons/react-perf/category/school/Linear";
import { Shop } from "@solar-icons/react-perf/category/shopping/Linear";
import { Home2 } from "@solar-icons/react-perf/category/ui/Linear";
import { match } from "ts-pattern";

import type { MainNavigationHref } from "./_main-navigation.constants";

/** The icon of one of the four links. */
export function MainNavigationIcon({ href }: { href: MainNavigationHref }) {
  return match(href)
    .with("/", () => <Home2 size={18} />)
    .with("/shop", () => <Shop size={18} />)
    .with("/blogs", () => <Book2 size={18} />)
    .with("/contact", () => <PhoneRounded size={18} />)
    .exhaustive();
}
