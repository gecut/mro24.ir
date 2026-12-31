import { ArrowRight } from "@solar-icons/react-perf/category/arrows/Linear";
import Image from "next/image";
import Link from "next/link";

import { BRAND_NAME, brandAssets } from "@/shared/lib";

import { AuthHeading, type AuthHeadingProps } from "./_heading.comp";

type AuthShellProps = {
  children: React.ReactNode;
  /** The page heading; a page whose heading follows its steps renders `AuthHeading` itself. */
  heading?: AuthHeadingProps;
};

/**
 * The page around every auth step: one narrow column in the middle of the white page, with the logo as the way home, the
 * heading of the step, its form, and a quiet way back to the shop. No card: the grey fields are the only planes.
 */
export function AuthShell({ children, heading }: AuthShellProps) {
  return (
    // Top-aligned on a phone, so the keyboard never pushes the field out of view; centred above.
    <main
      className="site-container grid min-h-svh content-start justify-items-center pt-16 pb-10 sm:content-center sm:pt-10"
      id="main-content"
    >
      <div className="form-card grid w-full max-w-sm gap-6 [--form-card-field:var(--surface-secondary)]">
        <Link
          aria-label={`صفحه اصلی ${BRAND_NAME}`}
          className="duration-fast justify-self-center transition-opacity pointer-fine:hover:opacity-85"
          href="/"
        >
          <Image alt="" height={56} src={brandAssets.logo} unoptimized width={56} />
        </Link>
        {heading ? <AuthHeading {...heading} /> : null}
        {children}
        <Link
          className="group text-muted pointer-fine:hover:text-foreground type-caption min-h-control-sm duration-fast ease-standard flex items-center gap-1.5 justify-self-center px-3 font-semibold transition-colors"
          href="/"
        >
          <ArrowRight
            aria-hidden="true"
            className="duration-base ease-standard size-4 transition-transform motion-safe:pointer-fine:group-hover:translate-x-0.5"
          />
          <span>بازگشت به فروشگاه</span>
        </Link>
      </div>
    </main>
  );
}
