import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

editionContract("fiducial", { listSelector: "[data-project-list]" });

const first = projects[0];
const featured = projects.find((p) => p.featured) ?? first;
const firstSlug = first?.slug ?? "";
const firstName = first?.name ?? "";

test.describe("fiducial: the film gate", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("the four crosses hold the links and mark the current page", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const nav = page.getByRole("navigation", { name: "Primary" });
    for (const name of ["Projects", "Experience", "Lab", "About"])
      await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Projects", exact: true })
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(/^Roll \d+, frame \d+$/)).toBeAttached();
  });

  test("the lever advances the film to the next page", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const lever = page.getByRole("link", { name: /Advance the film to/ });
    await expect(lever).toHaveAttribute("href", "/work");
    await lever.click();
    await expect(page).toHaveURL(/\/work$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Experience" })
    ).toBeVisible();
  });
});

test.describe("fiducial: the scanning table", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("focusing a log row flies the stage and the reticle reads it", async ({
    page,
  }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, "/projects");
    const plate = page.locator(".fd-table-plate");
    const before = await plate.evaluate((el) => getComputedStyle(el).transform);
    const row = page.locator(`[data-fd-log] a[href="/projects/${firstSlug}"]`);
    await row.focus();
    await expect
      .poll(() => plate.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(before);
    await expect(
      page.locator(".fd-table-found").getByRole("link", { name: firstName })
    ).toBeVisible();
  });

  test("the table pans and resets from the keyboard", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const viewport = page.getByRole("group", { name: /Scanning table/ });
    const plate = page.locator(".fd-table-plate");
    await viewport.focus();
    await page.keyboard.press("+");
    const zoomed = await plate.evaluate((el) => getComputedStyle(el).transform);
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => plate.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(zoomed);
    await page.getByRole("button", { name: "Whole plate" }).click();
    await expect(page.getByText(/Proj\./)).toBeVisible();
  });

  test("a camera view tilts the chamber to part near and far", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    await page.getByText("View 1", { exact: true }).click();
    await expect(page.locator(".fd-table-viewport")).toHaveAttribute(
      "data-view",
      "1"
    );
  });
});

test.describe("fiducial: an event reconstructed", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("every track is a section with its measurements", async ({ page }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${firstSlug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: firstName })
    ).toBeVisible();
    const tracks = page.locator("section.fd-readout[id^='track-']");
    expect(await tracks.count()).toBeGreaterThan(0);
    for (const track of await tracks.all())
      await expect(track.getByText("Momentum")).toBeAttached();
  });

  test("picking a track reads it and lights it", async ({ page }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${firstSlug}`);
    const pick = page.getByRole("button", { name: "Read track 2" });
    await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#track-2")).toHaveAttribute("data-reading", "");
    await expect(
      page.locator(".fd-recon-surface [data-track='track-2']")
    ).toHaveAttribute("data-on", "");
  });

  test("sliding the camera redraws the tracks, the pair shows both views", async ({
    page,
  }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${firstSlug}`);
    const path = page
      .locator(".fd-recon-surface [data-path='track-1']")
      .first();
    const before = await path.getAttribute("d");
    const camera = page.getByRole("slider", { name: "Camera" });
    await camera.focus();
    for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
    await expect.poll(() => path.getAttribute("d")).not.toBe(before);
    await page.getByRole("button", { name: "Stereo pair" }).click();
    await expect(page.locator(".fd-recon-pair svg")).toHaveCount(2);
    await expect(camera).toBeDisabled();
  });

  test("a featured project's V says what came out of it", async ({ page }) => {
    test.skip(!featured?.featured, "no featured project");
    await gotoSettled(page, `/projects/${featured?.slug}`);
    const vee = page.locator("section#vee");
    await expect(
      vee.getByRole("heading", { name: /what came out of it/ })
    ).toBeVisible();
    await expect(vee.locator(".fd-vee-leg")).toHaveCount(2);
  });
});

test.describe("fiducial: the inner pages", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("about is the scanner's logbook", async ({ page }) => {
    await gotoSettled(page, "/about");
    for (const name of ["Kept by", "Shifts worked", "Correspondence"])
      await expect(
        page.getByRole("heading", { level: 2, name, exact: true })
      ).toBeVisible();
    await expect(page.locator(".fd-ledger-row").first()).toBeVisible();
  });

  test("a lost address is a blank frame on the table", async ({ page }) => {
    const response = await page.goto("/no-such-frame");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: /No event/ })
    ).toBeVisible();
    const pagesNav = page.getByRole("navigation", { name: "Every page" });
    await expect(
      pagesNav.getByRole("link", { name: /Projects/ })
    ).toBeVisible();
  });
});
