module.exports = async (p, n, w) => {
  await p.waitForTimeout(1800);
  if (n.startsWith("sheet")) { await p.locator("main li article a").first().click(); await p.waitForTimeout(1800); }
  if (n.startsWith("choice")) {}
  if (n.startsWith("counted")) { const b = p.locator("main li article").getByRole("button", { name: /افزودن/ }); await b.nth(0).click(); await b.nth(0).click(); await p.waitForTimeout(1500); await p.locator("main li article").getByRole("button", { name: "افزایش تعداد" }).first().click(); await p.waitForTimeout(1500); }
};
