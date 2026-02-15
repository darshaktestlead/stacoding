// src/pages/JourneyPlannerPage.ts
import type { Page, Locator } from "@playwright/test";

export class JourneyPlannerPage {
  private page: Page;

  private fromInput!: Locator;
  private toInput!: Locator;
  private planButton!: Locator;

  constructor(page: Page) {
    this.page = page;
    this.bindLocators();
  }

  private bindLocators() {
    this.fromInput = this.page
      .locator(
        "#InputFrom, input[name='InputFrom'], input.jpFrom, input[placeholder*='From'], input[aria-label*='From']"
      )
      .first();

    this.toInput = this.page
      .locator("#InputTo, input[name='InputTo'], input.jpTo, input[placeholder*='To'], input[aria-label*='To']")
      .first();

    this.planButton = this.page
      .locator(
        "#plan-journey-button, input#plan-journey-button, button:has-text('Plan my journey'), button:has-text('Update journey')"
      )
      .first();
  }

  // --------------------------
  // Cookie handling (Accept > Manage)
  // --------------------------
  private async closeCookiesIfPresent() {
    // Highest priority: Accept all cookies
    const acceptAll = this.page
      .locator(
        [
          "button:has-text('Accept all cookies')",
          "button:has-text('Accept All Cookies')",
          "button:has-text('Accept cookies')",
          "button:has-text('I accept')",
          "button:has-text('Accept')",
          "#cb-cookieoverlay button:has-text('Accept')",
        ].join(", ")
      )
      .first();

    if (await acceptAll.isVisible().catch(() => false)) {
      await acceptAll.click({ force: true }).catch(() => {});
      await this.page.waitForTimeout(600);
      return;
    }

    // Fallback: if only "Manage cookies" exists, try to close the overlay
    const manage = this.page.locator("#cb-cookieoverlay :has-text('Manage cookies')").first();
    if (await manage.isVisible().catch(() => false)) {
      await manage.click({ force: true }).catch(() => {});
      await this.page.waitForTimeout(400);

      const closeBtn = this.page
        .locator(
          [
            "#cb-cookieoverlay button:has-text('Close')",
            "#cb-cookieoverlay button[aria-label*='close']",
            "#cb-cookieoverlay a:has-text('Close')",
            "#cb-cookieoverlay .cb-close",
          ].join(", ")
        )
        .first();

      if (await closeBtn.isVisible().catch(() => false)) {
        await closeBtn.click({ force: true }).catch(() => {});
        await this.page.waitForTimeout(400);
      }
    }
  }

  // --------------------------
  // Helpers
  // --------------------------
  private async clickSmart(locator: Locator, timeout = 20000) {
    await locator.scrollIntoViewIfNeeded().catch(() => {});
    await this.closeCookiesIfPresent();

    try {
      await locator.click({ timeout });
      return;
    } catch {}

    try {
      await locator.click({ timeout, force: true });
      return;
    } catch {}

    const h = await locator.elementHandle({ timeout }).catch(() => null);
    if (!h) throw new Error("Click failed: element handle not found");
    await h.evaluate((el: any) => el.click());
  }

  private partial(full: string) {
    // Always type short text to trigger suggestions fast
    const trimmed = full.trim();

    // Special tweak: Leicester -> "leices"
    if (/^leicester/i.test(trimmed)) return "leices";

    // Otherwise first 6 chars is enough
    return trimmed.slice(0, Math.min(6, trimmed.length));
  }

  private visibleSuggestions() {
    return this.page.locator(
      ".tt-suggestion:visible, .tt-selectable:visible, [role='listbox'] [role='option']:visible, li[role='option']:visible"
    );
  }

  private resultsSignals() {
    // Matches the challenge doc screenshot: Journey results + Edit preferences + View details
    return this.page.locator(
      [
        "text=/Journey results/i",
        "h2:has-text('Journey results')",
        "h3:has-text('Journey results')",
        "a:has-text('Edit preferences')",
        "a:has-text('View details')",
        "#JourneyPlannerResults",
        "[id*='JourneyPlannerResults']",
        ".journey-results",
        ".journey-result",
        "[data-module*='journey']",
        "#JourneyPlannerResults li",
        ".journey-results li",
      ].join(", ")
    );
  }

  private errorSignals() {
    return this.page.locator(
      [
        "#Message:visible",
        ".validation-summary-errors:visible",
        ".field-validation-error:visible",
        "[role='alert']:visible",
        "text=/Sorry|enter|required|valid|location/i",
      ].join(", ")
    );
  }

  private async ensurePlannerLoaded() {
    this.bindLocators();
    await this.closeCookiesIfPresent();

    // if visible already, good
    if (await this.fromInput.isVisible().catch(() => false)) return;

    // give hydration time
    await this.page.waitForTimeout(1200);
    await this.closeCookiesIfPresent();

    if (await this.fromInput.isVisible().catch(() => false)) return;

    // ensure it exists in DOM
    const exists = await this.page.locator("#InputFrom, input[name='InputFrom']").count().catch(() => 0);
    if (exists === 0) {
      const url = this.page.url();
      const title = await this.page.title().catch(() => "");
      throw new Error(`Journey planner inputs not found. URL=${url} TITLE=${title}`);
    }
  }

  // --------------------------
  // Navigation (Home -> Plan a journey tab)
  // --------------------------
  async goto() {
    await this.page.goto("https://tfl.gov.uk/", { waitUntil: "load" });

    this.bindLocators();
    await this.closeCookiesIfPresent();

    const planTab = this.page.locator("a:has-text('Plan a journey'), a[href*='plan-a-journey']").first();

    if (await planTab.isVisible().catch(() => false)) {
      await planTab.click({ force: true }).catch(() => {});
    } else {
      await this.page.goto("https://tfl.gov.uk/plan-a-journey", { waitUntil: "load" });
    }

    await this.closeCookiesIfPresent();
    this.bindLocators();

    await this.page.waitForSelector("#InputFrom, input[name='InputFrom']", { timeout: 60000 });
    await this.page.waitForSelector("#InputTo, input[name='InputTo']", { timeout: 60000 });

    await this.fromInput.scrollIntoViewIfNeeded().catch(() => {});
    await this.toInput.scrollIntoViewIfNeeded().catch(() => {});

    await this.fromInput.waitFor({ state: "visible", timeout: 30000 });
    await this.toInput.waitFor({ state: "visible", timeout: 30000 });

    await this.closeCookiesIfPresent();
  }

  // --------------------------
  // Autocomplete selection
  // --------------------------
  private async selectFromAutocomplete(input: Locator, fullValue: string) {
    await this.ensurePlannerLoaded();

    await input.scrollIntoViewIfNeeded().catch(() => {});
    await input.waitFor({ state: "visible", timeout: 30000 });

    await this.clickSmart(input);
    await input.fill("");
    await input.type(this.partial(fullValue), { delay: 40 });

    const suggestions = this.visibleSuggestions();
    const exact = suggestions.filter({ hasText: fullValue }).first();

    // Prefer exact match
    if (await exact.isVisible({ timeout: 12000 }).catch(() => false)) {
      await this.clickSmart(exact);
      await this.page.keyboard.press("Tab").catch(() => {});
      return;
    }

    // Fallback first visible suggestion
    const first = suggestions.first();
    if (await first.isVisible({ timeout: 12000 }).catch(() => false)) {
      await this.clickSmart(first);
      await this.page.keyboard.press("Tab").catch(() => {});
      return;
    }

    // Keyboard fallback
    await input.press("ArrowDown").catch(() => {});
    await input.press("Enter").catch(() => {});
    await this.page.keyboard.press("Tab").catch(() => {});
  }

  async setFrom(value: string) {
    await this.selectFromAutocomplete(this.fromInput, value);
  }

  async setTo(value: string) {
    await this.selectFromAutocomplete(this.toInput, value);
  }

  // --------------------------
  // Journey actions
  // --------------------------
  async waitForResultsOrError(timeoutMs = 60000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      await this.closeCookiesIfPresent();

      const resultsCount = await this.resultsSignals().count().catch(() => 0);
      if (resultsCount > 0) return "results";

      if (await this.errorSignals().first().isVisible().catch(() => false)) return "error";

      await this.page.waitForTimeout(300);
    }
    throw new Error(`Timed out waiting for results/error after ${timeoutMs}ms`);
  }

  async planJourney() {
    await this.ensurePlannerLoaded();
    await this.planButton.waitFor({ state: "attached", timeout: 30000 });
    await this.clickSmart(this.planButton, 30000);

    // TfL is async, give a moment then wait properly
    await this.page.waitForTimeout(800);
    await this.waitForResultsOrError(60000);
  }

  async submitWithoutWaiting() {
    await this.ensurePlannerLoaded();
    await this.planButton.waitFor({ state: "attached", timeout: 30000 });
    await this.clickSmart(this.planButton, 30000);
    await this.page.waitForTimeout(700);
  }

  // --------------------------
  // Assertions helpers
  // --------------------------
  async resultsCount(): Promise<number> {
    const items = this.page.locator("a:has-text('View details'), #JourneyPlannerResults li, .journey-result, .journey-results li");
    return await items.count().catch(() => 0);
  }

  async errorMessage(): Promise<string> {
    const e = this.errorSignals().first();
    if (await e.isVisible().catch(() => false)) return (await e.textContent())?.trim() ?? "";
    return "";
  }

  async walkingTimeText(): Promise<string> {
    const t1 = this.page.locator("text=/Walking\\s*\\d+\\s*(min|mins|minutes)/i").first();
    if (await t1.isVisible({ timeout: 15000 }).catch(() => false)) return (await t1.textContent())?.trim() ?? "";

    const section = this.page.locator("text=/Walking and cycling/i").first();
    if (await section.isVisible({ timeout: 15000 }).catch(() => false)) return (await section.textContent())?.trim() ?? "";

    return "";
  }

  async cyclingTimeText(): Promise<string> {
    const t1 = this.page.locator("text=/Cycling\\s*\\d+\\s*(min|mins|minutes)/i").first();
    if (await t1.isVisible({ timeout: 15000 }).catch(() => false)) return (await t1.textContent())?.trim() ?? "";

    const section = this.page.locator("text=/Walking and cycling/i").first();
    if (await section.isVisible({ timeout: 15000 }).catch(() => false)) return (await section.textContent())?.trim() ?? "";

    return "";
  }

  // --------------------------
  // Extra actions used by other scenarios
  // --------------------------
  async openEditPreferences() {
    const link = this.page.getByRole("link", { name: /edit preferences/i }).first();
    await this.clickSmart(link, 30000);
  }

  async chooseLeastWalkingAndUpdate() {
    const label = this.page.locator("label", { hasText: /least walking/i }).first();
    if (await label.isVisible({ timeout: 10000 }).catch(() => false)) {
      await this.clickSmart(label, 20000);
    }

    const updateBtn = this.page.getByRole("button", { name: /update journey/i }).first();
    if (await updateBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
      await this.clickSmart(updateBtn, 30000);
    } else {
      await this.planJourney();
      return;
    }

    await this.waitForResultsOrError(60000);
  }

  async viewDetails() {
    const link = this.page.getByRole("link", { name: /view details/i }).first();
    await this.clickSmart(link, 30000);
  }

  async accessInformationText(stationName: string): Promise<string> {
    const heading = this.page.locator("text=/Access information|Accessibility/i").first();
    if (await heading.isVisible({ timeout: 15000 }).catch(() => false)) {
      await heading.scrollIntoViewIfNeeded().catch(() => {});
    }

    const station = this.page.locator(`text=${stationName}`).first();
    if (await station.isVisible({ timeout: 15000 }).catch(() => false)) {
      const container = station.locator("xpath=ancestor::*[self::section or self::div][1]");
      return (await container.textContent())?.trim() ?? "";
    }

    return (await this.page.locator("body").textContent())?.trim() ?? "";
  }

  async clearInputs() {
    await this.ensurePlannerLoaded();
    await this.fromInput.fill("");
    await this.toInput.fill("");
  }

  async isPlanButtonDisabled(): Promise<boolean> {
    const el = await this.planButton.elementHandle().catch(() => null);
    if (!el) return false;
    return await el.evaluate((n: any) => !!n.disabled);
  }
}
