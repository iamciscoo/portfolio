import { test, expect } from "./fixtures";
import AxeBuilder from "@axe-core/playwright";
import path from "node:path";

test("desktop hero fills viewport, Nashivai is second, projects auto-glide continuously, and desktop shows full chip grid", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 920 });
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/en");

  // Desktop hero fills the full viewport below the 72px header with zero bottom strip.
  const heroBox = await page.locator(".cinematic-hero").boundingBox();
  expect(heroBox).not.toBeNull();
  expect(heroBox!.y + heroBox!.height).toBeGreaterThanOrEqual(918);

  // Desktop nav includes Skills and omits Design Studio.
  const nav = page.locator(".desktop-nav");
  await expect(nav.getByRole("link", { name: "Skills", exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "Design Studio", exact: true })).toHaveCount(0);

  // Nashivai Safaris is second and Contigo is third in "A few things I've built".
  const projectTitles = await page
    .locator("#selected-work .showcase-rail article h3")
    .allInnerTexts();
  expect(projectTitles[1]).toBe("Nashivai Safaris");
  expect(projectTitles[2]).toBe("Contigo");

  // Native scrollbar is hidden on the showcase rail.
  await expect(page.locator("#selected-work .showcase-rail")).toHaveCSS(
    "scrollbar-width",
    "none",
  );

  // Auto-glide keeps running even after scrolling past the slider and returning.
  const work = page.locator("#selected-work");
  await work.scrollIntoViewIfNeeded();
  await page.mouse.move(10, 10);
  const rail = work.locator(".showcase-rail");
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft), { timeout: 6000 })
    .toBeGreaterThan(8);

  // Scroll down past the showcase, then scroll back up and confirm glide resumes.
  await page.locator(".studio-section").scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await work.scrollIntoViewIfNeeded();
  await page.mouse.move(10, 10);
  const before = await rail.evaluate((el) => el.scrollLeft);
  await expect
    .poll(() => rail.evaluate((el) => el.scrollLeft), { timeout: 6000 })
    .toBeGreaterThan(before + 6);

  // Desktop skills chips wrap cleanly into a full grid (sliders are mobile-only).
  const section = page.locator("#skills");
  await section.scrollIntoViewIfNeeded();
  await expect(section.locator(".pill-slider-btn")).toBeHidden();
  const chipTrackHeight = await section
    .locator(".skills-chips-slider .pill-slider-track")
    .evaluate((el) => el.getBoundingClientRect().height);
  expect(chipTrackHeight).toBeGreaterThan(100);

  // Active light-mode chips maintain crisp contrast.
  const backendBtn = section.getByRole("button", { name: /Backend & data/i });
  await backendBtn.click();
  const backendStyles = await backendBtn.evaluate((el) => {
    const s = getComputedStyle(el);
    return { bg: s.backgroundColor, color: s.color };
  });
  expect(backendStyles.bg).toBe("rgb(32, 34, 36)");
  expect(backendStyles.color).toBe("rgb(244, 243, 239)");
  await section.getByRole("button", { name: /^All\b/i }).click();

  const captureDir = process.env.CAPTURE_QA_DIR;
  if (captureDir) {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(200);
    await page.screenshot({
      path: path.join(captureDir, "hero-desktop-fit.png"),
    });
    await section.scrollIntoViewIfNeeded();
    await page.waitForTimeout(250);
    await section.screenshot({
      path: path.join(captureDir, "home-skills-desktop-grid.png"),
    });
  }

  const scan = await new AxeBuilder({ page })
    .include("#skills")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(scan.violations.map((v) => v.id)).toEqual([]);
  expect(errors).toEqual([]);
});

test("mobile uses single-row sliders and shrinks GitHub map with zero overflow", async ({
  page,
}) => {
  const captureDir = process.env.CAPTURE_QA_DIR;
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/en");
    const section = page.locator("#skills");
    await section.scrollIntoViewIfNeeded();

    const fit = await page.evaluate(() => {
      const board = document.querySelector(".git-map-board");
      const filterTrack = document.querySelector(
        ".skills-filters-slider .pill-slider-track",
      );
      const chipTrack = document.querySelector(
        ".skills-chips-slider .pill-slider-track",
      );
      return {
        pageScroll: document.documentElement.scrollWidth,
        viewport: innerWidth,
        boardScroll: board ? board.scrollWidth : 0,
        boardClient: board ? board.clientWidth : 0,
        filterHeight: filterTrack ? filterTrack.getBoundingClientRect().height : 0,
        chipHeight: chipTrack ? chipTrack.getBoundingClientRect().height : 0,
      };
    });
    expect(fit.pageScroll).toBeLessThanOrEqual(fit.viewport + 1);
    expect(fit.boardScroll).toBeLessThanOrEqual(fit.boardClient + 1);
    expect(fit.filterHeight).toBeLessThan(50);
    expect(fit.chipHeight).toBeLessThan(50);

    if (captureDir && width === 390) {
      await page.waitForTimeout(250);
      await section.screenshot({
        path: path.join(captureDir, "home-skills-mobile-sliders.png"),
      });
    }
  }
});

test("dedicated /skills page shows 3D sphere and stack above the fold on initial load", async ({
  page,
}) => {
  const captureDir = process.env.CAPTURE_QA_DIR;
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/en/skills");

  // 3D sphere stage starts well above the fold and fits on initial viewport load.
  const sphereBox = await page.locator(".tech-sphere-stage").boundingBox();
  expect(sphereBox).not.toBeNull();
  expect(sphereBox!.y).toBeLessThan(260);
  expect(sphereBox!.y + sphereBox!.height).toBeLessThan(760);

  await expect(page.locator(".skills-discipline-card")).toHaveCount(4);
  await expect(page.locator(".skills-repos-section")).toHaveCount(0);

  if (captureDir) {
    await page.waitForTimeout(300);
    await page.screenshot({
      path: path.join(captureDir, "skills-page-above-fold.png"),
    });
  }

  const lightScan = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(lightScan.violations.map((v) => v.id)).toEqual([]);
});

test("every main route shows primary content above the fold without excess top whitespace", async ({
  page,
}) => {
  const captureDir = process.env.CAPTURE_QA_DIR;
  await page.setViewportSize({ width: 1440, height: 860 });

  const checks: Array<[string, string, string, number]> = [
    ["/en/projects/nashivai-safaris", ".case-cover", "audit-case-study.png", 385],
    ["/en/projects", ".project-card", "audit-projects.png", 360],
    ["/en/about", ".about-photo-intro img", "audit-about.png", 260],
    ["/en/journey", ".journey-photo", "audit-journey.png", 300],
    ["/en/services", ".service-detail", "audit-services.png", 380],
    ["/en/pricing", ".pricing-package", "audit-pricing.png", 440],
    ["/en/contact", ".inquiry-form", "audit-contact.png", 360],
  ];

  for (const [route, selector, file, maxTop] of checks) {
    await page.goto(route);
    const box = await page.locator(selector).first().boundingBox();
    expect(box, route).not.toBeNull();
    expect(box!.y, `${route} -> ${selector}`).toBeLessThanOrEqual(maxTop);
    if (captureDir) {
      await page.waitForTimeout(180);
      await page.screenshot({ path: path.join(captureDir, file) });
    }
  }
});

