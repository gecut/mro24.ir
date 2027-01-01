module.exports = async (p, n) => {
  if (n.startsWith("form") || n.startsWith("map")) { await p.getByRole("button", { name: /ثبت نشانی جدید|افزودن نشانی/ }).first().click(); await p.waitForTimeout(2500); }
  if (n.startsWith("map")) { await p.getByRole("button", { name: /انتخاب روی نقشه/ }).click(); await p.waitForTimeout(7000); }
};
