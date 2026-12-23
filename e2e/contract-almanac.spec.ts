import { expect, test, type Page } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import {
  editionFromTestInfo,
  gotoSettled,
  waitForAnimationsSettled,
} from "./support/site";

// The showcase contract, held to the shared ProjectList.
editionContract("almanac", { listSelector: "[data-project-list]" });

const onlyAlmanac = () =>
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "almanac", "Almanac-only UI");
  });

test.describe("almanac planisphere", () => {
  onlyAlmanac();

  test("the disc is drawn on the server and the date ring turns the sky", async ({
    page,
  }) => {
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    await page.goto("/projects");
    // Without any script the disc, its figures and the catalogue are there.
    await expect(page.locator("svg.planisphere")).toHaveCount(1);
    await expect(
      page.locator("[data-project-list] [data-slug]").first()
    ).toBeVisible();
    await page.unroute("**/_next/static/chunks/**");

    await gotoSettled(page, "/projects");
    const ring = page.getByRole("slider", { name: /Date ring/ });
    const status = page.locator("p[aria-live]").filter({
      hasText: "Above the horizon",
    });
    const before = await ring.getAttribute("aria-valuetext");
    const first = await status.textContent();
    await page.getByRole("button", { name: "An earlier year" }).click();
    await expect(ring).not.toHaveAttribute("aria-valuetext", before ?? "");
    await page.getByRole("button", { name: "An earlier year" }).click();
    await page.getByRole("button", { name: "An earlier year" }).click();
    await expect(status).not.toHaveText(first ?? "");
  });

  test("the date ring goes round: past the last hour is the first", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const ring = page.getByRole("slider", { name: /Date ring/ });
    await ring.focus();
    await page.keyboard.press("End");
    await expect(ring).toHaveValue("23.9");
    await page.keyboard.press("ArrowRight");
    await expect(ring).toHaveValue("0");
    await page.keyboard.press("ArrowLeft");
    await expect(ring).toHaveValue("23.9");
    // Names are set inside the window only, never on the turning disc.
    await expect(page.locator("svg.planisphere .pl-disc .pl-name")).toHaveCount(
      0
    );
  });
});

/** The centre of every star the window shows, with the figure it belongs to. */
const visibleStars = (page: Page) =>
  page.evaluate(() => {
    const out: { slug: string; x: number; y: number }[] = [];
    for (const g of document.querySelectorAll<SVGGElement>(
      ".planisphere .pl-fig[data-up]"
    )) {
      for (const star of g.querySelectorAll(".pl-star")) {
        const b = star.getBoundingClientRect();
        const x = b.x + b.width / 2;
        const y = b.y + b.height / 2;
        const top = document.elementFromPoint(x, y);
        // Under the cover, or cropped out of the frame: not there to pick.
        if (!top || !top.closest(".planisphere") || top.closest(".pl-cover"))
          continue;
        out.push({ slug: g.dataset.slug ?? "", x, y });
      }
    }
    return out;
  });

test.describe("almanac planisphere picking", () => {
  onlyAlmanac();

  test("every star in the window picks its own figure, and a click opens it", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "hover reads the pick with a mouse");
    await gotoSettled(page, "/projects");
    const surface = page.locator(".planisphere-surface");
    await surface.scrollIntoViewIfNeeded();
    const later = page.getByRole("button", { name: "A later year" });
    const slots = await page.locator(".planisphere .pl-year").count();
    const firstStar = new Map<string, { x: number; y: number }>();
    for (let step = 0; step < slots; step++) {
      await waitForAnimationsSettled(page);
      const stars = await visibleStars(page);
      for (const star of stars) {
        await page.mouse.move(star.x, star.y);
        await expect(
          page.locator(".planisphere .pl-fig[data-lit]"),
          `${star.slug} at step ${step}`
        ).toHaveAttribute("data-slug", star.slug);
        if (step === 0 && !firstStar.has(star.slug))
          firstStar.set(star.slug, star);
      }
      await page.mouse.move(0, 0);
      await later.click();
    }
    expect(firstStar.size).toBeGreaterThan(1);
    for (const [slug, star] of firstStar) {
      await gotoSettled(page, "/projects");
      await page.locator(".planisphere-surface").scrollIntoViewIfNeeded();
      await waitForAnimationsSettled(page);
      const again = (await visibleStars(page)).find(
        (s) => s.slug === slug && Math.hypot(s.x - star.x, s.y - star.y) < 1
      );
      if (!again) throw new Error(`${slug}'s star moved`);
      await page.mouse.click(again.x, again.y);
      await expect(page).toHaveURL(new RegExp(`/projects/${slug}$`));
    }
  });

  test("on touch, the first tap after turning the disc opens the figure", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "a finger's swipe and tap");
    await gotoSettled(page, "/projects");
    const surface = page.locator(".planisphere-surface");
    await surface.scrollIntoViewIfNeeded();
    const frame = await page.locator(".planisphere-frame").boundingBox();
    if (!frame) throw new Error("no planisphere");
    const cdp = await page.context().newCDPSession(page);
    const y = frame.y + frame.height * 0.75;
    const x0 = frame.x + frame.width * 0.62;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x: x0, y }],
    });
    for (let i = 1; i <= 8; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x0 - i * 10, y }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await waitForAnimationsSettled(page);
    // A star a fingertip can single out: no other figure's star close by.
    const stars = await visibleStars(page);
    const star = stars.find((a) =>
      stars.every(
        (b) => b.slug === a.slug || Math.hypot(a.x - b.x, a.y - b.y) > 24
      )
    );
    if (!star) throw new Error("nothing in the window after the turn");
    await page.touchscreen.tap(star.x, star.y);
    await expect(page).toHaveURL(new RegExp(`/projects/${star.slug}$`));
  });
});

test.describe("almanac: the catalogue's end and stepping outside", () => {
  onlyAlmanac();

  test("scrolled to its end, the catalogue's last row turns the ring", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the ring follows the list on wide screens only");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/projects");
    const ring = page.getByRole("slider", { name: /Date ring/ });
    const last = page.locator("[data-project-list] [data-slug]").last();
    const slug = await last.getAttribute("data-slug");
    expect(slug).toBeTruthy();
    const year = (await last.innerText()).match(/\b(?:19|20)\d\d\b/)?.[0];
    expect(year).toBeTruthy();
    // Read down the list to its end, the way a reader scrolls.
    const end = await page.evaluate(
      () => document.documentElement.scrollHeight - innerHeight
    );
    for (let y = 0; y <= end; y += 300) {
      await page.evaluate((top) => window.scrollTo(0, top), y);
      await page.waitForTimeout(60);
    }
    await page.evaluate((top) => window.scrollTo(0, top), end);
    // At the page's end the ring shows the last row's year.
    await expect(ring).toHaveAttribute(
      "aria-valuetext",
      new RegExp(`\\b${year ?? "none"}\\b`)
    );
  });

  test("the frontispiece's plate steps outside and back", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "wide screens only");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/");
    const slot = page.locator("[data-scene-slot]").first();
    const narrow = await slot.boundingBox();
    await page.getByRole("button", { name: "Step outside" }).click();
    const back = page.getByRole("button", { name: "Back to the desk" });
    await expect(back).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(async () => (await slot.boundingBox())?.width ?? 0)
      .toBeGreaterThan((narrow?.width ?? 0) + 100);
    const wide = await slot.boundingBox();
    // The whole sky stands in the window.
    expect(wide?.height ?? 0).toBeLessThanOrEqual(900);
    await back.click();
    await expect(
      page.getByRole("button", { name: "Step outside" })
    ).toHaveAttribute("aria-pressed", "false");
    await expect
      .poll(async () => Math.round((await slot.boundingBox())?.width ?? 0))
      .toBe(Math.round(narrow?.width ?? 0));
  });
});

test.describe("almanac chart overlays", () => {
  onlyAlmanac();

  test("overlay toggles change what the chart shows", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const href = await page
      .locator("[data-project-list] a")
      .first()
      .getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    const slot = page.locator("[data-overlays]").first();
    await expect(slot).toHaveAttribute("data-overlays", /lines/);
    const boundaries = page.getByRole("checkbox", { name: "Boundaries" });
    await page.locator("label", { has: boundaries }).click();
    await expect(boundaries).toBeChecked();
    await expect(slot).toHaveAttribute("data-overlays", /bounds/);
    const lines = page.getByRole("checkbox", { name: "Figure lines" });
    await page.locator("label", { has: lines }).click();
    await expect(lines).not.toBeChecked();
    await expect(slot).not.toHaveAttribute("data-overlays", /lines/);
    // The almanac tables come before the notes.
    await expect(
      page.getByRole("table").first().locator("caption")
    ).toBeAttached();
  });
});

test.describe("almanac instruments", () => {
  onlyAlmanac();

  test("the orrery reads a case of instruments", async ({ page }) => {
    await gotoSettled(page, "/about");
    const cases = page
      .getByRole("radiogroup")
      .or(page.getByRole("group", { name: "Read a case of instruments" }));
    const radios = cases.first().getByRole("radio");
    expect(await radios.count()).toBeGreaterThan(1);
    const second = radios.nth(1);
    await second.check({ force: true });
    await expect(second).toBeChecked();
    const turn = page.getByRole("slider", { name: /Turn a case to the front/ });
    await turn.focus();
    await page.keyboard.press("ArrowRight");
    await expect(turn).not.toHaveAttribute("aria-valuenow", "0");
    // Turning reads whichever case it brings to the front, and says so.
    await page.keyboard.press("End");
    await expect(turn).toHaveAttribute("aria-valuetext", /at the front$/);
    const front = (await turn.getAttribute("aria-valuetext")) ?? "";
    const checked = cases.first().getByRole("radio", { checked: true });
    await expect(checked).toHaveCount(1);
    const name =
      (await checked.getAttribute("aria-label")) ??
      (await checked.locator("xpath=..").innerText());
    expect(front).toContain(name.trim());
  });

  test("the transit needle reads who was up in a month", async ({ page }) => {
    await gotoSettled(page, "/work");
    const needle = page.getByRole("slider", { name: /Transit needle/ });
    const before = await needle.getAttribute("aria-valuetext");
    await needle.focus();
    await page.keyboard.press("Home");
    await expect(needle).not.toHaveAttribute("aria-valuetext", before ?? "");
  });

  test("the observing log prints the moon for dated entries", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    await expect(
      page.getByRole("img", { name: /moon|quarter|crescent|gibbous/i }).first()
    ).toBeVisible();
  });

  test("the 404 is an empty planisphere", async ({ page }) => {
    const response = await page.goto("/no-such-plate");
    expect(response?.status()).toBe(404);
    await expect(page.locator("svg.planisphere")).toHaveCount(1);
    await expect(page.locator("svg.planisphere [data-up]")).toHaveCount(0);
  });
});

test.describe("almanac sky at rest", () => {
  onlyAlmanac();

  test("no frames run once the page is still, even after scrolling", async ({
    page,
  }) => {
    // Count every frame callback the page asks for.
    await page.addInitScript(() => {
      const native = window.requestAnimationFrame.bind(window);
      const w: Window & { __frames?: number } = window;
      w.__frames = 0;
      window.requestAnimationFrame = (cb) => {
        w.__frames = (w.__frames ?? 0) + 1;
        return native(cb);
      };
    });
    const frames = () =>
      page.evaluate(() => {
        const w: Window & { __frames?: number } = window;
        return w.__frames ?? 0;
      });
    for (const path of ["/", "/projects"]) {
      await gotoSettled(page, path);
      await waitForAnimationsSettled(page);
      await page.mouse.move(0, 0);
      await page.evaluate(() => window.scrollTo(0, 400));
      // The opening slew and the figure drawing in take a few seconds on
      // a software renderer; after that the clock must sleep.
      await expect
        .poll(
          async () => {
            const before = await frames();
            await page.waitForTimeout(1_500);
            return (await frames()) - before;
          },
          { message: path, timeout: 20_000, intervals: [0] }
        )
        .toBeLessThan(5);
    }
  });
});

test.describe("almanac: print, previews and the header on touch", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "almanac", "almanac only");
  });

  test("the resume never shows a local host, on screen or on paper", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("body")).not.toContainText("localhost");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("body")).not.toContainText("localhost");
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
    const sizes = await page.locator(".abstract").evaluate((sheet) => {
      const all: number[] = [];
      const body: number[] = [];
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        all.push(size);
        if (!el.closest(".font-serif") && el.closest("li, dd, p"))
          body.push(size);
      }
      return { min: Math.min(...all), body: Math.min(...body) };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.6);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
  });

  test("a project prints on two leaves, its tables readable", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/projects/infinitunes");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages.length).toBeLessThanOrEqual(2);
    const min = await page
      .locator("main table.figures")
      .first()
      .evaluate((table) => {
        let least = Infinity;
        const walker = document.createTreeWalker(table, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
          const el = node.parentElement;
          if (!el || !node.textContent?.trim()) continue;
          least = Math.min(least, parseFloat(getComputedStyle(el).fontSize));
        }
        return least;
      });
    // 8pt is 10.66px.
    expect(min).toBeGreaterThanOrEqual(10.6);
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
