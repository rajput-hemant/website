import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The shared showcase contract: the bed on /projects is the shared list.
editionContract("herbarium", { listSelector: "[data-project-list]" });

test.describe("herbarium: the key, the sheet and the cabinet", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "herbarium",
      "runs on the herbarium projects"
    );
  });

  test("the key narrows the bed to one specimen and opens its sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const bed = page.locator("[data-project-list]");
    await expect(bed.locator("[data-wilted]")).toHaveCount(0);
    // Always take lead a until a specimen is determined.
    for (let i = 0; i < projects.length; i++) {
      const lead = page.locator(".key-lead").first();
      if ((await lead.count()) === 0) break;
      await lead.click();
    }
    await expect(page.getByText("Determined")).toBeVisible();
    await expect(bed.locator("[data-wilted]")).toHaveCount(projects.length - 1);
    const open = page.getByRole("link", { name: /^Open the full sheet for / });
    await expect(open).toBeVisible();
    // Going back to the start brings the whole bed back.
    await page
      .getByRole("button", { name: "Start again from couplet 1" })
      .click();
    await expect(bed.locator("[data-wilted]")).toHaveCount(0);
    await expect(page.getByText(/^Couplet 1 of /)).toBeVisible();
  });

  test("the printed key ends every lead at a couplet or a sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const ends = page.locator(".printed-key .key-line__end");
    await expect(ends).toHaveCount(projects.length);
    for (const project of projects) {
      await expect(
        page.locator(`.printed-key a[href="/projects/${project.slug}"]`)
      ).toHaveCount(1);
    }
  });

  test("the sheet zooms under the hand lens and its pins go to the slips", async ({
    page,
  }) => {
    const first = projects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    await expect(mount).toBeVisible();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(page.getByText("×1.5")).toBeVisible();
    await mount.focus();
    await page.keyboard.press("0");
    await expect(page.getByText("×1.0")).toBeVisible();
    const pin = page.locator(".det-pin").first();
    const target = await pin.getAttribute("href");
    await pin.click();
    await expect(page).toHaveURL(new RegExp(`${target ?? ""}$`));
    // The fragment packet opens to the habitat.
    await page.getByText("Fragment packet").click();
    await expect(page.getByText("Habitat · the stack")).toBeVisible();
  });

  test("a first drag on the whole sheet brings the lens in, and moves it", async ({
    page,
  }) => {
    const first = projects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    await mount.scrollIntoViewIfNeeded();
    await expect(page.getByText("×1.0")).toBeVisible();
    const plate = page.locator(".deep-sheet__plate");
    const box = await mount.boundingBox();
    if (!box) throw new Error("the mount has no box");
    const x = box.x + box.width * 0.5;
    const y = box.y + box.height * 0.45;
    // A sideways drag at x1.0, the first thing anyone does with the sheet.
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(x - i * 14, y);
    await page.mouse.up();
    await expect(page.getByText("×1.6")).toBeVisible();
    const moved = await plate.evaluate((el) => el.style.transform);
    expect(moved).not.toBe("translate3d(0px, 0px, 0px) scale(1)");
    // The same drag goes on to move the magnified sheet: a second one pans.
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(x + i * 10, y);
    await page.mouse.up();
    await expect
      .poll(() => plate.evaluate((el) => el.style.transform))
      .not.toBe(moved);
    await expect(page.getByText("×1.6")).toBeVisible();
    // And the whole sheet comes back with one press.
    await page.getByRole("button", { name: "Whole sheet" }).click();
    await expect(page.getByText("×1.0")).toBeVisible();
  });

  test("the fragment packet puts its slip back on Escape or a press off it", async ({
    page,
  }) => {
    const first = projects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const packet = page.locator("details.packet");
    const front = packet.locator("summary");
    await front.click();
    await expect(packet).toHaveAttribute("open", "");
    await page.keyboard.press("Escape");
    await expect(packet).not.toHaveAttribute("open", "");
    await expect(front).toBeFocused();
    await front.click();
    await expect(packet).toHaveAttribute("open", "");
    await page.getByRole("heading", { level: 1 }).click();
    await expect(packet).not.toHaveAttribute("open", "");
  });

  test("with motion off the bed's poster follows the key too", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects");
    const poster = page.locator(".bed-stage [data-scene-poster]");
    await expect(poster).toBeVisible();
    await expect(poster.locator("[data-wilted]")).toHaveCount(0);
    await page.locator(".key-lead").first().click();
    await expect(poster.locator("[data-wilted]").first()).toBeAttached();
    const wilted = await poster.locator("[data-wilted]").count();
    const bed = page.locator("[data-project-list] [data-wilted]");
    await expect(bed).toHaveCount(wilted);
  });

  test("on a phone the bed stands just above the key, in view", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "phone layout");
    await gotoSettled(page, "/projects");
    const stage = page.locator(".bed-stage");
    const lead = page.locator(".key-lead").first();
    await expect(stage).toBeInViewport();
    await expect(lead).toBeInViewport();
    const s = await stage.boundingBox();
    const l = await lead.boundingBox();
    expect((s?.y ?? 0) + (s?.height ?? 0)).toBeLessThan(l?.y ?? 0);
  });

  test("every cabinet tab can be reached on a short laptop window", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("desktop"), "wide layout");
    await page.setViewportSize({ width: 1280, height: 800 });
    await gotoSettled(page, "/work");
    const tabs = page.getByRole("navigation", { name: "Cabinet" });
    const last = tabs.getByRole("link").last();
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  test("the cabinet tabs name every page and mark the open one", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const tabs = page.getByRole("navigation", { name: "Cabinet" });
    await expect(tabs.getByRole("link")).toHaveCount(8);
    await expect(
      tabs.getByRole("link", { name: /Experience/ })
    ).toHaveAttribute("aria-current", "page");
  });

  test("the notebook turns its pages", async ({ page }) => {
    await gotoSettled(page, "/about");
    const book = page.getByRole("region", {
      name: "The collector's field notebook",
    });
    await expect(book).toBeVisible();
    const start = await book.evaluate((el) => el.scrollLeft);
    await page.getByRole("button", { name: /Turn over/ }).click();
    await expect
      .poll(() => book.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(start);
  });
});
