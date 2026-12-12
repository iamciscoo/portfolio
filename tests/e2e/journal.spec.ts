import { test, expect } from "./fixtures";
import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";

test("journal and admin fit phones and desktops", async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of ["/en", "/en/blog", "/en/admin"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.screenshot({
        path: `tmp/journal-${path.split("/").pop()}-${width}.png`,
      });
    }
  }
});

test("publish, read, react, moderate, and delete locally", async ({
  page,
  context,
  baseURL,
}) => {
  const {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: key,
    BLOG_TEST_EMAIL: email,
    BLOG_TEST_PASSWORD: password,
  } = process.env;
  test.skip(
    url !== "http://127.0.0.1:55421" ||
      !email ||
      !password ||
      !key ||
      !baseURL?.startsWith("http://127.0.0.1:"),
    "Local isolated credentials required",
  );
  test.setTimeout(90000);
  const db = createClient(url!, key!);
  const title = "Journal check " + randomUUID().slice(0, 8);
  page.setDefaultTimeout(12000);
  const visitorContext = await context
    .browser()!
    .newContext({ baseURL, viewport: { width: 390, height: 844 } });
  const visitor = await visitorContext.newPage();
  const button = (name: string, p = page) =>
    p.getByRole("button", { name, exact: true });
  const link = (name: string) => page.getByRole("link", { name, exact: true });
  let path = "";
  try {
    await page.goto("/en/admin");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await button("Sign in").click();
    await link("New post").click();
    await page.getByLabel("Title").fill(title);
    await page
      .getByLabel("Post text")
      .fill("A **short** note about the view from the water.");
    await page
      .locator("input[type=file]")
      .setInputFiles("public/images/profile/cisco-boat-smile.webp");
    await expect(page.getByRole("status")).toContainText("Image uploaded");
    const img = page.locator(".editor-photo img");
    await expect
      .poll(() => img.evaluate((i: HTMLImageElement) => i.naturalWidth))
      .toBeGreaterThan(0);
    path = (await img.getAttribute("src"))!.split("?")[0];
    await page.getByLabel("Alt text 1").fill("A view from the boat");
    await button("Save draft").click();
    await expect(page).toHaveURL(/edit=[a-f0-9-]{36}/);
    const postId = new URL(page.url()).searchParams.get("edit");
    expect((await visitor.request.get(path)).status()).toBe(404);
    await visitor.goto("/en/blog");
    await expect(visitor.getByText(title)).toHaveCount(0);
    await page.locator("input[type=datetime-local]").fill("2099-12-01T10:00");
    await button("Schedule").click();
    await expect(page.getByRole("status")).toHaveText("Scheduled");
    await visitor.reload();
    await expect(visitor.getByText(title)).toHaveCount(0);
    await button("Publish now").click();
    await expect(page.getByRole("status")).toHaveText("Published");
    await visitor.reload();
    await visitor.getByRole("link", { name: title }).click();
    await expect(visitor.locator("h1")).toHaveText(title);
    await expect(visitor.locator(".journal-prose strong")).toHaveText("short");
    await expect
      .poll(() =>
        visitor
          .getByAltText("A view from the boat")
          .evaluate((el: HTMLImageElement) => el.naturalWidth),
      )
      .toBeGreaterThan(0);
    await button("Like", visitor).click();
    await expect(button("Like", visitor)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await button("React", visitor).click();
    await button("👏", visitor).click();
    await expect(button("👏", visitor)).toHaveAttribute("aria-pressed", "true");
    await visitor.screenshot({ path: "tmp/post-mobile.png" });
    const scan = await new AxeBuilder({ page: visitor })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(scan.violations.map((v) => v.id)).toEqual([]);
    await button("Comments", visitor).click();
    await visitor.getByLabel("Your name").fill("Reader");
    await visitor.getByLabel("Leave a comment").fill("My comment " + title);
    await button("Send message", visitor).click();
    await expect(visitor.locator(".conversation [role=status]")).toContainText(
      "awaiting review",
    );
    await link("Comments").click();
    const row = page.locator(".editor-item").filter({ hasText: title });
    await row.getByText("Approve").click();
    await expect(row.getByText("Hide")).toBeVisible();
    await visitor.reload();
    await expect(button("Like", visitor)).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await button("Comments", visitor).click();
    await expect(visitor.getByText("My comment " + title)).toBeVisible();
    page.on("dialog", (dialog) => dialog.accept());
    await row.getByText("Delete").click();
    await expect(row).toHaveCount(0);
    await link("Reactions").click();
    await expect(link("Reactions")).toHaveAttribute("aria-current", "page");
    await expect(row).toHaveCount(2);
    await row.first().getByText("Delete").click();
    await expect(row).toHaveCount(1);
    await link("Posts").click();
    await expect(row.getByText("Edit")).toBeVisible();
    await row.getByText("Delete").click();
    await expect(row).toHaveCount(0);
    expect(
      (await db.from("blog_posts").select("id").eq("id", postId)).data,
    ).toEqual([]);
    await link("Images").click();
    const tile = page
      .locator(".image-library>div")
      .filter({ has: page.locator(`img[src^="${path}"]`) });
    await tile.getByText("Delete").click();
    await expect(tile).toHaveCount(0);
    await button("Sign out").click();
    await expect(page.getByLabel("Password")).toBeVisible();
  } finally {
    await visitorContext.close();
    await db.auth.signInWithPassword({ email: email!, password: password! });
    await db.from("blog_posts").delete().eq("title", title);
    if (path)
      await db.storage
        .from("portfolio-journal")
        .remove([path.split("/").pop()!]);
  }
});

test("feed loads past tied publication dates and copies the article URL", async ({
  page,
  context,
  baseURL,
}) => {
  const {
    SUPABASE_URL: url,
    SUPABASE_PUBLISHABLE_KEY: key,
    BLOG_TEST_EMAIL: email,
    BLOG_TEST_PASSWORD: password,
  } = process.env;
  test.skip(
    url !== "http://127.0.0.1:55421" ||
      !email ||
      !password ||
      !key ||
      !baseURL?.startsWith("http://127.0.0.1:"),
    "Local isolated credentials required",
  );
  const db = createClient(url!, key!);
  const { error } = await db.auth.signInWithPassword({
    email: email!,
    password: password!,
  });
  expect(error).toBeNull();
  const published_at = new Date(Date.now() - 1000).toISOString();
  const group = randomUUID().slice(0, 8);
  const posts = Array.from({ length: 8 }, (_, index) => ({
    id: randomUUID(),
    title: group + " Entry " + index,
    body: "Test body " + index,
    slug: group + "-" + index,
    published_at,
  }));
  try {
    expect((await db.from("blog_posts").insert(posts)).error).toBeNull();
    await page.goto("/en/blog");
    await page.locator(".journal article").nth(5).scrollIntoViewIfNeeded();
    await expect(
      page.locator(".journal article").filter({ hasText: group }),
    ).toHaveCount(8);
    const post = posts[0];
    const entry = page
      .locator(".journal article")
      .filter({ hasText: post.title });
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.bringToFront();
    if (!(await page.evaluate(() => !!navigator.share))) {
      await entry.getByRole("button", { name: "Share" }).click();
      await expect(entry.getByRole("status")).toHaveText("Link copied");
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        baseURL + "/en/blog/" + post.slug,
      );
    }
    expect(await (await page.request.get("/sitemap.xml")).text()).toContain(
      "/en/blog/" + post.slug + "</loc>",
    );
  } finally {
    await db
      .from("blog_posts")
      .delete()
      .in(
        "id",
        posts.map((p) => p.id),
      );
  }
});
