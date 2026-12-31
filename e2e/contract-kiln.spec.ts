import { pages } from "@/flavors/kiln/content";
import { expect, test, type Page } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, held to the shared ProjectList.
editionContract("kiln", { listSelector: "[data-project-list]" });

const DETAIL = "/projects/infinitunes";

/** Layout shift so far, summed from the buffered entries the page saw. */
const shift = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if ("value" in entry && typeof entry.value === "number") {
              const recent =
                "hadRecentInput" in entry && entry.hadRecentInput === true;
              if (!recent) total += entry.value;
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(total), 300);
      })
  );

/**
 * A browser with no WebGL at all: every WebGL context request comes back
 * empty. Written as a string so it runs before any page script.
 */
const withoutWebGL = (page: Page) =>
  page.addInitScript(`(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return /webgl/i.test(String(type)) ? null : original.call(this, type, ...rest);
    };
  })();`);

test.describe("kiln: the studio shelf", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "Kiln-only UI");
  });

  test("the shelf steps pot by pot, the centred one marked", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const items = page.locator("[data-rail] [data-project]");
    await expect(items.first()).toBeVisible();
    const next = page.getByRole("button", { name: "Next piece" });
    await expect(next).toBeEnabled();
    await expect(page.locator("[data-centre]")).toHaveCount(1);
    const first = await page.locator("[data-centre]").getAttribute("data-slug");
    await next.click();
    await expect
      .poll(() => page.locator("[data-centre]").getAttribute("data-slug"))
      .not.toBe(first);
    await expect(page.getByText(/^2 of \d+$/)).toBeVisible();
  });

  test("a pot's link leads to its page on the wheel", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page
      .locator("[data-rail] [data-project-link]")
      .first()
      .press("Enter");
    await expect(page).toHaveURL(/\/projects\/[^/]+$/);
    await expect(page.getByText(/on the wheel/i).first()).toBeVisible();
  });

  test("a mouse drags the shelf along without opening a piece", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Mouse only");
    await gotoSettled(page, "/projects");
    const rail = page.locator("[data-rail]");
    await expect(rail).toHaveAttribute("data-draggable", "");
    const card = page.locator("[data-centre] .rail-card");
    const box = await card.boundingBox();
    if (!box) throw new Error("no centred card");
    const before = await rail.evaluate((el) => el.scrollLeft);
    await page.mouse.move(box.x + box.width / 2, box.y + 20);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++)
      await page.mouse.move(box.x + box.width / 2 - i * 40, box.y + 20);
    await page.mouse.up();
    await expect
      .poll(() => rail.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(before + 100);
    await expect(page).toHaveURL(/\/projects$/);
    // The position rule marks the lot in the middle.
    await expect(page.locator(".rail-tick-n[data-on]")).toHaveCount(1);
  });

  test("a press released off the shelf ends the drag: hovering back moves nothing", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Mouse only");
    await gotoSettled(page, "/projects");
    const rail = page.locator("[data-rail]");
    await expect(rail).toHaveAttribute("data-draggable", "");
    // A pot that is not the live one: the lot to the right of the middle.
    const card = page
      .locator("[data-rail] [data-project]:not([data-centre]) .rail-card")
      .last();
    await card.scrollIntoViewIfNeeded();
    const railBox = await rail.boundingBox();
    const box = await card.boundingBox();
    if (!railBox || !box) throw new Error("no shelf");
    const x = Math.min(box.x + box.width / 2, railBox.x + railBox.width - 40);
    const y = box.y + 20;
    // Press, leave the shelf straight up without going sideways, release.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, railBox.y - 60, { steps: 6 });
    await page.mouse.move(x + 2, 4, { steps: 4 });
    await page.mouse.up();
    const before = await rail.evaluate((el) => el.scrollLeft);
    // Hover back over the shelf and along it with no button held.
    await page.mouse.move(x, y, { steps: 6 });
    await page.mouse.move(x - 300, y, { steps: 12 });
    await page.mouse.move(x - 500, y + 10, { steps: 8 });
    await page.waitForTimeout(400);
    expect(await rail.evaluate((el) => el.scrollLeft)).toBe(before);
    await expect(rail).not.toHaveAttribute("data-dragging", "");
    await expect(page).toHaveURL(/\/projects$/);
  });

  test("one drag turns and tilts the pot, and the look inside holds", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a finger's upright move scrolls");
    await gotoSettled(page, "/");
    const stage = page.locator("[data-scene-slot]").first();
    await stage.scrollIntoViewIfNeeded();
    const look = stage.getByRole("button", { name: "Look inside" });
    await expect(look).toBeVisible({ timeout: 20_000 });
    // The stage says how to handle it.
    const hint = stage.getByText("down to look in");
    await expect(hint).toBeVisible();
    const hintX = (await hint.boundingBox())?.x;
    const box = await stage.boundingBox();
    if (!box) throw new Error("no stage");
    const x = box.x + box.width / 2;
    const y0 = await page.evaluate(() => window.scrollY);
    await page.mouse.move(x, box.y + box.height * 0.35);
    await page.mouse.down();
    await page.mouse.move(x, box.y + box.height * 0.7, { steps: 6 });
    await expect(page.locator("[data-tilting]")).toHaveCount(1);
    // Sideways in the same press turns it while it is looked into.
    await page.mouse.move(x + 80, box.y + box.height * 0.7, { steps: 6 });
    await expect(page.locator("[data-turning]")).toHaveCount(1);
    // The page does not scroll under a mouse.
    expect(await page.evaluate(() => window.scrollY)).toBe(y0);
    await page.mouse.up();
    await expect(page.locator("[data-tilting]")).toHaveCount(0);
    // The tilt holds, and the button now levels it.
    const levelIt = stage.getByRole("button", { name: "Level it" });
    await expect(levelIt).toBeVisible();
    await expect(stage.getByText("looking in")).toBeVisible();
    // The sentence stays put: the state is set under it, not after it.
    expect((await hint.boundingBox())?.x).toBe(hintX);
    await levelIt.click();
    await expect(look).toBeVisible();
    // An upward drag brings the eye down to the pot's height.
    await page.mouse.move(x, box.y + box.height * 0.6);
    await page.mouse.down();
    await page.mouse.move(x, box.y + box.height * 0.3, { steps: 6 });
    await page.mouse.up();
    await expect(stage.getByText("at eye level")).toBeVisible();
    // Home on the button levels it; Down looks in, Up comes back.
    await stage.getByRole("button", { name: "Level it" }).focus();
    await page.keyboard.press("Home");
    await expect(look).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(stage.getByRole("button", { name: "Level it" })).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(look).toBeFocused();
  });

  test("a finger looks inside with the button, and the clock sleeps after", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const stage = page.locator("[data-scene-slot]").first();
    await stage.scrollIntoViewIfNeeded();
    const look = stage.getByRole("button", { name: "Look inside" });
    await expect(look).toBeVisible({ timeout: 20_000 });
    await look.click();
    const levelIt = stage.getByRole("button", { name: "Level it" });
    await expect(levelIt).toBeVisible();
    // The view eases there and the session stops drawing.
    await page.waitForTimeout(2500);
    const frames = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let n = 0;
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            n++;
            return raf(cb);
          };
          setTimeout(() => {
            window.requestAnimationFrame = raf;
            resolve(n);
          }, 1500);
        })
    );
    expect(frames).toBe(0);
    // The shelf tilts with the pot: seen from above its top reads deeper.
    const depth = await stage.evaluate((el) =>
      Number(el.style.getPropertyValue("--shelf-depth"))
    );
    expect(depth).toBeGreaterThan(2);
    await levelIt.click();
    await expect(look).toBeVisible();
    await expect
      .poll(() =>
        stage.evaluate((el) => el.style.getPropertyValue("--shelf-depth"))
      )
      .toBe("");
  });

  test("Home's shelf sends its pots light and fetches no piece page on scroll", async ({
    page,
  }) => {
    const fetched: string[] = [];
    page.on("request", (req) => {
      const url = new URL(req.url());
      if (url.searchParams.has("_rsc") && url.pathname.startsWith("/projects/"))
        fetched.push(url.pathname);
    });
    await gotoSettled(page, "/");
    // Every pot's speckle is one path, not a circle a dot.
    await expect(page.locator("main li svg circle")).toHaveCount(0);
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 50));
      }
    });
    await page.waitForTimeout(1500);
    // The shelf's nine links wait for a click (the stage's own piece link
    // may prefetch, under more than one key).
    expect(new Set(fetched).size).toBeLessThanOrEqual(1);
  });

  test("on paper the plank's numbers are 8pt", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    const sizes = await page
      .locator(".rail-lot")
      .evaluateAll((els) =>
        els.map((el) => parseFloat(getComputedStyle(el).fontSize))
      );
    expect(sizes.length).toBeGreaterThan(0);
    for (const px of sizes)
      expect(px).toBeGreaterThanOrEqual((8 * 4) / 3 - 0.01);
  });

  test("on paper the shelf drops its controls", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-rail-controls]")).toBeHidden();
    await expect(page.locator(".rail-scale-slot")).toBeHidden();
    await expect(page.getByText(/Scroll or drag along the shelf/)).toBeHidden();
    await gotoSettled(page, DETAIL);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".bench-wire")).toBeHidden();
    await expect(page.locator(".bench-tiles")).toBeHidden();
    await expect(
      page.getByRole("heading", { name: /Glaze recipe/ })
    ).toBeVisible();
  });

  test("the shelf and the wheel load without shifting", async ({ page }) => {
    for (const path of [
      "/projects",
      DETAIL,
      "/about",
      "/lab/signature-field",
    ]) {
      await gotoSettled(page, path);
      await page.waitForTimeout(1_500);
      expect(await shift(page), path).toBeLessThan(0.01);
    }
  });
});

test.describe("kiln: the wheel", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "Kiln-only UI");
  });

  test("the cutting wire reads the wall as it cuts", async ({ page }) => {
    await gotoSettled(page, DETAIL);
    const wire = page.getByRole("slider", { name: "The cutting wire" });
    await expect(wire).toHaveValue("0");
    await wire.focus();
    await page.keyboard.press("End");
    await expect(wire).toHaveValue("100");
    await expect(page.locator("output").first()).toContainText(
      /Wall [\d.]+ mm/
    );
  });

  test("the wire's figures change as it draws in, true at the axis", async ({
    page,
  }) => {
    await gotoSettled(page, DETAIL);
    const wire = page.getByRole("slider", { name: "The cutting wire" });
    const output = page.locator(".bench-wire output");
    await wire.focus();
    for (let i = 0; i < 45; i++) await page.keyboard.press("ArrowRight");
    const slant = await output.innerText();
    await page.keyboard.press("End");
    const through = await output.innerText();
    expect(slant).toMatch(/Wall [\d.]+ mm/);
    expect(through).not.toBe(slant);
    // The paper cut is the same plane as the live one: drawn where it stands.
    await expect(page.locator("[data-section-drawing]")).toHaveCount(1);
  });

  test("throw it again stays on the poster and redraws the plate", async ({
    page,
  }) => {
    // Motion off: no live pot, only the plate.
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, DETAIL);
    const again = page.getByRole("button", { name: "Throw it again" });
    await expect(again).toBeVisible();
    await again.click();
    await expect(again).toBeVisible();
  });

  test("a glaze test tile dips the pot and reads the notes", async ({
    page,
  }) => {
    await gotoSettled(page, DETAIL);
    const tiles = page.getByRole("radiogroup").or(page.locator("fieldset"));
    const radios = tiles.first().getByRole("radio");
    expect(await radios.count()).toBeGreaterThan(1);
    await expect(radios.first()).toBeChecked();
    await radios.nth(1).check({ force: true });
    await expect(radios.nth(1)).toBeChecked();
    await expect(page.locator(".bench-reading")).toContainText(/dipped in/i);
  });

  test("every tile has its own glaze and its own words", async ({ page }) => {
    await gotoSettled(page, DETAIL);
    const radios = page.locator("fieldset").first().getByRole("radio");
    const count = await radios.count();
    const glazes: string[] = [];
    const quotes: string[] = [];
    for (let i = 1; i < count; i++) {
      await radios.nth(i).check({ force: true });
      const label = await page.locator(".bench-reading .label").innerText();
      glazes.push(label.replace(/^.*dipped in\s*/i, "").toLowerCase());
      quotes.push(
        ...(await page.locator(".bench-reading blockquote p").allInnerTexts())
      );
    }
    const own = (
      await page
        .locator(".tile-pick")
        .first()
        .locator(".tile-parts")
        .innerText()
    ).toLowerCase();
    // Eight glazes on the shelf, one of them the pot's own: past seven
    // tiles a glaze has to come round again.
    expect(new Set(glazes).size).toBe(Math.min(glazes.length, 7));
    expect(new Set(glazes.slice(0, 7)).size).toBe(Math.min(glazes.length, 7));
    expect(glazes).not.toContain(own);
    expect(new Set(quotes).size).toBe(quotes.length);
  });

  test("without WebGL the wheel keeps its drawing and every control", async ({
    page,
  }) => {
    await withoutWebGL(page);
    await gotoSettled(page, DETAIL);
    await expect(page.locator(".stage svg").first()).toBeVisible();
    const wire = page.getByRole("slider", { name: "The cutting wire" });
    await wire.focus();
    await page.keyboard.press("End");
    await expect(page.locator("output").first()).toContainText(/Wall/);
    await gotoSettled(page, "/projects");
    // The centred bay shows its pot from the stage's own poster.
    await expect(
      page.locator("[data-centre] [data-scene-poster] svg")
    ).toBeVisible();
    await expect(page.locator(".rail-plate").nth(1)).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Next piece" })
    ).toBeEnabled();
  });
});

test.describe("kiln: the maker's stamps and the firing chart", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "Kiln-only UI");
  });

  test("a stamp for every page, the current one pressed", async ({ page }) => {
    await gotoSettled(page, "/work");
    const stamps = page.getByRole("navigation", { name: "Maker's stamps" });
    for (const entry of pages) {
      await expect(
        stamps.getByRole("link", { name: entry.label, exact: true })
      ).toHaveAttribute("href", entry.href);
    }
    await expect(stamps.locator('a[aria-current="page"]')).toHaveAttribute(
      "href",
      "/work"
    );
  });

  test("the pyrometer reads the kiln month by month", async ({ page }) => {
    await gotoSettled(page, "/about");
    const dial = page.getByRole("slider", { name: "Read the pyrometer" });
    const before = await dial.getAttribute("aria-valuetext");
    expect(before).toMatch(/degrees/);
    await dial.focus();
    await page.keyboard.press("Home");
    await expect(dial).not.toHaveAttribute("aria-valuetext", before ?? "");
  });

  test("a press on the chart reads the month under it", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Mouse only");
    await gotoSettled(page, "/about");
    const dial = page.getByRole("slider", { name: "Read the pyrometer" });
    const chart = page.locator(".pyrometer svg");
    const box = await chart.boundingBox();
    if (!box) throw new Error("no chart");
    const min = await dial.getAttribute("min");
    const max = await dial.getAttribute("max");
    // Left of the glaze firing reads its first month, the far right its last.
    await page.mouse.click(box.x + box.width * 0.05, box.y + box.height / 2);
    await expect(dial).toHaveValue(min ?? "");
    await page.mouse.click(box.x + box.width * 0.885, box.y + box.height / 2);
    await expect(dial).toHaveValue(max ?? "");
    // A drag follows the pointer: back to the middle is a middle month.
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height / 2, {
      steps: 6,
    });
    await page.mouse.up();
    const mid = Number(await dial.inputValue());
    expect(mid).toBeGreaterThan(Number(min));
    expect(mid).toBeLessThan(Number(max));
  });

  test("on a narrow chart the labels stay readable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/about");
    const labels = page.locator(".chart-axis > span");
    await expect(labels.first()).toBeVisible();
    const sizes = await labels.evaluateAll((els) =>
      els.map((el) => parseFloat(getComputedStyle(el).fontSize))
    );
    expect(Math.min(...sizes)).toBeGreaterThanOrEqual(11);
    // The paper's own labels, which would shrink with it, are not drawn.
    await expect(page.locator(".pyrometer svg text").first()).toBeHidden();
  });

  test("a vertical swipe over the chart scrolls and leaves the reading", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "Touch only");
    await gotoSettled(page, "/about");
    const dial = page.getByRole("slider", { name: "Read the pyrometer" });
    const chart = page.locator(".pyrometer");
    await chart.scrollIntoViewIfNeeded();
    const box = await chart.boundingBox();
    if (!box) throw new Error("no chart");
    const before = await dial.inputValue();
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + box.width * 0.3;
    const y0 = box.y + box.height * 0.8;
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    await touch("touchStart", [{ x, y: y0 }]);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", [{ x: x + i, y: y0 - i * 12 }]);
    await touch("touchEnd", []);
    await page.waitForTimeout(300);
    expect(await dial.inputValue()).toBe(before);
    // A tap still reads the month under it (the page has scrolled).
    await chart.scrollIntoViewIfNeeded();
    const now = await chart.boundingBox();
    if (!now) throw new Error("no chart");
    await page.touchscreen.tap(now.x + now.width * 0.5, now.y + now.height / 2);
    await expect.poll(() => dial.inputValue()).not.toBe(before);
  });

  test("the clip covers none of the resume's words", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/resume");
    const clip = await page.locator(".clip").boundingBox();
    const caption = await page
      .getByText("The curriculum on A4, prints to one page")
      .boundingBox();
    if (!clip || !caption) throw new Error("no clip or caption");
    expect(caption.y).toBeGreaterThanOrEqual(clip.y + clip.height);
  });

  test("the resume shows no local address", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.getByText(/localhost|127\.0\.0\.1/)).toHaveCount(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("body")).not.toContainText("localhost");
  });

  test("the kiln log opens a firing's notes", async ({ page }) => {
    await gotoSettled(page, "/work");
    // The current firing starts open; the one before it starts closed.
    const closed = page.locator("details.ledger-row").nth(1);
    await expect(closed).not.toHaveAttribute("open");
    await closed.locator("summary").click();
    await expect(closed).toHaveAttribute("open", "");
  });
});

test.describe("kiln: print, previews and the header on touch", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "kiln only");
  });

  test("the resume prints on one readable A4 page", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    // Nothing under 8pt (10.66px), the body at 9pt (12px) or more.
    const sizes = await page.locator(".vitae").evaluate((sheet) => {
      const all: number[] = [];
      const body: number[] = [];
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        all.push(size);
        if (!el.closest(".font-sans") && el.closest("li, dd, p"))
          body.push(size);
      }
      return { min: Math.min(...all), body: Math.min(...body) };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.6);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
  });

  test("printing from the dark theme keeps the paper light", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoSettled(page, "/resume");
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "dark";
    });
    await page.emulateMedia({ media: "print", colorScheme: "dark" });
    const scheme = await page.evaluate(
      () => getComputedStyle(document.documentElement).colorScheme
    );
    expect(scheme).toBe("light");
  });

  test("an internal link opens no preview card", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/lab");
    const link = page.locator("main a[href^='/']").first();
    await link.hover();
    await page.waitForTimeout(900);
    await expect(page.locator("[data-link-preview]")).toHaveCount(0);
  });

  test("a touch screen shows the search key but no key hints", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "coarse pointer only");
    await gotoSettled(page, "/");
    const header = page.locator("header").first();
    await expect(header.getByRole("button", { name: "Search" })).toBeVisible();
    await expect(
      header.getByText(/(⌘|Ctrl)\s?K/).filter({ visible: true })
    ).toHaveCount(0);
  });

  test("the skip link never prints", async ({ page }) => {
    await gotoSettled(page, "/");
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("link", { name: "Skip to content" })
    ).toBeHidden();
  });
});

test.describe("kiln: the spy hole and the glaze chart", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "kiln only");
  });

  /** Frame callbacks asked for over `ms`, once whatever was moving has settled. */
  const framesAtRest = async (page: Page, ms = 1500) => {
    await page.waitForTimeout(1200);
    return page.evaluate(
      (wait) =>
        new Promise<number>((resolve) => {
          let n = 0;
          const original = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            n++;
            return original(cb);
          };
          setTimeout(() => {
            window.requestAnimationFrame = original;
            resolve(n);
          }, wait);
        }),
      ms
    );
  };

  test("the heat walks the diary: a year's cone goes down at its year's end", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const heat = page.getByRole("slider", { name: "Raise the heat" });
    await expect(heat).toHaveAttribute("aria-valuetext", /cones down/);
    const all = await heat.getAttribute("aria-valuetext");
    // At full heat every closed year is down and the open one still leans.
    const [, cones] = /(\d+) of (\d+) cones down/.exec(all ?? "") ?? [];
    const years = await page
      .getByRole("list", { name: "Fire to a year's end" })
      .getByRole("button")
      .count();
    expect(Number(cones)).toBeGreaterThanOrEqual(years - 1);

    const first = page
      .getByRole("list", { name: "Fire to a year's end" })
      .getByRole("button")
      .first();
    await first.click();
    await expect(first).toHaveAttribute("aria-pressed", "true");
    await expect(heat).toHaveAttribute(
      "aria-valuetext",
      /^Dec \d{4}: .* 1 of \d+ cones down/
    );

    // Page Up steps to the next year's end; an arrow a month.
    await heat.focus();
    const before = Number(await heat.inputValue());
    await page.keyboard.press("PageUp");
    expect(Number(await heat.inputValue())).toBe(
      Math.min(before + 12, Number(await heat.getAttribute("max")))
    );
    await page.keyboard.press("ArrowLeft");
    await expect(heat).toHaveAttribute("aria-valuetext", /^Nov /);
    expect(await framesAtRest(page)).toBe(0);
  });

  test("with motion off the cones stand at once and the pack is whole", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/now");
    const tips = page.locator(".spy-tip");
    expect(await tips.count()).toBeGreaterThan(0);
    const duration = await tips
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(duration).toBe("0s");
    await expect(page.getByText(/^Last written,/)).toBeVisible();
  });

  test("a vertical swipe over the heat scrolls and leaves the reading", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "Touch only");
    await gotoSettled(page, "/now");
    const heat = page.getByRole("slider", { name: "Raise the heat" });
    await heat.scrollIntoViewIfNeeded();
    const box = await heat.boundingBox();
    if (!box) throw new Error("no slider");
    const before = await heat.inputValue();
    const scrolled = await page.evaluate(() => scrollY);
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + box.width * 0.4;
    const y0 = box.y + box.height / 2;
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    await touch("touchStart", [{ x, y: y0 }]);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", [{ x: x + i, y: y0 - i * 14 }]);
    await touch("touchEnd", []);
    await page.waitForTimeout(400);
    expect(await heat.inputValue()).toBe(before);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
    // A tap on a year still fires to it.
    const year = page
      .getByRole("list", { name: "Fire to a year's end" })
      .getByRole("button")
      .first();
    await year.scrollIntoViewIfNeeded();
    await year.tap();
    await expect(heat).not.toHaveValue(before);
  });

  test("a mouse drags the heat, and a release off the page ends the drag", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse only");
    await gotoSettled(page, "/now");
    const heat = page.getByRole("slider", { name: "Raise the heat" });
    await heat.scrollIntoViewIfNeeded();
    const box = await heat.boundingBox();
    if (!box) throw new Error("no slider");
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + 12, y);
    await page.mouse.down();
    await expect(heat).toHaveValue(String(await heat.getAttribute("min")));
    await page.mouse.move(box.x + box.width / 2, y, { steps: 4 });
    const held = await heat.inputValue();
    expect(Number(held)).toBeGreaterThan(
      Number(await heat.getAttribute("min"))
    );
    // Let go above the window, then come back over the range: nothing follows.
    await page.mouse.move(box.x + box.width / 2, 1, { steps: 3 });
    await page.mouse.up();
    await page.mouse.move(box.x + box.width - 12, y, { steps: 4 });
    await expect(heat).toHaveValue(held);
    expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
      ""
    );
  });

  test("a sideways drag of a finger moves the heat", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "Touch only");
    await gotoSettled(page, "/now");
    const heat = page.getByRole("slider", { name: "Raise the heat" });
    await heat.scrollIntoViewIfNeeded();
    const box = await heat.boundingBox();
    if (!box) throw new Error("no slider");
    const before = await heat.inputValue();
    const cdp = await page.context().newCDPSession(page);
    const y = box.y + box.height / 2;
    const x0 = box.x + box.width * 0.8;
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    await touch("touchStart", [{ x: x0, y }]);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", [{ x: x0 - i * 20, y: y + 1 }]);
    await touch("touchEnd", []);
    await expect(heat).not.toHaveValue(before);
  });

  test("a glaze chip marks the sheet where it is named and lists its pieces", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const marks = () =>
      page.evaluate(() => CSS.highlights.get("kiln-glaze")?.size ?? 0);
    // The radio is visually hidden; a hand presses its chip.
    const chip = page.getByRole("radio", { name: "TypeScript" });
    await page.locator("label.glaze-chip", { hasText: /^TypeScript$/ }).click();
    await expect(chip).toBeChecked();
    const reading = page.locator(".glaze-chart [aria-live]");
    await expect(reading).toContainText(/marked \d+ times? on the sheet/);
    await expect(reading).toContainText("Fired in");
    expect(await marks()).toBeGreaterThan(0);
    // The marks move no text.
    expect(await shift(page)).toBeLessThanOrEqual(0.001);
    // Arrows walk the board as one stop.
    await chip.focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      page.getByRole("radio", { name: "TypeScript" })
    ).not.toBeChecked();
    const picked = page.locator(".glaze-chart input:checked");
    const name = (await picked.getAttribute("value")) ?? "";
    await page.getByRole("button", { name: "Clear the marks" }).click();
    expect(await marks()).toBe(0);
    await expect(
      page.locator(`.glaze-chart input[value="${name}"]`)
    ).toBeFocused();
    await expect(reading).toContainText("the sheet is unmarked");
    expect(await framesAtRest(page)).toBe(0);
  });

  test("a picked glaze can be found on the sheet, and the way back to the chart", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/resume");
    const chipLabel = page.locator("label.glaze-chip", {
      hasText: /^TypeScript$/,
    });
    await chipLabel.scrollIntoViewIfNeeded();
    if (isMobile) await chipLabel.tap();
    else await chipLabel.click();
    await page.getByRole("button", { name: "Find it on the sheet" }).click();
    // The current mark is in the window once the scroll settles.
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const here = CSS.highlights.get("kiln-glaze-here");
            if (!here) return false;
            for (const range of here) {
              if (!(range instanceof Range)) continue;
              const r = range.getBoundingClientRect();
              if (r.bottom > 0 && r.top < window.innerHeight) return true;
            }
            return false;
          }),
        { timeout: 5_000 }
      )
      .toBe(true);
    if (isMobile) {
      // Away from the chart a bar keeps the pick in hand.
      const bar = page.getByRole("group", { name: "The glaze picked" });
      await expect(bar).toBeVisible();
      await bar.getByRole("button", { name: "The chart" }).click();
      await expect(
        page.getByRole("radio", { name: "TypeScript" })
      ).toBeFocused();
      await expect(bar).toBeHidden();
    }
  });

  test("a chip leaves a longer material's name to that material", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await page.locator("label.glaze-chip", { hasText: /^React$/ }).click();
    const marked = await page.evaluate(() => {
      const after: string[] = [];
      for (const range of CSS.highlights.get("kiln-glaze") ?? []) {
        if (!(range instanceof Range)) continue;
        const text = range.startContainer.textContent ?? "";
        after.push(text.slice(range.startOffset, range.endOffset + 14));
      }
      return after;
    });
    expect(marked.length).toBeGreaterThan(0);
    for (const at of marked) {
      expect(at).not.toMatch(/^React (Native|Three Fiber|Query)/);
    }
  });

  test("the foot bar stays while it holds focus", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the bar is for narrow screens");
    await page.setViewportSize({ width: 820, height: 1100 });
    await gotoSettled(page, "/resume");
    // Two marks far apart: the second Next brings the chart back into view.
    await page.locator("label.glaze-chip", { hasText: /^JavaScript$/ }).tap();
    await page.getByRole("button", { name: "Find it on the sheet" }).click();
    const bar = page.getByRole("group", { name: "The glaze picked" });
    await expect(bar).toBeVisible();
    const next = bar.getByRole("button", { name: /^(Find|Next)$/ });
    for (let i = 0; i < 4; i++) {
      await next.tap();
      await expect(next).toBeFocused();
    }
  });

  test("a marked sheet still prints on one page", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.locator("label.glaze-chip", { hasText: /^TypeScript$/ }).click();
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".glaze-chart")).toBeHidden();
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
  });
});

test.describe("kiln: the glaze buckets and the ware cart", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "kiln", "kiln only");
  });

  /** Frame callbacks asked for over `ms`, once whatever was moving has settled. */
  const framesAtRest = async (page: Page, ms = 1500) => {
    await page.waitForTimeout(1200);
    return page.evaluate(
      (wait) =>
        new Promise<number>((resolve) => {
          let n = 0;
          const original = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            n++;
            return original(cb);
          };
          setTimeout(() => {
            window.requestAnimationFrame = original;
            resolve(n);
          }, wait);
        }),
      ms
    );
  };

  const bench = (page: Page) =>
    page.getByRole("group", { name: "Dip the board in a glaze" });

  test("a bucket dips the board, the arrows walk the bench, and a wash clears it", async ({
    page,
  }) => {
    await gotoSettled(page, "/lab");
    const radios = bench(page).getByRole("radio");
    const n = await radios.count();
    expect(n).toBeGreaterThan(0);
    await expect(page.locator(".bucket-reading")).toContainText(
      "The board is bare"
    );
    // A hand presses the bucket itself; its radio is visually hidden.
    await page.locator("label.bucket").first().click();
    await expect(radios.first()).toBeChecked();
    const tag = await radios.first().getAttribute("value");
    await expect(page.locator(".bucket-reading")).toContainText(tag ?? "");
    await expect(page.locator(".bucket-reading")).toContainText("Dipped");
    await expect(
      page.locator('[data-lab-tile][data-dip="in"]')
    ).not.toHaveCount(0);
    expect(await shift(page)).toBeLessThanOrEqual(0.001);
    // One stop: the arrows, Home and End move along it.
    await radios.first().focus();
    await page.keyboard.press("End");
    await expect(radios.nth(n - 1)).toBeChecked();
    await expect(radios.nth(n - 1)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(radios.first()).toBeChecked();
    if (n > 1) {
      await page.keyboard.press("ArrowRight");
      await expect(radios.nth(1)).toBeChecked();
    }
    await page.getByRole("button", { name: "Wash the board" }).click();
    await expect(page.locator("[data-lab-tile][data-dip]")).toHaveCount(0);
    await expect(radios.first()).toBeFocused();
    await expect(page.locator(".bucket-reading")).toContainText(
      "The board is bare"
    );
    expect(await framesAtRest(page)).toBe(0);
  });

  test("a mouse carries the tongs, and a release off the page settles them", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse only");
    await gotoSettled(page, "/lab");
    const radios = bench(page).getByRole("radio");
    const n = await radios.count();
    test.skip(n < 2, "one bucket only");
    const tongs = page.locator("[data-tongs]");
    await tongs.scrollIntoViewIfNeeded();
    const box = await tongs.boundingBox();
    const row = await page.locator(".bucket-bay").boundingBox();
    if (!box || !row) throw new Error("no tongs");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + row.width / n, y + 2, { steps: 6 });
    // Let go above the window: the tongs settle on the second bucket.
    await page.mouse.move(x + row.width / n, 1, { steps: 3 });
    await page.mouse.up();
    await expect(radios.nth(1)).toBeChecked();
    // Nothing follows the pointer afterwards.
    await page.mouse.move(x + (row.width / n) * 2, y, { steps: 4 });
    await expect(radios.nth(1)).toBeChecked();
    expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
      ""
    );
  });

  test("an upright swipe on the tongs scrolls; a sideways one carries them", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "Touch only");
    await gotoSettled(page, "/lab");
    const radios = bench(page).getByRole("radio");
    const n = await radios.count();
    const tongs = page.locator("[data-tongs]");
    await tongs.scrollIntoViewIfNeeded();
    const box = await tongs.boundingBox();
    const row = await page.locator(".bucket-bay").boundingBox();
    if (!box || !row) throw new Error("no tongs");
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const scrolled = await page.evaluate(() => scrollY);
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", [{ x: x + 1, y: y - i * 14 }]);
    await touch("touchEnd", []);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
    await expect(bench(page).locator("input:checked")).toHaveCount(0);

    test.skip(n < 2, "one bucket only");
    await tongs.scrollIntoViewIfNeeded();
    const again = await tongs.boundingBox();
    if (!again) throw new Error("no tongs");
    const x0 = again.x + again.width / 2;
    const y0 = again.y + again.height / 2;
    const step = row.width / n / 6;
    await touch("touchStart", [{ x: x0, y: y0 }]);
    for (let i = 1; i <= 6; i++)
      await touch("touchMove", [{ x: x0 + i * step, y: y0 + 1 }]);
    await touch("touchEnd", []);
    await expect(radios.nth(1)).toBeChecked();
  });

  test("with motion off the glaze is there at once, and the bench never prints", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one check is enough");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/lab");
    await page.locator("label.bucket").first().click();
    const dip = page.locator('[data-dip="in"] .tile-dip').first();
    expect(
      await dip.evaluate((el) => getComputedStyle(el).transitionDuration)
    ).toBe("0s");
    expect(await dip.evaluate((el) => getComputedStyle(el).scale)).toBe("1");
    await page.emulateMedia({ media: "print", reducedMotion: "reduce" });
    await expect(page.locator("section.buckets")).toBeHidden();
    await expect(dip).toBeHidden();
  });

  test("the ware cart: the visitor's pot rises as the entry is written", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const cart = page.getByRole("group", {
      name: "Pick a pot to read its entry",
    });
    const yours = cart.getByRole("radio", { name: /^Yours/ });
    await expect(yours).toBeChecked();
    const reading = page.locator(".cart-reading");
    await expect(reading).toContainText("Nothing written yet");
    const rise = () =>
      page.locator(".cart-rise").evaluate((el) => Number(el.getAttribute("y")));
    const before = await rise();
    // Write in the book: the composer opens on a press.
    await page.getByPlaceholder("Write your entry…").click();
    const field = page.locator("#start textarea");
    await field.fill("How do you choose a glaze for a piece?");
    await expect(reading).toContainText("38 characters: it stands");
    expect(await rise()).toBeLessThan(before);
    // The form is untouched: the entry is still in it.
    await expect(field).toHaveValue("How do you choose a glaze for a piece?");
    // An empty leaf says so; a full one counts its pots.
    const pots = await cart.getByRole("radio").count();
    if (pots === 1) {
      await expect(page.locator(".cart-empty")).toContainText(
        "The first entry could be yours"
      );
    } else {
      await yours.focus();
      await page.keyboard.press("End");
      await expect(cart.getByRole("radio").last()).toBeChecked();
      await expect(reading).toContainText("Read the entry");
      await page.keyboard.press("Home");
      await expect(yours).toBeChecked();
    }
    expect(await shift(page)).toBeLessThanOrEqual(0.001);
    expect(await framesAtRest(page)).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("section.cart")).toBeHidden();
  });
});
