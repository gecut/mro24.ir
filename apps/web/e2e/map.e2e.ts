import { expect, type Page, test } from "@playwright/test";

import { rigSecrets } from "../scripts/rig/config.mjs";
import { warmedUp } from "../scripts/rig/stack.mjs";

/** The map of the address form. Neshan is not asked: the tests answer its tiles, empty, because only the opening counts. */

// Without a graphics card the browser draws the map by software.
test.use({
  launchOptions: {
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}),
  },
});

const findMe = (page: Page) => page.getByRole("button", { name: "یافتن موقعیت فعلی من" });

/** Answers every call to Neshan and keeps its address. `lost`: that many tiles get no answer first. */
async function answerNeshan(page: Page, { lost = 0, status = 204 } = {}): Promise<URL[]> {
  const asked: URL[] = [];

  await page.route(/neshan\.org/u, async (route) => {
    asked.push(new URL(route.request().url()));
    if (asked.length <= lost) await route.abort();
    else await route.fulfill({ headers: { "access-control-allow-origin": "*" }, status });
  });

  return asked;
}

async function openForm(page: Page) {
  await page.goto("/auth?return=%2Fprofile%3Ftab%3Daddresses");
  await page.waitForLoadState("networkidle");
  await page.getByRole("textbox", { name: "شماره موبایل" }).last().fill("09130000117");
  await page.getByRole("button", { name: "ورود با رمز عبور" }).click();
  await page.getByRole("textbox", { name: "رمز عبور" }).fill(rigSecrets().seedPassword as string);
  await page.getByRole("button", { exact: true, name: "ورود" }).click();
  await page.waitForURL("**/profile?tab=addresses");
  await page.waitForLoadState("networkidle");
  await page.getByRole("button", { name: /آدرس جدید/u }).first().click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

test.beforeAll(() => warmedUp());

test("the map opens with tiles alone: no font, no picture and no style of Neshan", async ({ page }) => {
  const asked = await answerNeshan(page);

  await openForm(page);
  await expect(findMe(page)).toBeEnabled();
  expect(asked.length).toBeGreaterThan(0);
  expect(asked.filter(({ host, pathname }) => host !== "api.neshan.org" || !pathname.startsWith("/basemap/"))).toEqual([]);
});

test("the map opens although the line loses the first tiles", async ({ page }) => {
  await answerNeshan(page, { lost: 2 });
  await openForm(page);
  await expect(findMe(page)).toBeEnabled();
  await expect(page.getByText("نقشه باز نشد.")).toHaveCount(0);
});

test("a refused key says at once that there is no map, and the form stays", async ({ page }) => {
  await answerNeshan(page, { status: 403 });
  await openForm(page);
  await expect(page.getByText("نقشه باز نشد.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "نشانی کامل پستی" })).toBeEditable();
});

test("the own place is asked from the browser, goes to the map and gives the address point", async ({ context, page }) => {
  await context.grantPermissions(["geolocation"]);
  await context.setGeolocation({ latitude: 35.7448, longitude: 51.3753 });
  await answerNeshan(page);
  await openForm(page);
  await expect(findMe(page)).toBeEnabled();
  const asked = page.waitForRequest((request) => request.url().includes("address-at") && (request.postData() ?? "").includes("35.744"));

  await findMe(page).click();
  await asked;
});

test("a site that the visitor blocked says how to allow it", async ({ context, page }) => {
  // A list without the place refuses it. After `clearPermissions` it is only not asked yet.
  await context.grantPermissions([]);
  await answerNeshan(page);
  await openForm(page);
  await expect(findMe(page)).toBeEnabled();
  await findMe(page).click();
  await expect(page.getByText("دسترسی این سایت به موقعیت مکانی بسته است.").first()).toBeVisible();
});
