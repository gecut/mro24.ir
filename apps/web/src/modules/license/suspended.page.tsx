import { BRAND_NAME } from "@/shared/lib";

/**
 * The full-screen notice shown in place of the whole storefront when the vendor has suspended this deployment. It renders
 * on the server, on the white page ground of the root layout, with design tokens only and no link into the shop.
 */
export function SuspendedPage() {
  return (
    <div className="mx-auto grid min-h-dvh max-w-7xl place-items-center px-4 sm:px-6">
      <section className="max-w-xl text-center">
        <h1 className="text-2xl font-black text-foreground sm:text-3xl">{BRAND_NAME} موقتاً در دسترس نیست</h1>
        <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">این فروشگاه در حال حاضر غیرفعال است. لطفاً بعداً دوباره سر بزنید.</p>
      </section>
    </div>
  );
}
