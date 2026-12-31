import { BRAND_NAME } from "@/shared/lib";

/**
 * The full-screen notice shown in place of the whole storefront when the vendor has suspended this deployment. It renders
 * on the server, on the white page ground of the root layout, with design tokens only and no link into the shop.
 */
export function SuspendedPage() {
  return (
    <div className="site-container grid page-state-min-height place-items-center pt-header-clear">
      <section className="max-w-xl text-center">
        <h1 className="type-display">{BRAND_NAME} موقتاً در دسترس نیست</h1>
        <p className="mt-4 type-body text-muted">این فروشگاه در حال حاضر غیرفعال است. لطفاً بعداً دوباره سر بزنید.</p>
      </section>
    </div>
  );
}
