import { shopIdentity } from "@repo/contracts/shop-identity";
import Image from "next/image";
import Link from "next/link";

import { brandAssets } from "@/shared/lib";

export type BrandLinkProps = {
  /** `phone`: the first row of the phone, the logo at the start and the Latin name at the end. `bar`: the logo alone. */
  place: "bar" | "phone";
  storeName: string;
};

/** The logo as the way home. */
export function BrandLink({ place, storeName }: BrandLinkProps) {
  const isPhone = place === "phone";

  return (
    <Link
      aria-label={`صفحه اصلی ${storeName}`}
      className={
        isPhone
          ? "flex h-14 items-center justify-between gap-2.5 lg:hidden"
          : "duration-fast hidden shrink-0 transition-opacity lg:block pointer-fine:hover:opacity-85"
      }
      href="/"
    >
      <Image alt="" height={44} src={brandAssets.logo} unoptimized width={44} />
      {isPhone ? (
        <span aria-hidden="true" className="type-section-title grid justify-items-end leading-none" dir="ltr">
          <span className="text-accent">{shopIdentity.latin.name}</span>
          <span className="type-body font-extrabold leading-none">{shopIdentity.latin.kind}</span>
        </span>
      ) : null}
    </Link>
  );
}
