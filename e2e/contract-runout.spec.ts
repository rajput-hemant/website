import { expect, test } from "@playwright/test";

import { projects as fallbackProjects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, held to the shared ProjectList the crate is built on.
editionContract("runout", { listSelector: "[data-project-list]" });

test.describe("runout: the shelf", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("a spine for every page, the current one marked", async ({ page }) => {
    await gotoSettled(page, "/about");
    const shelf = page.getByRole("navigation", { name: "Primary" });
    for (const label of [
      "Home",
      "Projects",
      "Experience",
      "Lab",
      "About",
      "Now",
      "Ask",
      "Resume",
    ]) {
      await expect(shelf.getByRole("link", { name: label })).toBeAttached();
    }
    await expect(shelf.locator("[aria-current='page']")).toHaveAttribute(
      "href",
      "/about"
    );
  });
});

test.describe("runout: the crate", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("arrow keys flip from sleeve to sleeve", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const links = page.locator("#crate [data-project-link]");
    await links.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(links.nth(1)).toBeFocused();
    await expect
      .poll(() =>
        page
          .locator("#crate")
          .evaluate((el) =>
            el instanceof HTMLElement
              ? el.style.getPropertyValue("--current")
              : ""
          )
      )
      .toBe("1");
    await page.keyboard.press("ArrowUp");
    await expect(links.first()).toBeFocused();
  });

  test("the range and step buttons dig, the list toggle shows the plain list", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the controls are the same on touch");
    await gotoSettled(page, "/projects");
    await page.locator("#crate[data-dug]").waitFor({ state: "attached" });
    await page.getByRole("button", { name: "Forward a sleeve" }).click();
    const range = page.getByRole("slider", { name: "Dig through the crate" });
    await expect(range).toHaveValue("2");
    await page.getByRole("button", { name: "List" }).click();
    await expect(page.locator("#crate")).toHaveAttribute("data-view", "list");
    const last = fallbackProjects.at(-1);
    if (last) {
      await expect(
        page.getByRole("link", { name: new RegExp(last.name) }).first()
      ).toBeVisible();
    }
  });
});

test.describe("runout: the platter", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("the tracklist names each section and jumps to it", async ({ page }) => {
    const first = fallbackProjects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const tracks = page
      .getByRole("navigation", { name: "Tracks" })
      .getByRole("link");
    expect(await tracks.count()).toBeGreaterThan(0);
    const href = await tracks.last().getAttribute("href");
    expect(href).toMatch(/^#/);
    await tracks.last().click();
    await expect(page.locator(href ?? "#missing")).toBeInViewport();
  });

  test("credits are facts, notes are text", async ({ page }) => {
    const first = fallbackProjects[0];
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    await expect(page.getByRole("heading", { name: "Credits" })).toBeVisible();
    await expect(page.locator(".credits dl")).toBeVisible();
  });
});

test.describe("runout: the gatefold and the one-sheet", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("the liner notes are readable once the fold is scrolled open", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    await page
      .getByRole("heading", { name: "Repertoire" })
      .scrollIntoViewIfNeeded();
    await expect(page.locator(".gatefold-bio")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Repertoire" })
    ).toBeVisible();
  });

  test("the one-sheet never prints a local host", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("main")).not.toContainText("localhost");
  });
});

test.describe("runout: the empty crate", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("a missing page is an empty crate listing every page", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-release");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "An empty crate" })
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Every page", exact: true })
        .getByRole("link")
    ).toHaveCount(8);
  });
});
