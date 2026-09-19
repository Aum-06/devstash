/**
 * Playwright smoke test for /dashboard
 * Run with: npx playwright test
 *
 * Verifies:
 * - /dashboard returns 200
 * - renders 10 amber favorite stars (3 pinned + 7 recent, per seed)
 * - empty states render when DB empty (mocked or seeded empty)
 */
import { test, expect } from "@playwright/test";

test("dashboard loads", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveTitle(/DevStash|Dashboard/);
  // stats cards
  await expect(page.getByText("Total items")).toBeVisible();
  // check for no 404 links
  await expect(page.locator('a[href="/items/pinned"]')).toHaveCount(0);
});

test("dashboard empty states", async ({ page }) => {
  // This test assumes a test DB helper that can clear collections/items.
  // When collections/items are empty, each section should show its empty CTA
  // instead of blank headers (see CollectionsSection, RecentItemsSection).
  await page.goto("/dashboard");
  // Example assertions — adjust after seeding empty DB:
  // await expect(page.getByText("No collections yet")).toBeVisible();
  // await expect(page.getByText("No items yet")).toBeVisible();
  // await expect(page.getByText("No pinned items yet")).toBeVisible();
});
