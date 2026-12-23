import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, held to ProjectList.
editionContract("equipoise", { listSelector: "[data-project-list]" });

const first = projects.find((project) => project.stack.length > 1);

test.describe("equipoise: the mobile", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "equipoise",
      "Equipoise-only UI"
    );
  });

  test("the index hangs every project, with the checklist in the server HTML", async ({
    page,
    request,
  }) => {
    const html = await (await request.get("/projects")).text();
    for (const project of projects) expect(html).toContain(project.name);
    await gotoSettled(page, "/projects");
    await expect(
      page.locator("[data-project-list] > [data-project]")
    ).toHaveCount(projects.length);
    // The poster stands in for the scene, so the mobile is there either way.
    await expect(
      page.locator(".eq-hall [data-scene-poster]").first()
    ).toBeAttached();
  });

  test("taking a weight off tips the arm and says so; putting it back levels it", async ({
    page,
  }) => {
    test.skip(first === undefined, "needs a project with tools");
    if (!first) return;
    await gotoSettled(page, `/projects/${first.slug}`);
    const tool = first.stack[0] ?? "";
    const weights = page.getByRole("group", { name: /Weights/ });
    const toggle = weights.getByRole("button", { name: tool, exact: true });
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const status = page.locator("[aria-live='polite']", {
      hasText: "Every weight on",
    });
    await expect(status).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await expect(
      page.getByText(
        new RegExp(
          `Without ${tool.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}, the arm tips \\d+°`
        )
      )
    ).toBeVisible();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByText("Every weight on: the arm hangs level.")
    ).toBeVisible();
  });

  test("the header's small mobile marks the current page", async ({ page }) => {
    await gotoSettled(page, "/work");
    await expect(page.locator("header .eq-navmobile")).toBeAttached();
    const primary = page.getByRole("navigation", { name: "Primary" });
    await expect(
      primary.getByRole("link", { name: "Experience" })
    ).toHaveAttribute("aria-current", "page");
  });

  test("the work register lists every role as an article", async ({ page }) => {
    await gotoSettled(page, "/work");
    const register = page.getByRole("list", {
      name: "Every role, newest first",
    });
    const roles = register.getByRole("article");
    expect(await roles.count()).toBeGreaterThan(0);
    await expect(
      roles.first().getByRole("heading", { level: 2 })
    ).toBeVisible();
  });

  test("every sheet on the index is labelled, in the layout on screen", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const visible = page.locator(".eq-hall .eq-tag:visible");
    await expect(visible).toHaveCount(projects.length);
  });

  test("the register hangs as a mobile too, one sheet a role", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const roles = await page
      .getByRole("list", { name: "Every role, newest first" })
      .getByRole("article")
      .count();
    const frame = page.locator('[data-scene-route="work"]');
    await expect(frame.locator("[data-scene-poster]")).toBeAttached();
    // Each role card names the sheet it hangs as.
    await expect(
      page.locator(".eq-register > li[data-scene-item]")
    ).toHaveCount(roles);
  });

  test("print leaves the skip link and the weights off the paper", async ({
    page,
  }) => {
    test.skip(first === undefined, "needs a project with tools");
    if (!first) return;
    await gotoSettled(page, `/projects/${first.slug}`);
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("link", { name: "Skip to content" })
    ).toBeHidden();
    await expect(page.getByRole("group", { name: /Weights/ })).toBeHidden();
    await expect(
      page.getByRole("heading", { level: 1, name: first.name })
    ).toBeVisible();
  });

  test("a missing page hangs every page from one rod", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "Nothing hangs here" })
    ).toBeVisible();
    const pagesNav = page.getByRole("navigation", { name: "Pages" });
    await expect(
      pagesNav.getByRole("link", { name: /Projects/ })
    ).toHaveAttribute("href", "/projects");
  });
});
