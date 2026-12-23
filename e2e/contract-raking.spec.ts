import { expect, test, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract on Raking Light's veranda, then the edition's own
// pieces: the sliding screens, the handscroll, the stepping-stone path and
// the light dial.
editionContract("raking", { listSelector: "[data-project-list]" });

const [first] = projects;
if (!first) throw new Error("the fallback content has no projects");

const screens = (page: Page) => page.locator("button[data-screen]");

test.describe("Raking Light: the veranda", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "raking", "Raking Light only");
  });

  test("a screen slides aside and back, by click and by key", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const screen = screens(page).first();
    await expect(screen).toHaveAttribute("aria-pressed", "false");
    await expect(screens(page)).toHaveCount(projects.length);

    await screen.click();
    await expect(screen).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("li[data-project]").first()).toHaveAttribute(
      "data-open",
      ""
    );
    await expect(page.getByText(`1 of ${projects.length} open`)).toBeVisible();

    await screen.press("Space");
    await expect(screen).toHaveAttribute("aria-pressed", "false");
  });

  test("the arrow keys walk the screens, one tab stop for the row", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const all = screens(page);
    await expect(all.first()).toHaveAttribute("tabindex", "0");
    await expect(all.nth(1)).toHaveAttribute("tabindex", "-1");
    await all.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(all.nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(all.last()).toBeFocused();
    await page.keyboard.press("Home");
    await expect(all.first()).toBeFocused();
  });

  test("open screens stay open for the visit", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page.getByRole("button", { name: "Open every screen" }).click();
    await expect(
      page.getByText(`${projects.length} of ${projects.length} open`)
    ).toBeVisible();
    await page.reload();
    await expect(screens(page).last()).toHaveAttribute("aria-pressed", "true");
    await page.getByRole("button", { name: "Close them all" }).click();
    await expect(screens(page).last()).toHaveAttribute("aria-pressed", "false");
  });

  test("every stone's name is in the server HTML, screens or no screens", async ({
    request,
  }) => {
    const html = await (await request.get("/projects")).text();
    for (const project of projects) expect(html).toContain(project.name);
  });
});

test.describe("Raking Light: the handscroll", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "raking", "Raking Light only");
  });

  test("unrolls sideways on a wide screen", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "wide screens only");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoSettled(page, `/projects/${first.slug}`);
    const scroller = page.getByRole("region", { name: /handscroll/ });
    await expect(scroller).toBeVisible();
    const overflows = () =>
      scroller.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    await expect.poll(overflows).toBe(true);
    await page.getByRole("button", { name: "Unroll" }).click();
    await expect
      .poll(() => scroller.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(0);
    // The page itself never scrolls sideways; only the scroll does.
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth <=
          document.documentElement.clientWidth
      )
    ).toBe(true);
  });

  test("keeps its controls in view, unrolls by the wheel to the last part, then lets the page go", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "wide screens only");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await gotoSettled(page, `/projects/${first.slug}`);
    const scroller = page.getByRole("region", { name: /handscroll/ });
    await expect
      .poll(() =>
        scroller.evaluate((el) => el.scrollWidth > el.clientWidth + 1)
      )
      .toBe(true);
    const unroll = page.getByRole("button", { name: "Unroll" });
    const box = await unroll.boundingBox();
    const viewport = page.viewportSize();
    expect(box).not.toBeNull();
    expect((box?.y ?? 1e4) + (box?.height ?? 0)).toBeLessThan(
      viewport?.height ?? 0
    );
    const reading = page.getByText(/^Part \d+ of \d+$/);
    const total = Number(
      /of (\d+)/.exec((await reading.textContent()) ?? "")?.[1]
    );
    const sb = await scroller.boundingBox();
    await page.mouse.move((sb?.x ?? 0) + 300, (sb?.y ?? 0) + 300);
    for (let i = 0; i < 40; i++) {
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(60);
    }
    await expect(reading).toHaveText(`Part ${total} of ${total}`);
    await expect(unroll).toBeDisabled();
    // At its end the wheel scrolls the page again: the scroll holds no one.
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  });

  test("stacks as a plain page under reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, `/projects/${first.slug}`);
    const scroller = page.getByRole("region", { name: /handscroll/ });
    await expect(
      page.getByRole("heading", { level: 1, name: first.name })
    ).toBeVisible();
    expect(
      await scroller.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
    ).toBe(true);
    await expect(page.getByRole("button", { name: "Unroll" })).toBeHidden();
  });
});

test.describe("Raking Light: the path and the light", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "raking", "Raking Light only");
  });

  test("the stepping stones mark the page you stand on", async ({ page }) => {
    await gotoSettled(page, "/work");
    const path = page.getByRole("navigation", { name: "Pages" });
    await expect(path.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(path.locator('[aria-current="page"]')).toHaveAttribute(
      "href",
      "/work"
    );
  });

  test("the light dial holds an hour and lets it go", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const dial = page.getByRole("slider", { name: "Hour of the light" });
    await dial.focus();
    // Both ends, so the hour held always differs from the visitor's own
    // (before 06:00 their hour already reads as the first light).
    await page.keyboard.press("End");
    await expect(dial).toHaveAttribute("aria-valuetext", /18:00/);
    await page.keyboard.press("Home");
    await expect(dial).toHaveAttribute("aria-valuetext", /06:00/);
    await expect(
      page
        .locator("html")
        .evaluate((el) => el.style.getPropertyValue("--rl-day"))
    ).resolves.not.toBe("");
    await page.getByRole("button", { name: "Your own hour" }).click();
    await expect(
      page.getByRole("button", { name: "Your own hour" })
    ).toBeHidden();
  });

  test("a lost page shows the empty bay and every page that remains", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-stone");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Only the rings are left here"
    );
    await expect(
      page
        .getByRole("navigation", { name: "Pages that remain" })
        .getByRole("link")
    ).toHaveCount(8);
  });
});

test.describe("Raking Light: paper, hosts and hints", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "raking", "Raking Light only");
  });

  test("the resume never shows a local host", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("body")).not.toContainText("localhost");
  });

  test("the resume prints on one A4 sheet at a reading size", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("a[href='#main']").first()).toBeHidden();
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    // Readable on paper: nothing under 8pt, the body (the size most of the
    // text is set in) between 9 and 10pt.
    const sizes = await page.locator(".rl-sheet").evaluate((sheet) => {
      const px: number[] = [];
      const chars = new Map<number, number>();
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        px.push(size);
        const length = node.textContent.trim().length;
        chars.set(size, (chars.get(size) ?? 0) + length);
      }
      const [body] = [...chars].sort((a, b) => b[1] - a[1])[0] ?? [0];
      return { min: Math.min(...px), body };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.66);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
    expect(sizes.body).toBeLessThanOrEqual(13.34);
  });

  test("an internal link opens no preview card", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/lab");
    const link = page.locator("main a[href^='/']").first();
    await link.hover();
    await page.waitForTimeout(900);
    await expect(page.locator("[data-link-preview]")).toHaveCount(0);
  });

  test("a touch phone shows the search but no key hints", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "coarse pointer only");
    await gotoSettled(page, "/");
    const header = page.locator("header").first();
    await expect(header.getByRole("button", { name: "Search" })).toBeVisible();
    const hints = await header.evaluate((el) =>
      Array.from(el.querySelectorAll("*"))
        .filter((node) => node.getClientRects().length > 0)
        .some((node) =>
          Array.from(node.childNodes).some(
            (child) =>
              child.nodeType === Node.TEXT_NODE &&
              /⌘|Ctrl/.test(child.textContent ?? "")
          )
        )
    );
    expect(hints).toBe(false);
  });
});
