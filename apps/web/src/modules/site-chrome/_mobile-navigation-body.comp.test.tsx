import assert from "node:assert/strict";
import test from "node:test";

import { renderToStaticMarkup } from "react-dom/server";

import { MobileNavigationBody } from "./_mobile-navigation-body.comp";
import { MobileNavigationFooter } from "./_mobile-navigation-footer.comp";

const categories = [
  { id: 1, image: null, parentId: null, slug: "hats", title: "کلاه" },
  { id: 2, image: null, parentId: null, slug: "scarves", title: "شال" },
];
const navigation = [
  { label: "فروشگاه", newTab: false, url: "/shop" },
  { label: "درباره ما", newTab: false, url: "/about-us" },
];

function render(pathname: string) {
  return renderToStaticMarkup(
    <MobileNavigationBody
      categories={categories}
      navigation={navigation}
      onNavigate={() => {}}
      pathname={pathname}
    />,
  );
}

test("the menu lists the pages, then the categories, and has no search form", () => {
  const html = render("/");
  const pages = html.indexOf('aria-label="صفحه‌ها"');
  const page = html.indexOf('href="/about-us"');
  const category = html.indexOf('href="/shop/c/hats"');
  const signature = html.indexOf("Powered by GecutWeb");

  assert.ok(pages >= 0 && pages < page, "the page links sit in the page list");
  assert.ok(page < category, "the categories come after the page links");
  // Flat: spacing, not a divider line, separates the groups.
  assert.doesNotMatch(html, /<hr/);
  assert.ok(category < signature, "the signature closes the drawer");
  assert.doesNotMatch(html, /<form/);
  assert.doesNotMatch(html, /name="q"/);
});

test("the categories are compact text links with no photos", () => {
  const html = render("/");
  const categories = html.slice(html.indexOf('aria-label="دسته‌ها"'));

  assert.doesNotMatch(categories.slice(0, categories.indexOf("Powered by")), /<img/);
});

test("the foot of the menu links a guest to /auth and a signed-in shopper to /profile by name, and counts the cart", () => {
  const foot = (userName: string | null, cartCount: number) =>
    renderToStaticMarkup(<MobileNavigationFooter cartCount={cartCount} onNavigate={() => {}} userName={userName} />);

  assert.match(foot(null, 0), /<a[^>]*href="\/auth"[^>]*>(?:(?!<\/a>).)*ورود یا ثبت‌نام/);
  assert.match(foot(null, 0), /<a[^>]*aria-label="سبد خرید"[^>]*href="\/cart"/);

  const signedIn = foot("مریم", 3);

  assert.match(signedIn, /<a[^>]*href="\/profile"[^>]*>(?:(?!<\/a>).)*مریم/);
  assert.doesNotMatch(signedIn, /ورود یا ثبت‌نام/);
  assert.match(signedIn, /سبد خرید، ۳ کالا در سبد/);
});

test("the current category tile is marked current", () => {
  const html = render("/shop/c/hats");

  assert.match(
    html,
    /<a[^>]*aria-current="page"[^>]*href="\/shop\/c\/hats"|<a[^>]*href="\/shop\/c\/hats"[^>]*aria-current="page"/,
  );
  assert.doesNotMatch(
    html,
    /<a[^>]*href="\/shop\/c\/scarves"[^>]*aria-current/,
  );
});

test("every page link has an icon, the current one on the accent", () => {
  const html = render("/about-us");
  const links = html.slice(html.indexOf('aria-label="صفحه‌ها"'), html.indexOf('aria-label="دسته‌ها"'));
  const rows = links.match(/<a[^>]*>(?:(?!<\/a>).)*<\/a>/g) ?? [];
  const current = rows.find((row) => row.includes('aria-current="page"')) ?? "";

  assert.equal(rows.length, navigation.length);
  for (const row of rows) assert.match(row, /<svg/);
  assert.match(current, /درباره ما/);
  assert.match(current, /\bbg-accent\b/);
  assert.match(current, /\bfont-semibold\b/);
});
