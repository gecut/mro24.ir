// Puts DEMO into states: goods in the cart, a signed-in customer (its own mock), sheets open.
module.exports = async (p, n, w) => {
  const has = async (l) => (await l.count()) > 0 && await l.first().isVisible();
  if (n === "sheet") { await p.locator("img[alt]").nth(12).click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(900); }
  if (n.startsWith("incart")) { const b = p.getByRole("button", { name: "افزودن به سبد خرید" }); for (let i = 0; i < 3; i += 1) { await b.nth(i).scrollIntoViewIfNeeded().catch(() => {}); await b.nth(i).click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(250); }
    const to = n.split("_")[1]; if (to) { await p.goto("http://127.0.0.1:4173/" + to + "/"); await p.waitForTimeout(1200); } }
  if (n === "menu") { await p.getByRole("button", { name: /منو/ }).first().click({ timeout: 3000 }).catch((e) => console.log("menu", e.message.slice(0, 80))); await p.waitForTimeout(900); }
  if (n === "address") { await p.getByText("انتخاب آدرس").first().click({ timeout: 3000 }).catch(() => {}); await p.waitForTimeout(1500); }
  if (n === "search") { const f = p.getByPlaceholder(/جستجو/).first(); await f.click({ timeout: 3000 }).catch(() => {}); await f.fill("ماست").catch(() => {}); await p.waitForTimeout(1200); }
};
