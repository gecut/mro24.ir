// shot.cjs <outdir> <base> <widths,comma> <name=path> … ; FULL=1 whole page, STEPS=<module> steps(page,name)
const { chromium } = require(require("node:path").join(__dirname, "../../apps/web/node_modules/@playwright/test")); const fs = require("node:fs");
const [out, base, widths, ...pages] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
(async () => { const b = await chromium.launch(); const steps = process.env.STEPS ? require(process.env.STEPS) : null;
  await Promise.all(widths.split(",").map(async (w) => { const c = await b.newContext({ viewport: { width: +w, height: +w < 700 ? 844 : 900 }, hasTouch: +w < 900, isMobile: +w < 700, locale: "fa-IR", reducedMotion: "reduce", storageState: process.env.STATE });
    for (const s of pages) { const i = s.indexOf("="), n = s.slice(0, i), p = await c.newPage(); p.setDefaultTimeout(6000); const errs = []; p.on("pageerror", (e) => errs.push(e.message)); p.on("console", (m) => m.type() === "error" && errs.push(m.text()));
      try { await p.goto(base + s.slice(i + 1), { waitUntil: "load", timeout: 15000 }); await p.waitForTimeout(900); if (steps) await steps(p, n, +w);
        if (process.env.FULL) { const h = await p.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 700) { await p.evaluate((v) => scrollTo(0, v), y); await p.waitForTimeout(90); } await p.evaluate(() => scrollTo(0, 0)); await p.waitForTimeout(250); }
        const o = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (o > 0) errs.push("OVERFLOW " + o);
        await p.screenshot({ path: `${out}/${n}-${w}.png`, fullPage: !!process.env.FULL }); } catch (e) { errs.push("FAIL " + e.message.split("\n")[0]); }
      if (errs.length) console.log(n, w, [...new Set(errs)].slice(0, 4).map((e) => e.slice(0, 220)).join(" | ")); await p.close(); } await c.close(); })); await b.close(); })();
