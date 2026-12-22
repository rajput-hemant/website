import { expect, type Locator, type Page, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { gotoSettled } from "./support/site";

// The shared showcase contract: the imposed sheet is the shared ProjectList,
// placed page by page, with every page's link in the tab order.
editionContract("press", { listSelector: "[data-project-list]" });

const first = projects[0];

/**
 * Presses a plate key until its radio is checked. The keys bind after
 * hydration, and a settled network does not mean a hydrated page: on a busy
 * machine the key can land before the listener exists and is lost (the
 * radios themselves work before then, being native). Pressing the same
 * plate again is harmless.
 */
async function pressUntilChecked(page: Page, key: string, radio: Locator) {
  await expect(async () => {
    if (!(await radio.isChecked())) await page.locator("body").press(key);
    await expect(radio).toBeChecked({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
}

// The Press's own behaviours, on its two projects only.
test.describe("press edition", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      !testInfo.project.name.endsWith("-press"),
      "Press behaviours run on the Press projects only"
    );
  });

  test("the imposed sheet lists every project in data order and folds", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const items = page.locator("#imposed > li[data-slug]");
    await expect(items).toHaveCount(projects.length);
    await expect(items.first()).toHaveAttribute("data-slug", first?.slug ?? "");

    const fold = page.getByRole("button", { name: "Fold the sheet" });
    await expect(fold).toHaveAttribute("aria-pressed", "false");
    await fold.click();
    await expect(fold).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-imposition]")).toHaveAttribute(
      "data-folded",
      ""
    );
    // Folded, every project is still a link in the tab order.
    await expect(page.locator("#imposed a[data-project-link]")).toHaveCount(
      projects.length
    );
    await fold.click();
    await expect(fold).toHaveAttribute("aria-pressed", "false");
  });

  test("a project's signature matches its place on the sheet", async ({
    page,
  }) => {
    const slug = projects[1]?.slug ?? "";
    await gotoSettled(page, `/projects/${slug}`);
    await expect(page.getByText(/Sig\. 02 of/).first()).toBeVisible();
  });

  test("the plates separate by radio and by key", async ({ page }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const proof = page.locator("[data-separations]");
    await expect(
      proof.getByRole("radio", { name: /In register/ })
    ).toBeChecked();

    await proof.getByText("P1", { exact: true }).click();
    await expect(proof.getByRole("radio", { name: /Interface/ })).toBeChecked();

    // The keys come with the proof's tools, an island loaded after the
    // proof paints; its Loupe button says it is in.
    await expect(page.getByRole("button", { name: "Loupe" })).toBeVisible();
    await pressUntilChecked(
      page,
      "2",
      proof.getByRole("radio", { name: /Systems/ })
    );
    await pressUntilChecked(
      page,
      "4",
      proof.getByRole("radio", { name: /OK to print/ })
    );
  });

  test("the loupe moves by keyboard and goes away on Escape", async ({
    page,
  }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const toggle = page.getByRole("button", { name: "Loupe" });
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const lens = page.locator("[data-lens]");
    await expect(lens).toBeFocused();
    const before = await lens.boundingBox();
    await lens.press("Shift+ArrowRight");
    const after = await lens.boundingBox();
    expect((after?.x ?? 0) - (before?.x ?? 0)).toBeGreaterThan(0);
    await lens.press("Escape");
    await expect(lens).toHaveCount(0);
    await expect(toggle).toBeFocused();
  });

  test("titles name the sheet", async ({ page }) => {
    await gotoSettled(page, "/work");
    await expect(page).toHaveTitle(/^Experience/);
    await gotoSettled(page, "/no-such-sheet");
    await expect(page).toHaveTitle(/^Spoiled sheet/);
  });

  test("the cursor's register mark sits on the pointer over a link", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "The cursor is for a fine pointer");
    await gotoSettled(page, "/projects");
    const link = page.locator("#imposed a[data-project-link]").first();
    await link.scrollIntoViewIfNeeded();
    const box = await link.boundingBox();
    const x = Math.round((box?.x ?? 0) + 20);
    const y = Math.round((box?.y ?? 0) + 20);
    await page.mouse.move(x - 40, y - 40);
    await page.mouse.move(x, y, { steps: 4 });
    const cursor = page.locator("[data-over]").filter({
      has: page.locator("span"),
    });
    await expect(cursor).toHaveCount(1);
    await expect
      .poll(async () => {
        const mark = await cursor.locator("> span").first().boundingBox();
        if (!mark) return Infinity;
        return Math.max(
          Math.abs(mark.x + mark.width / 2 - x),
          Math.abs(mark.y + mark.height / 2 - y)
        );
      })
      .toBeLessThanOrEqual(2);
  });

  test("on a narrow imposed page the stamp never covers the folio", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/projects");
    const heads = page.locator("#imposed .imposed-head");
    await expect(heads).toHaveCount(projects.length);
    for (const head of await heads.all()) {
      const folio = await head.locator(".slug").boundingBox();
      const stamp = await head.locator(".imposed-stamp").boundingBox();
      if (!folio || !stamp) throw new Error("a page lost its folio or stamp");
      const apart =
        stamp.x >= folio.x + folio.width ||
        stamp.y >= folio.y + folio.height ||
        // A page printed head to head is turned: its stamp sits above.
        stamp.y + stamp.height <= folio.y ||
        stamp.x + stamp.width <= folio.x;
      expect(apart).toBe(true);
    }
  });

  test("home is a title sheet: its slug rule, then parts on rules, the bio in the first view", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/");
    await expect(page.getByText(/Sheet 01 of 08/).first()).toBeVisible();
    for (const name of ["Experience", "Selected projects", "Now"]) {
      await expect(
        page.getByRole("heading", { level: 2, name, exact: true })
      ).toBeVisible();
    }
    if (!isMobile) {
      // 1440 by 900: the bio and the way to the work sit above the fold.
      const work = page.getByRole("link", { name: "See the work" });
      const box = await work.boundingBox();
      expect((box?.y ?? Infinity) + (box?.height ?? 0)).toBeLessThanOrEqual(
        900
      );
    }
  });

  test("the current sheet's underline is at least 3:1 against the stock", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the header nav underline is checked once, at 1440");
    await gotoSettled(page, "/projects");
    const ratio = await page
      .locator('header a[aria-current="page"] span.underline')
      .first()
      .evaluate((el) => {
        const rgb = (value: string) =>
          (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        const lum = ([r = 0, g = 0, b = 0]: number[]) => {
          const ch = (c: number) => {
            const v = c / 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
        };
        const line = lum(rgb(getComputedStyle(el).textDecorationColor));
        // The stock is painted on the root or the body, whichever has it.
        const painted = [document.body, document.documentElement]
          .map((node) => getComputedStyle(node).backgroundColor)
          .find((colour) => !/rgba\(.*,\s*0\)$/.test(colour));
        const stock = lum(rgb(painted ?? "rgb(255, 255, 255)"));
        const [hi, lo] = line > stock ? [line, stock] : [stock, line];
        return (hi + 0.05) / (lo + 0.05);
      });
    expect(ratio).toBeGreaterThanOrEqual(3);
  });

  test("a project's card is its own proof sheet", async ({ page, request }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const image = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    expect(image ?? "").toMatch(/\/projects\/[a-z0-9-]+\/opengraph-image/);
    const response = await request.get(new URL(image ?? "").pathname);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });

  test("a lone lab test takes the whole sheet", async ({ page, isMobile }) => {
    test.skip(isMobile, "one column on phones either way");
    await gotoSettled(page, "/lab");
    const list = page.locator("main ul:has(> li > a[href^='/lab/'])").first();
    const items = list.locator("> li");
    test.skip(
      (await items.count()) !== 1,
      "more than one test is on the sheet"
    );
    const [ul, li] = await Promise.all([
      list.boundingBox(),
      items.first().boundingBox(),
    ]);
    expect(li?.width ?? 0).toBeGreaterThan((ul?.width ?? 0) * 0.9);
  });

  test("the command menu fades its last rows instead of cutting one", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    await expect(async () => {
      if (!(await page.getByRole("dialog").isVisible())) {
        await page.keyboard.press("Control+k");
      }
      await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 10_000 });
    const mask = await page
      .locator("[cmdk-list]")
      .evaluate((el) => getComputedStyle(el).maskImage);
    expect(mask).toContain("linear-gradient");
  });

  test("the live press carries its callouts, tied to points on it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "callouts are drawn from sm up");
    await gotoSettled(page, "/");
    const figure = page.locator("figure:has([data-scene-slot])").first();
    await expect(figure.locator("[data-scene-live]")).toHaveCount(1, {
      timeout: 30_000,
    });
    const slot = await figure.locator("[data-scene-slot]").boundingBox();
    if (!slot) throw new Error("the press has no slot");
    const ends: number[] = [];
    for (const id of ["p1", "p2", "sheet"]) {
      const callout = figure.locator(`[data-callout="${id}"]`);
      // The leader starts at the point on the press.
      const line = callout.locator(".press-callout-line");
      await expect(line).toBeVisible();
      const dot = await line.boundingBox();
      const label = await callout.locator(".press-callout-text").boundingBox();
      if (!dot || !label) throw new Error(`callout ${id} is not placed`);
      // The point is on the press, inside its slot.
      expect(dot.x).toBeGreaterThan(slot.x);
      expect(dot.x).toBeLessThan(slot.x + slot.width);
      expect(dot.y).toBeGreaterThan(slot.y);
      expect(dot.y).toBeLessThan(slot.y + slot.height);
      ends.push(label.x);
    }
    // Every label starts on the one column, as on the poster.
    expect(Math.max(...ends) - Math.min(...ends)).toBeLessThan(1.5);
  });
});
