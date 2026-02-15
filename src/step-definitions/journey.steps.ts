import { Given, When, Then } from "@cucumber/cucumber";
import { expect } from "@playwright/test";
import { CustomWorld } from "../support/world";
import { JourneyPlannerPage } from "../pages/JourneyPlannerPage";

function jp(world: CustomWorld) {
  if (!world.page) throw new Error("World.page is not initialised.");
  return new JourneyPlannerPage(world.page);
}

Given("I open TfL Journey Planner", async function (this: CustomWorld) {
  await jp(this).goto();
});

When("I select {string} as the From location from suggestions", async function (this: CustomWorld, from: string) {
  await jp(this).setFrom(from);
});

When("I select {string} as the To location from suggestions", async function (this: CustomWorld, to: string) {
  await jp(this).setTo(to);
});

When("I click Plan my journey", async function (this: CustomWorld) {
  await jp(this).planJourney();
});

Then("I should see journey results", async function (this: CustomWorld) {
  const count = await jp(this).resultsCount();
  expect(count).toBeGreaterThan(0);
});

Then("I should see walking time and cycling time", async function (this: CustomWorld) {
  const walking = await jp(this).walkingTimeText();
  const cycling = await jp(this).cyclingTimeText();
  expect(walking.length).toBeGreaterThan(0);
  expect(cycling.length).toBeGreaterThan(0);
});

Given("I have planned a valid journey from {string} to {string}", async function (this: CustomWorld, from: string, to: string) {
  const pageObj = jp(this);
  await pageObj.goto();
  await pageObj.setFrom(from);
  await pageObj.setTo(to);
  await pageObj.planJourney();
  expect(await pageObj.resultsCount()).toBeGreaterThan(0);
});

When("I edit preferences to choose least walking and update the journey", async function (this: CustomWorld) {
  const pageObj = jp(this);
  await pageObj.openEditPreferences();
  await pageObj.chooseLeastWalkingAndUpdate();
});

Then("I should see updated journey results", async function (this: CustomWorld) {
  expect(await jp(this).resultsCount()).toBeGreaterThan(0);
});

Then("the journey duration should be displayed", async function (this: CustomWorld) {
  const duration = this.page!.locator("text=/\\b\\d+\\s*(min|mins|minutes)\\b/i").first();
  await duration.waitFor({ state: "visible", timeout: 30000 });
  const text = (await duration.textContent())?.trim() ?? "";
  expect(text.length).toBeGreaterThan(0);
});

When("I view journey details", async function (this: CustomWorld) {
  await jp(this).viewDetails();
});

Then("I should see access information for {string}", async function (this: CustomWorld, station: string) {
  const text = await jp(this).accessInformationText(station);
  expect(text.length).toBeGreaterThan(0);
});

When("I enter invalid locations and try to plan a journey", async function (this: CustomWorld) {
  const pageObj = jp(this);
  await pageObj.clearInputs();
  await this.page!.locator("#InputFrom, input[name='InputFrom']").first().fill("!!!!");
  await this.page!.locator("#InputTo, input[name='InputTo']").first().fill("????");
  await pageObj.submitWithoutWaiting();
});

Then("I should see an error message and no results", async function (this: CustomWorld) {
  const pageObj = jp(this);

  // Either error message, or inputs become invalid (aria-invalid), and results remain zero
  const start = Date.now();
  while (Date.now() - start < 20000) {
    const msg = await pageObj.errorMessage();
    const count = await pageObj.resultsCount();

    if (msg.length > 0) {
      expect(count).toBe(0);
      return;
    }

    const invalidFrom = await this.page!.locator("#InputFrom[aria-invalid='true']").count();
    const invalidTo = await this.page!.locator("#InputTo[aria-invalid='true']").count();

    if ((invalidFrom > 0 || invalidTo > 0) && count === 0) return;

    await this.page!.waitForTimeout(300);
  }

  throw new Error("No error state detected for invalid journey.");
});

When("I click Plan my journey without entering locations", async function (this: CustomWorld) {
  const pageObj = jp(this);
  await pageObj.clearInputs();

  // If TfL disables the button (common), that's acceptable behaviour
  if (await pageObj.isPlanButtonDisabled()) return;

  await pageObj.submitWithoutWaiting();
});

Then("I should see validation errors for missing locations", async function (this: CustomWorld) {
  const pageObj = jp(this);

  // Accept either:
  // 1) validation error message
  // 2) inputs flagged invalid
  // 3) button disabled (no submission)
  if (await pageObj.isPlanButtonDisabled()) return;

  const start = Date.now();
  while (Date.now() - start < 20000) {
    const msg = await pageObj.errorMessage();
    if (msg.length > 0) return;

    const invalidFrom = await this.page!.locator("#InputFrom[aria-invalid='true']").count();
    const invalidTo = await this.page!.locator("#InputTo[aria-invalid='true']").count();
    if (invalidFrom > 0 || invalidTo > 0) return;

    await this.page!.waitForTimeout(300);
  }

  throw new Error("No validation errors detected for missing locations.");
});
