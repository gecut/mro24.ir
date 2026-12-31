// names: menu, menucart, bar (cart filled), search, address
module.exports = async (p, n, w) => {
  const add = async () => { await p.goto("http://localhost:3000/shop", { waitUntil: "load" }); };
  if (n.startsWith("menu")) { await p.waitForTimeout(1500); await p.getByRole("button", { name: /منو/ }).first().click(); await p.waitForTimeout(1200); }
  if (n.startsWith("search")) { await p.waitForTimeout(1500); const f = p.locator('[data-site-header] input[name="q"]:visible').first(); w < 1024 ? await f.tap().catch(() => f.click()) : await f.click(); await p.waitForTimeout(600); await p.keyboard.type("شیر", { delay: 60 }); await p.waitForTimeout(1800); }
  if (n.startsWith("address")) { await p.waitForTimeout(1500); await p.getByRole("button", { name: /نشانی/ }).first().click(); await p.waitForTimeout(1200); }
};
