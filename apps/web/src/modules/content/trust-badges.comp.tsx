import Image from "next/image";

import { type TrustBadgeInput, trustBadgeLinks } from "./_trust-badges.util";

export function TrustBadges({ trust }: { trust: TrustBadgeInput }) {
  const badges = trustBadgeLinks(trust);

  if (badges.length === 0) return null;

  return (
    <ul aria-label="نشان‌های اعتماد" className="flex flex-wrap justify-center gap-3 sm:justify-start">
      {badges.map((badge) => (
        <li key={badge.key}>
          {/* The registries verify the badge by the referrer, so it is sent as the origin. */}
          <a
            className="block rounded-xl bg-background p-1"
            href={badge.href}
            referrerPolicy="origin"
            rel="noopener"
            target="_blank"
          >
            <Image
              alt={badge.alt}
              height={80}
              referrerPolicy="origin"
              src={badge.image}
              unoptimized
              width={80}
            />
          </a>
        </li>
      ))}
    </ul>
  );
}
