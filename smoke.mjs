import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  for (const width of [1366, 375]) {
    const p = await browser.newPage({ viewport: { width, height: 900 } });
    p.setDefaultTimeout(15000);
    await p.goto("http://127.0.0.1:3188", { waitUntil: "networkidle" });
    await p.screenshot({ path: "/tmp/jobradar" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const source = p.getByLabel("Sursa anunțurilor");
    for (const name of ["Lever", "Greenhouse", "Ashby"]) {
      await source.selectOption(name);
      const rows = await p.locator("article .company").allTextContents();
      assert(rows.length && rows.every((row) => row.includes(name)));
      console.log(width, name, rows.length);
    }
    await source.selectOption("");
    const pay = p.getByLabel("Salariu specificat");
    await pay.check();
    const ranges = await p.locator("article .range").allTextContents();
    assert(ranges.length && ranges.every((r) => !r.startsWith("Nespecificat")));
    console.log("Salarii", ranges.length, [...new Set(ranges)]);
    await p.locator(".summary button").click();
    assert.equal(await pay.isChecked(), false);
    await p
      .locator("input[type=text],input:not([type]),input[type=search]")
      .fill("zzzz");
    await p.locator(".blank").waitFor();
    await p.locator(".blank button").click();
    const row = p.locator("article:has(.save[aria-pressed=false])").first();
    const title = await row.locator("strong").innerText();
    await row.locator(".row").click();
    assert.equal(await p.locator(".detail h2").innerText(), title);
    await p.locator(".detail button.ml-auto").click();
    await p.locator(".detail button[aria-pressed=true]").waitFor();
    await p.reload({ waitUntil: "networkidle" });
    await p.locator("nav button").last().click();
    const saved = p.locator("article").filter({ hasText: title }).first();
    await saved.locator(".save").click();
    await saved.waitFor({ state: "detached" });
    console.log(width, "OK");
  }
} finally {
  await browser.close();
}
