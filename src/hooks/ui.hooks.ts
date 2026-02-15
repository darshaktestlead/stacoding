import { Before, After, setDefaultTimeout, ITestCaseHookParameter } from "@cucumber/cucumber";
import { chromium, Browser, BrowserContext, Page } from "playwright";
import { CustomWorld } from "../support/world";
import fs from "fs";
import path from "path";

setDefaultTimeout(180000);

let browser: Browser;
let context: BrowserContext;
let page: Page;

function ensureDir(p: string) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true });
}

Before(async function (this: CustomWorld) {
  // Run in REAL Chrome for stability (TfL often behaves differently in headless)
  browser = await chromium.launch({
    channel: "chrome",
    headless: false,
    args: [
      "--disable-blink-features=AutomationControlled",
      "--no-sandbox",
      "--disable-dev-shm-usage",
    ],
  });

  context = await browser.newContext({
    locale: "en-GB",
    timezoneId: "Europe/London",
    viewport: { width: 1366, height: 768 },
  });

  page = await context.newPage();
  page.setDefaultTimeout(60000);
  page.setDefaultNavigationTimeout(60000);

  this.page = page;
});

After(async function (this: CustomWorld, scenario: ITestCaseHookParameter) {
  const failed = scenario.result?.status === "FAILED";
  if (failed && this.page) {
    const outDir = path.join(process.cwd(), "artifacts");
    ensureDir(outDir);

    const safeName = scenario.pickle.name.replace(/[^\w\-]+/g, "_");
    const file = path.join(outDir, `${safeName}.png`);

    await this.page.screenshot({ path: file, fullPage: true }).catch(() => {});
    const img = fs.readFileSync(file);
    await this.attach(img, "image/png");
  }

  await page?.close().catch(() => {});
  await context?.close().catch(() => {});
  await browser?.close().catch(() => {});
});
