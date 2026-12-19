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
    assert.equal(await p.locator("html").getAttribute("lang"), "en");
    const theme = p.getByLabel("Theme", { exact: true });
    const bg = () =>
      p.evaluate(() => getComputedStyle(document.body).backgroundColor);
    assert.equal(await theme.inputValue(), "system");
    await p.emulateMedia({ colorScheme: "dark" });
    assert.equal(await bg(), "rgb(0, 0, 0)");
    await theme.selectOption("light");
    assert.equal(await bg(), "rgb(246, 248, 247)");
    await p.emulateMedia({ colorScheme: "light" });
    await theme.selectOption("dark");
    assert.equal(await bg(), "rgb(0, 0, 0)");
    await p.screenshot({ path: "/tmp/jobradar" + width + ".png" });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const source = p.getByLabel("Job source");
    for (const name of ["Lever", "Greenhouse", "Ashby"]) {
      await source.selectOption(name);
      const rows = await p.locator("article .company").allTextContents();
      assert(rows.length && rows.every((row) => row.includes(name)));
      console.log(width, name, rows.length);
    }
    await source.selectOption("");
    const pay = p.getByLabel("Salary listed");
    await pay.check();
    const ranges = await p.locator("article .range").allTextContents();
    assert(ranges.length && ranges.every((r) => !r.startsWith("Not listed")));
    console.log("Salaries", ranges.length, [...new Set(ranges)]);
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
    assert.equal(await theme.inputValue(), "dark");
    assert.equal(await bg(), "rgb(0, 0, 0)");
    await theme.selectOption("system");
    assert.equal(await bg(), "rgb(246, 248, 247)");
    await p.locator("nav button").last().click();
    const saved = p.locator("article").filter({ hasText: title }).first();
    await saved.locator(".save").click();
    await saved.waitFor({ state: "detached" });
    console.log(width, "OK");
  }
} finally {
  await browser.close();
}
