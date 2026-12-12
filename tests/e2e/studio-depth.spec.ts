import { test, expect } from "./fixtures";
test.use({ viewport: { width: 390, height: 844 }, reducedMotion: "reduce" });
test("the sleeve, player and crate stay in sync", async ({ page }) => {
  await page.goto("/en/studio/records");
  await page.locator(".bs-cover").last().click();
  await expect(page.locator("h1")).toHaveText("After Rain");
  await page.locator(".bs-add").first().click();
  await page.locator(".bs-add").last().click();
  await page.locator(".bs-review").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("102,000");
  await dialog.getByRole("button", { name: "Remove After Rain" }).click();
  await expect(dialog).toContainText("54,000");
  await dialog.getByRole("button", { name: "Remove Harbour Lights" }).click();
  await expect(dialog).toContainText("Your crate is empty");
  await page.keyboard.press("Escape");
  await expect(page.locator(".bs-review")).toBeFocused();
});
test("a bouquet can be adapted, addressed and priced for delivery", async ({
  page,
}) => {
  await page.goto("/en/studio/flowers");
  await page.getByRole("link", { name: /Bianca/ }).click();
  await expect(page.locator("h1")).toHaveText("Bianca");
  await page.getByRole("button", { name: "+ Cosmos" }).click();
  await page.locator("#fiora-message").fill("Happy birthday!");
  await expect(page.locator(".fiora-desk")).toContainText("Happy birthday!");
  await page.getByRole("button", { name: /Local delivery/ }).click();
  await expect(page.locator(".fiora-summary")).toContainText("50,000");
  await page.getByRole("button", { name: /Review bouquet/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Happy birthday!");
  await expect(page.getByRole("dialog")).toContainText("16 × Sweet pea");
});
test("room capacity and sunset price follow the selection into the inquiry", async ({
  page,
}) => {
  await page.goto("/en/studio/hotel");
  await page.getByRole("button", { name: /Kisiwa/ }).click();
  await page.getByLabel("Guests").selectOption("4");
  await page.getByLabel("Nights").selectOption("2");
  await page.getByRole("checkbox").check();
  await expect(page.locator(".nuru-bill")).toContainText("1,060");
  await page.getByRole("button", { name: /Bustani/ }).click();
  await expect(page.getByLabel("Guests")).toHaveValue("2");
  await expect(page.locator(".nuru-bill")).toContainText("440");
  await page.locator(".nuru-bill button").click();
  await expect(page.locator("textarea")).toHaveValue(
    /Bustani.*Sunset sail.*440/,
  );
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Your name").fill("Demo Visitor");
  await dialog.getByLabel("Email address").fill("visitor@example.com");
  await dialog.getByLabel("Preferred date").fill("2099-12-30");
  await dialog.getByRole("button", { name: "Preview request" }).click();
  await expect(dialog.getByRole("status")).toContainText(
    "2099-12-30 → 2100-01-01",
  );
});
test("a product set survives filtering and goes into the same bag", async ({
  page,
}) => {
  await page.goto("/en/studio/shop");
  await page.getByRole("button", { name: /Build a set.*tote/ }).click();
  await page.getByRole("button", { name: "Wear", exact: true }).click();
  await page.getByRole("button", { name: /Build a set.*tee/ }).click();
  await page.locator(".pace-kit .demo-button").click();
  await page.locator(".pace-bag").click();
  await expect(page.locator(".pace-total")).toContainText("90,000");
});
test("a custom route combines costs, days and guests", async ({ page }) => {
  await page.goto("/en/studio/tours");
  for (const btn of await page.locator(".safiri-actions [aria-pressed]").all())
    await btn.click();
  await page.locator(".safiri-plan select").selectOption("3");
  await expect(page.locator(".safiri-plan")).toContainText("3,300");
  await page.locator(".safiri-plan button").click();
  await expect(page.locator("textarea")).toHaveValue(
    /savannah.*coastal.*7.*3300/,
  );
});
test("a tasting menu allows one selection per course", async ({ page }) => {
  await page.goto("/en/studio/restaurant");
  await page.locator(".dish-list button").first().click();
  await page.locator(".dish-list button").nth(1).click();
  await page.getByRole("button", { name: "The main event" }).click();
  await page.locator(".dish-list button").first().click();
  await expect(page.locator(".savour-picks")).toContainText("66,000");
  await page.locator(".savour-picks button").click();
  await expect(page.locator("textarea")).toHaveValue(
    /prawn toast.*Catch of the evening/,
  );
});
test("a campaign shortlist becomes a booking brief", async ({ page }) => {
  await page.goto("/en/studio/fashion");
  await page.locator(".amara-pin").click();
  await page.locator(".amara-strip button").nth(1).click();
  await page.locator(".amara-pin").click();
  await page.locator(".amara-tone").click();
  await expect(page.locator("#campaign .demo-image img")).toHaveCSS(
    "filter",
    "none",
  );
  await page.locator("#campaign .demo-button").click();
  await expect(page.locator("textarea")).toHaveValue(/quiet form.*Soft focus/);
});
test("project stages and advisory matches update", async ({ page }) => {
  await page.goto("/en/studio/construction");
  await page.locator(".fw-sequence button").first().click();
  await expect(page.locator(".fw-stage img")).toHaveAttribute(
    "alt",
    "Foundation",
  );
  await page.goto("/en/studio/consulting");
  await page.locator(".north-choice").nth(1).click();
  await expect(page.locator(".north-person")).toContainText("James Okoro");
  await page.locator(".north-result button").click();
  await expect(page.locator("textarea")).toHaveValue(/operations.*James Okoro/);
});
