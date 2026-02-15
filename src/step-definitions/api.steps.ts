import { Given, Then } from "@cucumber/cucumber";
import { expect } from "@playwright/test";
import path from "path";
import { CustomWorld } from "../support/world";
import { getOpenLibraryBooks } from "../utils/apiClient";
import { compareOrCreateBaseline } from "../utils/imageStore";

Given("I send a GET request to the OpenLibrary Books API", async function (this: CustomWorld) {
  this.apiResponse = await getOpenLibraryBooks();
});

Then("the response status should be {int}", async function (this: CustomWorld, status: number) {
  expect(this.apiResponse, "API response not set.").toBeTruthy();
  expect(this.apiResponse!.status).toBe(status);
});

Then("the response time should be under {int} ms", async function (this: CustomWorld, maxMs: number) {
  expect(this.apiResponse, "API response not set.").toBeTruthy();
  expect(this.apiResponse!.timeMs).toBeLessThan(maxMs);
});

Then("the response should contain {int} book records", async function (this: CustomWorld, count: number) {
  const data = this.apiResponse!.data;
  const keys = Object.keys(data);
  expect(keys.length).toBe(count);
});

Then("the book records should include the expected keys", async function (this: CustomWorld) {
  const data = this.apiResponse!.data;
  const keys = Object.keys(data);

  // Basic correctness checks: returned keys should be the bibkeys
  expect(keys).toEqual(
    expect.arrayContaining(["ISBN:0201558025", "LCCN:93005405", "ISBN:1583762027"])
  );

  // Each record should have some essential fields
  for (const k of keys) {
    const record = data[k];
    expect(record).toBeTruthy();
    // These fields are commonly present for OpenLibrary responses
    expect(record).toHaveProperty("thumbnail_url");
    expect(typeof record.thumbnail_url).toBe("string");
    expect(record.thumbnail_url.length).toBeGreaterThan(0);
  }
});

Then("the thumbnail images should match the stored baseline images", async function (this: CustomWorld) {
  const data = this.apiResponse!.data;
  const baselineDir = path.resolve(process.cwd(), "src/assets/baseline");
  const processedDir = path.resolve(process.cwd(), "src/assets/processed");

  const results = [];
  for (const key of Object.keys(data)) {
    const url = data[key]?.thumbnail_url as string;
    // Some records might return http - normalise to https
    const safeUrl = url?.replace(/^http:\/\//i, "https://");
    const r = await compareOrCreateBaseline(key, safeUrl, baselineDir, processedDir);
    results.push(r);

    if (!r.matched) {
      throw new Error(
        `Thumbnail mismatch for ${key}. Baseline: ${r.baselinePath} Processed: ${r.processedPath}`
      );
    }
  }

  // If baselines were created, attach a hint for the reviewer
  const created = results.filter((r) => r.baselineCreated);
  if (created.length > 0) {
    await this.attach(
      `Baseline images were created for: ${created.map((c) => c.key).join(", ")}.\n` +
        `Commit the files under src/assets/baseline/ to keep comparisons stable.`,
      "text/plain"
    );
  }
});
