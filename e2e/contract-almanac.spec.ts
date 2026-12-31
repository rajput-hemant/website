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

  test("the orrery's names are the screen's own from the first paint", async ({
    page,
    isMobile,
  }) => {
    // The server draws both layouts; CSS shows the one for this screen, so
    // hydration places nothing again.
    const html = await (await page.request.get("/about")).text();
    const layer = isMobile ? "orrery-name-phone" : "orrery-name-desk";
    expect(html).toContain(layer);
    await gotoSettled(page, "/about");
    const shown = page
      .locator("svg.orrery .orrery-name")
      .filter({ visible: true });
    expect(await shown.count()).toBeGreaterThanOrEqual(4);
    const parents = await shown.evaluateAll((els) =>
      els.map((e) => e.parentElement?.getAttribute("class") ?? "")
    );
    for (const c of parents) expect(c).toBe(layer);
    const placed = await shown.evaluateAll((els) =>
      els.map((e) => `${e.getAttribute("x")},${e.getAttribute("y")}`)
    );
    for (const at of placed) expect(html).toContain(`x="${at.split(",")[0]}"`);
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

test.describe("almanac: the italic is there from the start", () => {
  onlyAlmanac();

  // Every page with an italic heading, lede or masthead year in its first
  // screen. One test each, so each loads the fonts into an empty cache.
  for (const path of [
    "/",
    "/projects",
    "/about",
    "/work",
    "/now",
    "/resume",
    "/ask",
    "/lab",
    "/owner",
    "/no-such-page",
  ]) {
    test(`nothing on ${path} moves when the italic arrives`, async ({
      page,
    }) => {
      // The italic is preloaded; swapping it in late shifted by ~0.001.
      await page.addInitScript(() => {
        const shifts: number[] = [];
        Object.assign(window, { __shifts: shifts });
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            if ("value" in entry && typeof entry.value === "number") {
              shifts.push(entry.value);
            }
          }
        }).observe({ type: "layout-shift", buffered: true });
      });
      await gotoSettled(page, path);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const total = await page.evaluate(() => {
        const shifts: unknown = Reflect.get(window, "__shifts");
        return Array.isArray(shifts)
          ? shifts.reduce((sum: number, v: unknown) => sum + Number(v), 0)
          : -1;
      });
      expect(total).toBeGreaterThanOrEqual(0);
      expect(total).toBeLessThanOrEqual(0.0005);
    });
  }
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

/** A finger's swipe over an element, by CDP touch events. */
async function swipe(
  page: Page,
  selector: string,
  dx: number,
  dy: number
): Promise<void> {
  const box = await page.locator(selector).first().boundingBox();
  if (!box) throw new Error(`no ${selector}`);
  const cdp = await page.context().newCDPSession(page);
  const x0 = box.x + box.width / 2;
  const y0 = box.y + box.height / 2;
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: x0, y: y0 }],
  });
  for (let i = 1; i <= 10; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [{ x: x0 + (dx * i) / 10, y: y0 + (dy * i) / 10 }],
    });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
}

/** Frame callbacks the page asks for over `ms`, once it is still. */
async function framesOver(page: Page, ms: number): Promise<number> {
  return page.evaluate(
    (wait) =>
      new Promise<number>((resolve) => {
        let n = 0;
        const native = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => {
          n += 1;
          return native(cb);
        };
        setTimeout(() => {
          window.requestAnimationFrame = native;
          resolve(n);
        }, wait);
      }),
    ms
  );
}

test.describe("almanac: the dial of the log and the moon on the desk", () => {
  onlyAlmanac();

  test("the sundial's shadow reads a year of the log", async ({ page }) => {
    await gotoSettled(page, "/now");
    const sun = page.getByRole("slider", { name: /Turn the sun to a year/ });
    const readout = page.locator(".sundial-instrument [aria-live]");
    // It opens on the latest year of the log.
    const years = await page
      .locator("[aria-label='Years of the log'] a")
      .allInnerTexts();
    const numbers = years.map((t) => Number(t.match(/\d{4}/)?.[0]));
    const first = Math.min(...numbers);
    const last = Math.max(...numbers);
    await expect(readout).toContainText(`${last} on the dial`);
    await sun.focus();
    await page.keyboard.press("Home");
    await expect(sun).toHaveAttribute(
      "aria-valuetext",
      new RegExp(`^${first}`)
    );
    await expect(readout).toContainText(`${first} on the dial`);
    // The year's entries are the log's own, word for word.
    const entry = (
      await page
        .locator(
          `section[aria-labelledby='log-${first}'] tbody tr td:nth-child(3)`
        )
        .first()
        .innerText()
    ).trim();
    await expect(page.locator(".sundial-instrument ol")).toContainText(entry);
    await page.keyboard.press("ArrowRight");
    await expect(sun).toHaveAttribute(
      "aria-valuetext",
      new RegExp(`^${first + 1}`)
    );
    // The shadow settles: no frames once it has come to rest.
    await page.waitForTimeout(700);
    expect(await framesOver(page, 1_500)).toBe(0);
  });

  test("dragging across the sundial turns the sun; a vertical swipe scrolls", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/now");
    const sun = page.getByRole("slider", { name: /Turn the sun to a year/ });
    const surface = page.locator(".sundial").first();
    await surface.scrollIntoViewIfNeeded();
    const before = await sun.inputValue();
    if (hasTouch) {
      const y0 = await page.evaluate(() => scrollY);
      await swipe(page, ".sundial", 0, -160);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y0);
      await expect(sun).toHaveValue(before);
      await surface.scrollIntoViewIfNeeded();
      await swipe(page, ".sundial", -220, 0);
    } else {
      const box = await surface.boundingBox();
      if (!box) throw new Error("no dial");
      const y = box.y + box.height * 0.6;
      await page.mouse.move(box.x + box.width * 0.8, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.5, y, { steps: 8 });
      await page.mouse.move(box.x + box.width * 0.2, y, { steps: 8 });
      // Released off the dial: the gesture still ends.
      await page.mouse.move(box.x + box.width * 0.1, box.y - 60, { steps: 4 });
      await page.mouse.up();
      await page.mouse.move(box.x + box.width * 0.9, y, { steps: 6 });
    }
    await expect(sun).not.toHaveValue(before);
    const after = await sun.inputValue();
    await page.waitForTimeout(400);
    await expect(sun).toHaveValue(after);
    const selected = await page.evaluate(
      () => window.getSelection()?.toString() ?? ""
    );
    expect(selected).toBe("");
  });

  test("the moon dial's tonight is the reader's, not the build's", async ({
    page,
  }) => {
    // A visit well after the page was rendered.
    await page.clock.setFixedTime(new Date("2031-05-10T20:00:00Z"));
    await gotoSettled(page, "/ask");
    await expect(
      page.getByRole("slider", { name: /Turn the dial a night at a time/ })
    ).toHaveAttribute("aria-valuetext", /10 May 2031, tonight/);
  });

  test("Back to tonight hands focus to the dial's range", async ({ page }) => {
    await gotoSettled(page, "/ask");
    const dial = page.getByRole("slider", {
      name: /Turn the dial a night at a time/,
    });
    await dial.focus();
    await page.keyboard.press("ArrowLeft");
    await page.getByRole("button", { name: "Back to tonight" }).focus();
    await page.keyboard.press("Enter");
    await expect(dial).toBeFocused();
  });

  test("a drag across the plate selects no text, live sky or not", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse drag");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    const box = await page.locator("[data-scene-slot]").first().boundingBox();
    if (!box) throw new Error("no plate");
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.8, {
      steps: 8,
    });
    await page.mouse.up();
    expect(
      await page.evaluate(() => window.getSelection()?.toString() ?? "")
    ).toBe("");
  });

  test("the moon dial turns night by night and steps the phases", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const dial = page.getByRole("slider", {
      name: /Turn the dial a night at a time/,
    });
    await expect(dial).toHaveAttribute("aria-valuetext", /tonight/);
    await dial.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(dial).toHaveAttribute("aria-valuetext", /last night/);
    // From the dial's first night, a page key goes to the next principal
    // phase, which the buttons name.
    await page.keyboard.press("Home");
    await page.keyboard.press("PageUp");
    const phase = page
      .getByRole("button", {
        name: /New moon|First quarter|Full moon|Last quarter/,
      })
      .and(page.locator("[aria-pressed='true']"));
    await expect(phase).toHaveCount(1);
    const name = (await phase.innerText()).split(/\s+\d/)[0]?.trim() ?? "";
    await expect(dial).toHaveAttribute(
      "aria-valuetext",
      new RegExp(name.toLowerCase())
    );
    await page.getByRole("button", { name: "Back to tonight" }).click();
    await expect(dial).toHaveAttribute("aria-valuetext", /tonight/);
    await page.waitForTimeout(800);
    expect(await framesOver(page, 1_500)).toBe(0);
  });

  test("the instruments are whole and still with motion reduced", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const instruments: [string, string][] = [
      ["/now", ".sundial"],
      ["/ask", ".moon-dial"],
    ];
    for (const [path, svg] of instruments) {
      await gotoSettled(page, path);
      await expect(page.locator(svg)).toBeVisible();
      const moving = await page
        .locator(`${svg} :is(.sd-shadow, .md-disc)`)
        .evaluate((el) => getComputedStyle(el).transitionDuration);
      expect(moving.split(",").every((d) => parseFloat(d) === 0)).toBe(true);
    }
  });

  test("the instruments print still, their controls left off", async ({
    page,
  }) => {
    const instruments: [string, string][] = [
      ["/now", ".sundial"],
      ["/ask", ".moon-dial"],
    ];
    for (const [path, svg] of instruments) {
      await gotoSettled(page, path);
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(svg)).toBeVisible();
      await expect(
        page.getByRole("slider", { name: /Turn the (sun|dial)/ })
      ).toBeHidden();
      await page.emulateMedia({ media: "screen" });
    }
  });
});

test.describe("almanac: the horizon outside and the dome's coast", () => {
  onlyAlmanac();

  test("outside, a compass horizon names the way the reader faces", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "wide screens only");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/");
    await expect(page.locator(".horizon-tape")).toHaveCount(0);
    await page.getByRole("button", { name: "Step outside" }).click();
    const tape = page.locator(".horizon-tape");
    await expect(tape).toBeVisible();
    await expect(tape.locator(".horizon-label")).toContainText(["S"]);
    await expect(page.locator(".plate-figure figcaption")).toContainText(
      "facing south"
    );
    // Narrowed below the desk, the plate is the desk's again.
    await page.setViewportSize({ width: 900, height: 900 });
    await expect(tape).toBeHidden();
    await page.setViewportSize({ width: 1440, height: 900 });
    // The sky and its horizon stand in the window together.
    const box = await tape.boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(900);
  });

  test("a brisk release lets the dome coast on, then the clock sleeps", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse fling");
    // A smaller sky draws faster in software GL, so the monitor keeps it.
    await page.setViewportSize({ width: 1024, height: 720 });
    await gotoSettled(page, "/");
    const ew = page.getByRole("slider", { name: "East and west" });
    // The ranges also turn the still plate, so wait for the live sky itself.
    await expect(
      page.getByText(/^Turn the dome: drag the sky/).first()
    ).toBeVisible({ timeout: 20_000 });
    const slot = page.locator("[data-scene-slot]").first();
    await slot.scrollIntoViewIfNeeded();
    /**
     * One mouse drag across the plate, dispatched in the page with its own
     * clock: six moves stamped 16ms apart, then the release stamped `pause`
     * ms after the last. Playwright's own moves are a round trip each, and
     * on a loaded machine their gaps ran past the 100ms that tells a fling
     * from a release after a pause. The stamps are set on each event rather
     * than waited for, so the main thread is never held up (a held thread
     * reads to the scene's monitor as a slow device, and it drops the sky).
     */
    const drag = (pause: number) =>
      slot.evaluate((el, pause) => {
        const box = el.getBoundingClientRect();
        const y = box.top + box.height / 2;
        const x0 = box.left + box.width * 0.3;
        // The drag listens on the live host inside the slot: aim at what
        // is under the press, as a real pointer would, and let it bubble.
        const target = document.elementFromPoint(x0, y) ?? el;
        const t0 = performance.now();
        const fire = (type: string, x: number, buttons: number, t: number) => {
          const event = new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            composed: true,
            pointerId: 7,
            pointerType: "mouse",
            isPrimary: true,
            button: 0,
            buttons,
            clientX: x,
            clientY: y,
          });
          Object.defineProperty(event, "timeStamp", { value: t0 + t });
          target.dispatchEvent(event);
        };
        fire("pointerdown", x0, 1, 0);
        for (let i = 1; i <= 6; i++)
          fire("pointermove", x0 + i * 30, 1, i * 16);
        fire("pointerup", x0 + 180, 0, 96 + pause);
      }, pause);
    const settled = async () => {
      await expect
        .poll(
          async () => {
            const before = await ew.inputValue();
            await page.waitForTimeout(400);
            return before === (await ew.inputValue());
          },
          { timeout: 10_000, intervals: [0] }
        )
        .toBe(true);
      return Number(await ew.inputValue());
    };
    const liveSky = page.locator("[data-scene-slot] [data-scene-live]");
    /**
     * Under SwiftShader on a loaded machine the shared scene monitor can
     * read the coast's frames as a slow device and step the sky down to the
     * still plate, which ends the drag and the coast with it. That is the
     * monitor at work, not the coast: when it happens the page is loaded
     * again and the gesture tried afresh (three times at most); the
     * assertions themselves are only ever made on a sky still live.
     */
    let measured: { dragged: number; coasted: number } | null = null;
    for (let attempt = 0; attempt < 3 && !measured; attempt++) {
      if (attempt > 0) {
        await gotoSettled(page, "/");
        await expect(
          page.getByText(/^Turn the dome: drag the sky/).first()
        ).toBeVisible({ timeout: 20_000 });
        await slot.scrollIntoViewIfNeeded();
      }
      const start = await settled();
      // A drag released after a pause stops where it was let go...
      await drag(160);
      const held = await settled();
      if ((await liveSky.count()) === 0) continue;
      // ...and the same drag released on the move carries on past it.
      await drag(0);
      const end = await settled();
      if ((await liveSky.count()) === 0) continue;
      measured = {
        dragged: Math.abs(held - start),
        coasted: Math.abs(end - held),
      };
    }
    if (!measured)
      throw new Error("the scene monitor stepped the sky down 3 times");
    expect(measured.dragged).toBeGreaterThan(5);
    expect(measured.coasted).toBeGreaterThan(measured.dragged + 10);
    await expect
      .poll(() => framesOver(page, 1_500), { timeout: 20_000, intervals: [0] })
      .toBeLessThan(5);
  });
});

test.describe("almanac: the spectroscope and the sextant", () => {
  onlyAlmanac();

  test("the spectroscope's wire steps along the lines by key", async ({
    page,
  }) => {
    await gotoSettled(page, "/lab");
    const wire = page.getByRole("slider", { name: /Set the wire on a line/ });
    const readout = page.locator(".spectroscope [aria-live]");
    await expect(wire).toHaveAttribute("aria-valuetext", /^Line C, 656\.3 nm/);
    await expect(readout).toContainText("WebGL");
    await wire.focus();
    await page.keyboard.press("End");
    // The range runs red to violet, so End is the violet-most line.
    await expect(wire).toHaveAttribute("aria-valuetext", /^Line F, 486\.1 nm/);
    await expect(readout).toContainText("GLSL");
    await page.keyboard.press("ArrowLeft");
    await expect(wire).toHaveAttribute("aria-valuetext", /^Line D, 589\.3 nm/);
    await expect(readout).toContainText("Typography");
    await page.keyboard.press("Home");
    await expect(readout).toContainText("WebGL");
    // The instruments that show the line are named, linked to their pages.
    await expect(
      page
        .locator(".spectroscope")
        .getByRole("link", { name: "Signature field" })
    ).toHaveAttribute("href", "/lab/signature-field");
    await page.waitForTimeout(700);
    expect(await framesOver(page, 1_500)).toBe(0);
  });

  test("a drag along the band carries the wire; a vertical swipe scrolls", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/lab");
    const wire = page.getByRole("slider", { name: /Set the wire on a line/ });
    const surface = page.locator("[data-spectrum-surface]");
    await surface.scrollIntoViewIfNeeded();
    if (hasTouch) {
      const y0 = await page.evaluate(() => scrollY);
      await swipe(page, "[data-spectrum-surface]", 0, -160);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y0);
      await expect(wire).toHaveValue("0");
      await surface.scrollIntoViewIfNeeded();
      // From the middle rightward: toward violet, past F at 486 nm.
      await swipe(page, "[data-spectrum-surface]", 140, 0);
      await expect(wire).toHaveValue("2");
    } else {
      const box = await surface.boundingBox();
      if (!box) throw new Error("no band");
      const y = box.y + box.height * 0.4;
      await page.mouse.move(box.x + box.width * 0.15, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.4, y, { steps: 6 });
      await expect(wire).toHaveValue("1");
      await page.mouse.move(box.x + box.width * 0.7, y, { steps: 6 });
      // Released off the band: the gesture still ends there.
      await page.mouse.move(box.x + box.width * 0.7, box.y - 80, {
        steps: 3,
      });
      await page.mouse.up();
      await expect(wire).toHaveValue("2");
      await page.mouse.move(box.x + box.width * 0.1, y, { steps: 6 });
      await expect(wire).toHaveValue("2");
      // A move with no button down ends a lost press where it stands.
      await page.mouse.move(box.x + box.width * 0.4, y);
      await page.mouse.down();
      await page.evaluate(() =>
        window.dispatchEvent(
          new PointerEvent("pointermove", {
            pointerId: 1,
            pointerType: "mouse",
            buttons: 0,
            clientX: 5,
            clientY: 5,
          })
        )
      );
      await page.mouse.move(box.x + box.width * 0.1, y, { steps: 6 });
      await expect(wire).toHaveValue("2");
      await page.mouse.up();
      // A click near a line sets the wire on it.
      await page.mouse.click(box.x + box.width * 0.2, y);
      await expect(wire).toHaveValue("0");
    }
    expect(
      await page.evaluate(() => window.getSelection()?.toString() ?? "")
    ).toBe("");
    await page.waitForTimeout(700);
    expect(await framesOver(page, 1_500)).toBe(0);
  });

  test("the sextant's arm swings through the sights of the sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const arm = page.getByRole("slider", { name: /Swing the arm to a sight/ });
    const readout = page.locator(".sextant [aria-live]");
    // It opens on the latest sight; Home goes to the first.
    await expect(readout).toContainText("Zunta");
    await arm.focus();
    await page.keyboard.press("Home");
    await expect(arm).toHaveAttribute("aria-valuetext", /^2018, completed/);
    await expect(readout).toContainText("Matriculation");
    await page.keyboard.press("ArrowRight");
    await expect(readout).toContainText("Intermediate");
    await page.keyboard.press("End");
    await expect(readout).toContainText("Took up");
    await page.waitForTimeout(700);
    expect(await framesOver(page, 1_500)).toBe(0);
  });

  test("a drag across the sextant swings the arm; a vertical swipe scrolls", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/resume");
    const arm = page.getByRole("slider", { name: /Swing the arm to a sight/ });
    const surface = page.locator("[data-sextant-surface]");
    await surface.scrollIntoViewIfNeeded();
    const last = await arm.inputValue();
    if (hasTouch) {
      const y0 = await page.evaluate(() => scrollY);
      await swipe(page, "[data-sextant-surface]", 0, -160);
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y0);
      await expect(arm).toHaveValue(last);
      await surface.scrollIntoViewIfNeeded();
      await swipe(page, "[data-sextant-surface]", -150, 0);
    } else {
      const box = await surface.boundingBox();
      if (!box) throw new Error("no sextant");
      const y = box.y + box.height * 0.85;
      await page.mouse.move(box.x + box.width * 0.6, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.3, y, { steps: 8 });
      await page.mouse.move(box.x + box.width * 0.05, box.y - 60, {
        steps: 4,
      });
      await page.mouse.up();
      const after = await arm.inputValue();
      await page.mouse.move(box.x + box.width * 0.9, y, { steps: 6 });
      await expect(arm).toHaveValue(after);
    }
    await expect(arm).not.toHaveValue(last);
    expect(
      await page.evaluate(() => window.getSelection()?.toString() ?? "")
    ).toBe("");
  });

  test("motion reduced, both step; on paper the band stays and the sextant goes", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const instruments: [string, string][] = [
      ["/lab", ".spectroscope .sp-wire"],
      ["/resume", ".sextant .sx-arm"],
    ];
    for (const [path, moving] of instruments) {
      await gotoSettled(page, path);
      const d = await page
        .locator(moving)
        .evaluate((el) => getComputedStyle(el).transitionDuration);
      expect(d.split(",").every((v) => parseFloat(v) === 0)).toBe(true);
    }
    await gotoSettled(page, "/lab");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".spectroscope svg").first()).toBeVisible();
    await expect(
      page.getByRole("slider", { name: /Set the wire on a line/ })
    ).toBeHidden();
    await gotoSettled(page, "/resume");
    await expect(page.locator(".sextant")).toBeHidden();
  });
});

test.describe("almanac: one date, a turned moon, a tilted orrery, the land outside", () => {
  onlyAlmanac();

  test("a click or tap on a year's line turns the sundial to it", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/now");
    const sun = page.getByRole("slider", { name: /Turn the sun to a year/ });
    const dial = page.locator("svg.sundial").first();
    await dial.scrollIntoViewIfNeeded();
    await sun.focus();
    await page.keyboard.press("End");
    const latest = await sun.inputValue();
    const box = await dial.boundingBox();
    if (!box) throw new Error("no dial");
    // The far left of the dial is the morning: the log's first year.
    const x = box.x + box.width * 0.08;
    const y = box.y + box.height * 0.6;
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(sun).toHaveValue("0");
    expect(latest).not.toBe("0");
  });

  test("the moon dial turns by its rim, clockwise to later nights", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse turning round the pivot");
    await gotoSettled(page, "/ask");
    const dial = page.getByRole("slider", {
      name: /Turn the dial a night at a time/,
    });
    const svg = page.locator("svg.moon-dial").first();
    await svg.scrollIntoViewIfNeeded();
    const box = await svg.boundingBox();
    if (!box) throw new Error("no dial");
    const k = box.width / 400;
    const cx = box.x + 200 * k;
    const cy = box.y + 196 * k;
    const r = 130 * k;
    const before = Number(await dial.inputValue());
    await page.mouse.move(cx + r * Math.sin(-0.4), cy - r * Math.cos(-0.4));
    await page.mouse.down();
    for (let a = -0.35; a <= 0.41; a += 0.05)
      await page.mouse.move(cx + r * Math.sin(a), cy - r * Math.cos(a));
    await page.mouse.up();
    // About 46 degrees of turn, at 6.1 degrees a night.
    await expect
      .poll(async () => Number(await dial.inputValue()) - before)
      .toBeGreaterThanOrEqual(6);
    expect(Number(await dial.inputValue()) - before).toBeLessThanOrEqual(9);
  });

  test("the orrery tilts in perspective without changing its height", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/about");
    const svg = page.locator("svg.orrery").first();
    await svg.scrollIntoViewIfNeeded();
    const tilt = page.getByRole("slider", { name: /Tilt the plane/ });
    const h0 = (await svg.boundingBox())?.height ?? 0;
    const orbit = page.locator(".orrery-orbit").last();
    const d0 = await orbit.getAttribute("d");
    await tilt.focus();
    await page.keyboard.press("End");
    await expect(tilt).toHaveAttribute("aria-valuetext", /64 degrees/);
    expect(await orbit.getAttribute("d")).not.toBe(d0);
    expect(
      Math.abs(((await svg.boundingBox())?.height ?? 0) - h0)
    ).toBeLessThan(1);
    if (!isMobile) {
      // A mouse drag up tilts the plane toward edge on.
      const box = await svg.boundingBox();
      if (!box) throw new Error("no orrery");
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.6);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height * 0.2, {
        steps: 8,
      });
      await page.mouse.up();
      const v = Number(await tilt.inputValue());
      expect(v).toBeLessThan(64);
    }
  });

  test("a date carried to Home turns the dome, and the moon dial reads that night", async ({
    page,
  }) => {
    const go = async (href: string) => {
      await page.evaluate((h) => {
        document.querySelector<HTMLAnchorElement>(`a[href="${h}"]`)?.click();
      }, href);
      await page.waitForURL((u) => u.pathname === href);
    };
    await gotoSettled(page, "/now");
    const sun = page.getByRole("slider", { name: /Turn the sun to a year/ });
    await sun.focus();
    await page.keyboard.press("Home");
    const year = ((await sun.getAttribute("aria-valuetext")) ?? "").slice(0, 4);
    await go("/");
    const caption = page.locator("figcaption").first();
    const line = page.locator("p[data-carried]");
    // Home's own figure is the latest; the oldest year turns it elsewhere,
    // unless the catalogue dates only one figure.
    if ((await line.count()) > 0) {
      await expect(line).toContainText(`${year}, the date set on the sundial`);
      const name =
        (await line.locator(".text-ink").first().textContent()) ?? "";
      await expect(caption).toContainText(`Centred on ${name}`);
      await line.getByRole("button", { name: /^Back to / }).click();
      // The line stays, saying so, and takes the focus its button had.
      await expect(line.getByText(/^Back on /)).toBeFocused();
      await expect(line.getByRole("button")).toHaveCount(0);
      await expect(caption).not.toContainText(`Centred on ${name}`);
    }
    // The moon dial cannot turn back years: it reads that night beside it.
    await go("/ask");
    await expect(page.locator("p[data-carried]")).toContainText(
      new RegExp(
        `For ${year}, the date set on the sundial: on .+ ${year} the moon was .+% lit`
      )
    );
  });

  test("with motion reduced the ranges turn the still plate in steps", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    await expect(
      page.getByText("Turn the plate in steps with these")
    ).toBeVisible();
    const drawing = page.locator("[data-scene-slot] [data-scene-poster] svg");
    const before = await drawing.innerHTML();
    const ew = page.getByRole("slider", { name: "East and west" });
    await expect(ew).toBeEnabled();
    await ew.focus();
    for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowRight");
    await expect.poll(() => drawing.innerHTML()).not.toBe(before);
    await expect(page.locator("figcaption").first()).toContainText(
      "Turned away from"
    );
    const figureButton = page.getByRole("button", {
      name: "Back to the figure",
    });
    await figureButton.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("figcaption").first()).toContainText(
      "Centred on"
    );
    await expect(figureButton).toHaveAttribute("aria-disabled", "true");
    await expect(figureButton).toBeFocused();
    await page.waitForTimeout(500);
    expect(await framesOver(page, 1_500)).toBe(0);
  });

  test("a date set on one instrument opens the next on it", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const sun = page.getByRole("slider", { name: /Turn the sun to a year/ });
    await sun.focus();
    await page.keyboard.press("Home");
    const year = ((await sun.getAttribute("aria-valuetext")) ?? "").slice(0, 4);
    // A client-side move keeps the visit's date.
    await page.evaluate(() => {
      const a = document.querySelector<HTMLAnchorElement>('a[href="/resume"]');
      a?.click();
    });
    await page.waitForURL(/\/resume$/);
    await expect(page.locator("[data-carried]")).toContainText(
      `the date set on the sundial`
    );
    await expect(page.locator("[data-carried]")).toContainText(year);
    // Moving the sextant takes the note away.
    const arm = page.getByRole("slider", { name: /Swing the arm to a sight/ });
    await arm.focus();
    await page.keyboard.press("End");
    await expect(page.locator("[data-carried]")).toHaveCount(0);
    // A fresh load starts from the instrument's own default.
    await page.reload();
    await expect(page.locator("[data-carried]")).toHaveCount(0);
  });

  test("turning the orrery leaves the page where it is", async ({ page }) => {
    await gotoSettled(page, "/about");
    const turn = page
      .locator("svg.orrery")
      .locator('xpath=ancestor::div[contains(@class,"grid")][1]')
      .getByRole("slider")
      .first();
    const height = () =>
      page.evaluate(() => document.documentElement.scrollHeight);
    const before = await height();
    await turn.focus();
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press("ArrowRight");
      expect(await height()).toBe(before);
    }
  });

  test("outside, the sky runs the window's width over engraved land", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "wide screens only");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/");
    await page.getByRole("button", { name: "Step outside" }).click();
    const slot = page.locator("[data-scene-slot]").first();
    await expect
      .poll(async () => (await slot.boundingBox())?.width ?? 0)
      .toBeGreaterThan(1400);
    // Edge to edge of the page, not of 100vw, and the lower corner prints
    // above the land.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const box = document
            .querySelector("[data-scene-slot]")
            ?.getBoundingClientRect();
          return box
            ? [
                Math.round(box.x),
                Math.round(box.width - document.body.clientWidth),
              ]
            : null;
        })
      )
      .toEqual([0, 0]);
    const land = await page.locator(".skyline").boundingBox();
    for (const chip of await page
      .locator('[data-plate-corner="foot"]:visible')
      .all()) {
      const box = await chip.boundingBox();
      expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(
        land?.y ?? 0
      );
    }
    await expect(page.locator(".skyline")).toBeVisible();
    await expect(page.locator(".skyline-mark").first()).toBeAttached();
    // Nothing is left transitioning, and the page does not scroll sideways.
    await expect
      .poll(() =>
        page.evaluate(() =>
          document.documentElement.hasAttribute("data-stepping")
        )
      )
      .toBe(false);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    ).toBe(true);
    await page.getByRole("button", { name: "Back to the desk" }).click();
    await expect(page.locator(".skyline")).toHaveCount(0);
  });
});
