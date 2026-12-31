import { defaultPrefs, PREFS_KEY } from "@/flavors/ringdown/lib/prefs";
import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract on Ringdown: the plates in catalogue order are the
// server-rendered list under the parameter plot, and axe also reads every
// inner page rebuilt for it.
editionContract("ringdown", {
  listSelector: "[data-project-list]",
  axePaths: [
    "/",
    "/projects",
    `/projects/${projects[0]?.slug ?? ""}`,
    "/work",
    "/about",
    "/now",
    "/ask",
    "/resume",
    "/lab",
    "/lab/signature-field",
  ],
});

// Ringdown's own showcase: two dials walk parameter space and find plates,
// the reader's scroll is the pen's time on a project, the About page's bob
// retunes the pendulum, the roles hang as weights, and the plate ruler is
// the navigation.
test.describe("Ringdown showcase", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ringdown", "Ringdown only");
  });

  test("the dials start on Plate I and walk away from it", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const ratio = page.getByRole("slider", { name: /Ratio/ });
    const damping = page.getByRole("slider", { name: /Damping/ });
    await expect(ratio).toBeVisible();
    await expect(damping).toBeVisible();
    const read = page.locator(".rd-console-read");
    await expect(read).toContainText("Found · Plate I");
    const before = await damping.getAttribute("aria-valuetext");
    await damping.focus();
    for (let i = 0; i < 8; i++) await page.keyboard.press("PageDown");
    await expect(damping).not.toHaveAttribute("aria-valuetext", before ?? "");
    await expect(read).toContainText("Nearest");
    await expect(page.locator(".rd-row[data-near]")).toHaveCount(1);
  });

  test("a point on the plot turns the dials to its plate", async ({ page }) => {
    await gotoSettled(page, "/projects");
    // The overlay takes the click and turns to the point nearest it.
    const third = await page.locator(".rd-point").nth(2).boundingBox();
    if (!third) throw new Error("no third point");
    await page.mouse.click(
      third.x + third.width / 2,
      third.y + third.height / 2
    );
    await expect(page.locator(".rd-console-read")).toContainText(
      "Found · Plate III"
    );
    await expect(page.locator(".rd-row[data-found]")).toHaveAttribute(
      "data-index",
      "2"
    );
    await expect(
      page.locator(".rd-console-read a[href^='/projects/']")
    ).toBeVisible();
  });

  test("a plate in the list lights its point", async ({ page, isMobile }) => {
    test.skip(isMobile, "hover");
    await gotoSettled(page, "/projects");
    await page.locator(".rd-row").nth(4).hover();
    await expect(page.locator(".rd-point").nth(4)).toHaveAttribute(
      "data-hover",
      ""
    );
  });

  test("on a project the scroll is the pen's time, from 0 to the lift", async ({
    page,
  }) => {
    await gotoSettled(page, `/projects/${projects[0]?.slug ?? ""}`);
    const reader = page.locator(".rd-reader");
    await expect(reader).toHaveAttribute("data-pen-live", "");
    const pen = () =>
      reader.evaluate((el) => Number(el.style.getPropertyValue("--pen")));
    // At the top of the page the pen is down and nothing is drawn yet.
    expect(await pen()).toBe(0);
    // Halfway down the story the pen is about halfway, not raced ahead.
    const lift = page.locator("[data-pen-lift]");
    const liftTop = await lift.evaluate(
      (el) => el.getBoundingClientRect().top + window.scrollY
    );
    const line = await page.evaluate(() => window.innerHeight * 0.4);
    await page.evaluate((y) => window.scrollTo(0, y), (liftTop - line) / 2);
    await expect.poll(pen).toBeGreaterThan(0.3);
    expect(await pen()).toBeLessThan(0.7);
    // The pen lifts as "The pen lifts" comes up to the reading line.
    await page.evaluate((y) => window.scrollTo(0, y), liftTop - line - 40);
    await expect.poll(pen).toBeLessThan(1);
    await page.evaluate((y) => window.scrollTo(0, y), liftTop - line + 4);
    await expect.poll(pen).toBe(1);
    await expect(
      page.locator(".rd-env-mark[data-current]").filter({ visible: true })
    ).toHaveCount(1);
  });

  test("a project opens on its title, above the instrument on a phone", async ({
    page,
  }) => {
    await gotoSettled(page, `/projects/${projects[0]?.slug ?? ""}`);
    const title = await page.getByRole("heading", { level: 1 }).boundingBox();
    const stage = await page.locator("[data-scene-slot]").first().boundingBox();
    if (!title || !stage) throw new Error("no title or stage");
    expect(title.y).toBeLessThan(900);
    if ((page.viewportSize()?.width ?? 0) < 1024) {
      expect(title.y + title.height).toBeLessThan(stage.y);
    }
    // The key to the lettered parts is Home's; the story does without it.
    await expect(page.locator(".rd-parts")).toHaveCount(0);
  });

  test("the page's own drawing runs on one clock and finishes whole", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const slot = page.locator("[data-scene-slot]").first();
    await expect(slot).toHaveAttribute("data-intro", "");
    // Poster or scene, whichever draws it, the drawing ends and the poster
    // is left holding the finished figure.
    await expect(slot).toHaveAttribute("data-intro-done", "", {
      timeout: 30_000,
    });
  });

  test("the bob retunes the pendulum to a group of skills", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const bob = page.getByRole("slider", { name: /The bob, set at/ });
    const first = page.locator("[data-group]").first();
    await expect(first).toHaveAttribute("data-tuned", "");
    const value = await bob.getAttribute("aria-valuetext");
    await bob.focus();
    await page.keyboard.press("ArrowDown");
    await expect(bob).not.toHaveAttribute("aria-valuetext", value ?? "");
    await expect(page.locator("[data-group]").nth(1)).toHaveAttribute(
      "data-tuned",
      ""
    );
    await page.locator("[data-tune]").last().click();
    await expect(page.locator("[data-group]").last()).toHaveAttribute(
      "data-tuned",
      ""
    );
  });

  test("the roles hang as weights, each a link to its role", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const weights = page.getByRole("navigation", { name: "Roles" });
    const links = weights.getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
    await expect(page.locator(".rd-spec")).toHaveCount(count);
  });

  test("the plate ruler marks the current part", async ({ page }) => {
    await gotoSettled(page, "/now");
    const current = page
      .getByRole("navigation", { name: "Pages" })
      .first()
      .locator("a[aria-current='page']");
    await expect(current).toHaveCount(1);
    await expect(current).toHaveAttribute("href", "/now");
  });

  test("the 404 is parameter space with nothing at the setting", async ({
    page,
  }) => {
    await page.goto("/no-such-page");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "No figure at this setting"
    );
    await expect(page.locator(".rd-blank")).toBeVisible();
  });

  test("the 404's landmarks each have their own name", async ({ page }) => {
    await page.goto("/no-such-page");
    const names = await page
      .locator("nav")
      .evaluateAll((navs) => navs.map((n) => n.getAttribute("aria-label")));
    expect(new Set(names).size).toBe(names.length);
  });

  test("on a phone the plot keeps its axis lettering apart", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the phone's plot");
    await gotoSettled(page, "/projects");
    await expect(page.locator(".rd-plot-minor").first()).toBeHidden();
    await expect(page.locator(".rd-plot-axis-y")).toBeHidden();
  });

  test("the resume prints at a reading size, with no local address", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print does not depend on the device");
    await gotoSettled(page, "/resume");
    await expect(page.locator("main")).not.toContainText("localhost");
    await page.emulateMedia({ media: "print" });
    const smallest = await page.locator(".rd-cv").evaluate((cv) => {
      let min = Infinity;
      for (const el of cv.querySelectorAll("*")) {
        const own = [...el.childNodes].some(
          (n) => n.nodeType === 3 && (n.textContent ?? "").trim()
        );
        if (!own || getComputedStyle(el).display === "none") continue;
        min = Math.min(min, parseFloat(getComputedStyle(el).fontSize));
      }
      return min;
    });
    // 8pt is 10.67px.
    expect(smallest).toBeGreaterThanOrEqual(10.6);
    await expect(page.locator("a[href='#main']")).toBeHidden();
  });

  test("paper takes the story without the envelope", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print does not depend on the device");
    await gotoSettled(page, `/projects/${projects[0]?.slug ?? ""}`);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rd-envelope").first()).toBeHidden();
    await expect(
      page.locator(".rd-plates, .rd-story-part").first()
    ).toBeVisible();
  });
});

test.describe("Ringdown: gestures that end where they should", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ringdown", "Ringdown only");
  });

  test("on a phone the bob slides up and down its rod under the finger", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "a finger");
    await gotoSettled(page, "/about");
    const bob = page.locator(".rd-tuning-bob");
    await bob.scrollIntoViewIfNeeded();
    const range = page.getByRole("slider", { name: /The bob, set at/ });
    const before = await range.getAttribute("aria-valuetext");
    const box = await bob.boundingBox();
    if (!box) throw new Error("no bob");
    const scroll = await page.evaluate(() => window.scrollY);
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((p) => ({ ...p, id: 1 })),
      });
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 10; i++) {
      await touch("touchMove", [{ x, y: y + i * 15 }]);
    }
    await touch("touchEnd", []);
    await expect(range).not.toHaveAttribute("aria-valuetext", before ?? "");
    // The finger moved the bob, not the page.
    expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  });

  test("the caption names the plate a row draws", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "hover");
    await gotoSettled(page, "/projects");
    const caption = page
      .locator(".rd-instrument .rd-on-table")
      .filter({ visible: true });
    await expect(caption).toHaveCount(1);
    await expect(caption).toContainText("where the dials start");
    await page.locator(".rd-row").nth(1).hover();
    await expect(caption).toHaveCount(1);
    await expect(caption).toContainText("Plate II");
    await page.mouse.move(2, 2);
    await expect(caption).toContainText("where the dials start");
  });

  test("the projects index prints as a list, without the controls", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print does not depend on the device");
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("slider", { name: /Ratio/ })).toBeHidden();
    await expect(page.locator(".rd-console-read")).toBeHidden();
    await expect(page.locator("[data-scene-slot]")).toBeHidden();
    const rows = page.locator(".rd-row");
    await expect(rows.first()).toBeVisible();
    // Each plate's line has the width the numbers leave, not a sliver.
    const widths = await rows.evaluateAll((items) =>
      items.map((row) => {
        const line = row.querySelector(".rd-row-tagline");
        return line ? line.getBoundingClientRect().width / row.clientWidth : 0;
      })
    );
    for (const w of widths) expect(w).toBeGreaterThan(0.45);
    const pdf = await page.pdf({ format: "A4" });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages.length).toBe(1);
  });

  test("Experience prints in four sheets at most, nothing stranded", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print does not depend on the device");
    await gotoSettled(page, "/work");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rd-spec-links").first()).toHaveCSS(
      "break-before",
      "avoid"
    );
    const pdf = await page.pdf({ format: "A4" });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages.length).toBeLessThanOrEqual(4);
  });

  test("Home and About each print on two sheets", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print does not depend on the device");
    for (const path of ["/", "/about"]) {
      await gotoSettled(page, path);
      await page.emulateMedia({ media: "print" });
      const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
      const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
      expect(pages.length, path).toBeLessThanOrEqual(2);
      await page.emulateMedia({ media: "screen" });
    }
  });

  test("the instrument stays beside the rows it draws, and rings a find", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "pinned from 1024px");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/projects");
    const row = page.locator(".rd-row").nth(1);
    await row.scrollIntoViewIfNeeded();
    await row.hover();
    const stage = page.locator(".rd-space-side [data-scene-slot]");
    const box = await stage.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(900);
    }
    await expect(
      page.locator(".rd-instrument .rd-on-table").filter({ visible: true })
    ).toContainText("Plate II");
    await page.mouse.move(2, 2);
    await page.evaluate(() => window.scrollTo(0, 0));
    const stamp = page.locator(".rd-find-stamp");
    await expect(stamp).toBeHidden();
    const third = await page.locator(".rd-point").nth(2).boundingBox();
    expect(third).not.toBeNull();
    if (third) {
      await page.mouse.click(
        third.x + third.width / 2,
        third.y + third.height / 2
      );
    }
    await expect(stamp).toBeVisible();
    await expect(stamp).toHaveText("Pl. III");
  });

  test("beside the pinned instrument the rows keep name, year and tagline apart", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "pinned from 1024px");
    await gotoSettled(page, "/projects");
    for (const width of [1024, 1100, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      const report = await page.evaluate(() => {
        const hit = (a: DOMRect, b: DOMRect) =>
          Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1;
        let overlaps = 0;
        let narrowest = Infinity;
        for (const row of document.querySelectorAll(".rd-row")) {
          const name = row.querySelector(".rd-row-name");
          const year = row.querySelector(".rd-row-year");
          const tagline = row.querySelector(".rd-row-tagline");
          const link = row.querySelector(".rd-row-link");
          const numbers = row.querySelector(".rd-row-numbers");
          if (!name || !tagline || !link || !numbers) continue;
          const text = document.createRange();
          text.selectNodeContents(name);
          const words = text.getBoundingClientRect();
          if (year && hit(words, year.getBoundingClientRect())) overlaps++;
          if (
            hit(link.getBoundingClientRect(), numbers.getBoundingClientRect())
          )
            overlaps++;
          narrowest = Math.min(
            narrowest,
            tagline.getBoundingClientRect().width
          );
        }
        return { overlaps, narrowest };
      });
      expect(report.overlaps, `at ${width}px`).toBe(0);
      expect(report.narrowest, `at ${width}px`).toBeGreaterThan(240);
    }
  });

  test("the find stamp gives way while a row draws another plate", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "pinned from 1024px");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/projects");
    const stamp = page.locator(".rd-find-stamp");
    const fourth = await page.locator(".rd-point").nth(3).boundingBox();
    expect(fourth).not.toBeNull();
    if (fourth) {
      await page.mouse.click(
        fourth.x + fourth.width / 2,
        fourth.y + fourth.height / 2
      );
    }
    await expect(stamp).toHaveText("Pl. IV");
    await page.locator(".rd-row").nth(2).hover();
    await expect(stamp).toBeHidden();
    // The found plate's own row agrees with the stamp, so it stays.
    await page.locator(".rd-row").nth(3).hover();
    await expect(stamp).toBeVisible();
    await page.locator(".rd-row-link").nth(2).focus();
    await expect(stamp).toBeHidden();
    await page.locator(".rd-row-link").nth(2).blur();
    await page.mouse.move(2, 450);
    await expect(stamp).toBeVisible();
    await expect(stamp).toHaveText("Pl. IV");
  });

  test("in a short window the pinned instrument keeps its push in view", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "pinned from 1024px");
    const sizes: [number, number][] = [
      [1280, 720],
      [1024, 768],
    ];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      await gotoSettled(page, "/projects");
      const row = page.locator(".rd-row").nth(4);
      await row.scrollIntoViewIfNeeded();
      await row.hover();
      const hint = page.locator(".rd-pinned .rd-live-hint");
      const box = await hint.boundingBox();
      expect(box, `at ${width}x${height}`).not.toBeNull();
      if (box) {
        expect(box.y + box.height, `at ${width}x${height}`).toBeLessThanOrEqual(
          height
        );
      }
    }
  });

  test("without the live scene the poster still takes a push", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a click pushes; on touch only a drag does");
    await page.addInitScript(
      ({ key, prefs }) => localStorage.setItem(key, prefs),
      {
        key: PREFS_KEY,
        prefs: JSON.stringify({ ...defaultPrefs, scene: "off" }),
      }
    );
    await gotoSettled(page, "/");
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(page.locator(".rd-live-hint").first()).toBeVisible();
    const stage = page.locator("[data-scene-slot]").first();
    await expect(stage).toHaveCSS("user-select", "none");
    await expect(stage).not.toHaveAttribute("data-pushed");
    const box = await stage.boundingBox();
    expect(box).not.toBeNull();
    if (box) {
      await page.mouse.click(box.x + box.width * 0.75, box.y + box.height / 2);
    }
    await expect(stage).toHaveAttribute("data-pushed", "");
    await expect(
      page.locator(".rd-push-ink").filter({ visible: true }).first()
    ).toHaveAttribute("d", /^M/);
  });

  test("Now prints its record at full measure, without the year links", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print does not depend on the device");
    await gotoSettled(page, "/now");
    await page.emulateMedia({ media: "print" });
    await expect(page.getByRole("navigation", { name: "Years" })).toBeHidden();
    const share = await page
      .locator(".rd-log-text")
      .first()
      .evaluate(
        (text) =>
          text.getBoundingClientRect().width /
          (text.closest(".rd-log")?.clientWidth ?? 1)
      );
    expect(share).toBeGreaterThan(0.5);
    const pdf = await page.pdf({ format: "A4" });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages.length).toBeLessThanOrEqual(2);
  });

  test("each role draws its own figure beside it, and Now winds the pen", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the column the text leaves");
    await gotoSettled(page, "/work");
    const traces = page.locator(".rd-spec-trace").filter({ visible: true });
    await expect(traces).toHaveCount(await page.locator(".rd-spec").count());
    await gotoSettled(page, "/now");
    const pen = page.getByRole("slider", { name: /The card on the table/ });
    await expect(pen).toHaveAttribute("aria-valuetext", /the pen lifts/);
    await pen.focus();
    await page.keyboard.press("Home");
    await expect(pen).toHaveAttribute("aria-valuetext", /Swing 0 of/);
  });
});

// The inner pages' own objects: the resume's tuning forks and the Lab's
// Chladni plate. Both settle to no frame at all, take keys and touch, and
// stand still with motion off.
test.describe("Ringdown: the forks and the plate", () => {
  test.beforeEach(({ page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ringdown", "Ringdown only");
    return page.addInitScript(() => {
      Reflect.set(window, "__raf", 0);
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        raf((t) => {
          Reflect.set(
            window,
            "__raf",
            Number(Reflect.get(window, "__raf")) + 1
          );
          cb(t);
        });
    });
  });

  const frames = (page: import("@playwright/test").Page) =>
    page.evaluate(() => Number(Reflect.get(window, "__raf")));

  /** No frame runs and no animation is left playing for two seconds. */
  async function atRest(page: import("@playwright/test").Page) {
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.getAnimations().filter((a) => a.playState === "running")
                .length
          ),
        { timeout: 8_000 }
      )
      .toBe(0);
    // The sand runs for 1.6 s on the canvas after a bow.
    await page.waitForTimeout(2000);
    const a = await frames(page);
    await page.waitForTimeout(2000);
    expect((await frames(page)) - a).toBe(0);
  }

  test("a struck fork rings against the reference, draws its figure and rests", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const rack = page.getByRole("group", {
      name: "Tuning forks, one for each group of skills",
    });
    const read = page.locator(".rd-forks-read");
    const frontend = rack.getByRole("button", {
      name: /^Strike the Frontend fork/,
    });
    await frontend.click();
    await expect(frontend).toHaveAttribute("aria-pressed", "true");
    await expect(frontend).toHaveAttribute("data-ringing", "");
    await expect(read).toContainText("Frontend against Backend");
    await expect(read).toContainText("5 : 3, two octaves down");
    await atRest(page);
    // By key: the reference is in unison with itself.
    await rack
      .getByRole("button", { name: /^Strike the Backend fork/ })
      .focus();
    await page.keyboard.press("Enter");
    await expect(read).toContainText("in unison");
    await rack
      .getByRole("button", { name: /^Strike the Tooling fork/ })
      .focus();
    await page.keyboard.press("Space");
    await expect(read).toContainText("7 : 6, one octave down");
    await atRest(page);
    // Paper keeps the resume to its one sheet: the rack is screen only.
    await page.emulateMedia({ media: "print" });
    await expect(rack).toBeHidden();
  });

  test("with motion off a fork's figure stands whole at once", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/resume");
    await page
      .getByRole("button", { name: /^Strike the Frontend fork/ })
      .click();
    const ink = page.locator(".rd-fork-ink");
    await expect(ink).toHaveCount(1);
    expect(
      await ink.evaluate((el) => getComputedStyle(el).strokeDasharray)
    ).toBe("none");
    // No shiver and no inking: only the colour's own short transition.
    expect(
      await page
        .locator(".rd-forks")
        .evaluate(
          (el) =>
            el
              .getAnimations({ subtree: true })
              .filter((a) => a instanceof CSSAnimation).length
        )
    ).toBe(0);
  });

  test("the plate is bowed at a notch, by key and by a stroke, and rests", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse stroke");
    await gotoSettled(page, "/lab");
    const rim = page.getByRole("group", {
      name: "Bow the plate at a piece of apparatus",
    });
    const read = page.locator(".rd-chladni-read");
    await expect(read).toContainText("WebGL");
    const base = await frames(page);
    const glsl = rim.getByRole("button", { name: /^Bow the plate at GLSL/ });
    await glsl.click();
    await expect(glsl).toHaveAttribute("aria-pressed", "true");
    await expect(read).toContainText("GLSL");
    // The sand moves for its 1.6 s, then no frame runs.
    await expect
      .poll(async () => (await frames(page)) - base)
      .toBeGreaterThan(10);
    await atRest(page);
    await rim
      .getByRole("button", { name: /^Bow the plate at Typography/ })
      .focus();
    await page.keyboard.press("Space");
    await expect(read).toContainText("Typography");
    // A sideways stroke from the plate's left bows it at the first notch,
    // and a press let go off the plate (heard on the window) ends there.
    const plate = page.locator("[data-chladni-surface]");
    const box = await plate.boundingBox();
    if (!box) throw new Error("no plate");
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.12, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 1.25, y, { steps: 8 });
    await page.mouse.up();
    await expect(read).toContainText("Bowed at WebGL");
    expect(await page.evaluate(() => String(getSelection() ?? "").length)).toBe(
      0
    );
    // A plain tap on the plate bows it at the notch nearest the tap.
    await page.mouse.click(box.x + box.width * 0.88, y);
    await expect(read).toContainText("Bowed at Typography");
    await atRest(page);
  });

  test("on a phone a sideways stroke bows the plate and a vertical swipe scrolls", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "a finger");
    await gotoSettled(page, "/lab");
    const plate = page.locator("[data-chladni-surface]");
    const read = page.locator(".rd-chladni-read");
    await plate.evaluate((el) => {
      scrollTo(0, el.getBoundingClientRect().top + scrollY - 120);
    });
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((p, id) => ({ ...p, id })),
      });
    const box = async () => {
      const b = await plate.boundingBox();
      if (!b) throw new Error("no plate");
      return b;
    };
    // A vertical swipe on the plate scrolls the page and bows nothing.
    const before = await page.evaluate(() => scrollY);
    let b = await box();
    let x = b.x + b.width * 0.5;
    let y = b.y + b.height * 0.6;
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x, y: y - i * 20 }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeGreaterThan(before + 40);
    await expect(read).toContainText("Bowed at WebGL");
    // A sideways stroke from the right bows it at the last notch.
    b = await box();
    x = b.x + b.width * 0.88;
    y = b.y + b.height * 0.5;
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x: x - i * 12, y }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect(read).toContainText("Bowed at Typography");
    // And the next tap on a notch still answers (once the swipe's fling
    // has stopped: a tap during a fling only stops it, as on any page).
    await expect
      .poll(async () => {
        const a = await page.evaluate(() => scrollY);
        await page.waitForTimeout(250);
        return (await page.evaluate(() => scrollY)) - a;
      })
      .toBe(0);
    await page.getByRole("button", { name: /^Bow the plate at GLSL/ }).tap();
    await expect(read).toContainText("Bowed at GLSL");
    await atRest(page);
  });

  test("with motion off the sand lies in its new pattern at once; paper keeps it", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/lab");
    const before = await frames(page);
    await page.getByRole("button", { name: /^Bow the plate at GLSL/ }).click();
    await expect(page.locator(".rd-chladni-read")).toContainText("GLSL");
    await page.waitForTimeout(500);
    expect((await frames(page)) - before).toBe(0);
    // The sand is drawn: some of the canvas is inked.
    const inked = await page.locator(".rd-chladni-sand").evaluate((el) => {
      if (!(el instanceof HTMLCanvasElement)) return 0;
      const ctx = el.getContext("2d");
      if (!ctx) return 0;
      const data = ctx.getImageData(0, 0, el.width, el.height).data;
      let n = 0;
      for (let i = 3; i < data.length; i += 4) if ((data[i] ?? 0) > 0) n++;
      return n;
    });
    expect(inked).toBeGreaterThan(1000);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rd-chladni-sand")).toBeVisible();
    await expect(
      page.getByRole("group", { name: "Bow the plate at a piece of apparatus" })
    ).toBeVisible();
  });
});

test.describe("Ringdown: paper, hosts and hints", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ringdown", "Ringdown only");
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
    const sizes = await page.locator(".rd-cv").evaluate((sheet) => {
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

test.describe("Ringdown: the weights in sympathy and the letter balance", () => {
  test.beforeEach(({ page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ringdown", "Ringdown only");
    return page.addInitScript(() => {
      Reflect.set(window, "__raf", 0);
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        raf((t) => {
          Reflect.set(
            window,
            "__raf",
            Number(Reflect.get(window, "__raf")) + 1
          );
          cb(t);
        });
    });
  });

  const frames = (page: import("@playwright/test").Page) =>
    page.evaluate(() => Number(Reflect.get(window, "__raf")));

  // Swings on the document's clock (the roles' scroll-driven figures run
  // on the scroll's timeline and are not counted); `swings` leaves out the
  // colour transitions too.
  const running = (page: import("@playwright/test").Page) =>
    page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) => a.playState === "running" && a.timeline === document.timeline
          ).length
    );
  const swings = (page: import("@playwright/test").Page) =>
    page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.playState === "running" &&
              a.timeline === document.timeline &&
              !(a instanceof CSSTransition)
          ).length
    );

  /** Every swing has ended and no frame runs for two seconds. */
  async function atRest(page: import("@playwright/test").Page) {
    await expect.poll(() => running(page), { timeout: 10_000 }).toBe(0);
    const a = await frames(page);
    await page.waitForTimeout(2000);
    expect((await frames(page)) - a).toBe(0);
  }

  test("the roles swing in sympathy by key, one stop in the tab order", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const group = page.getByRole("radiogroup", { name: "Set a role swinging" });
    const read = page.locator(".rd-sym-read");
    const radios = group.getByRole("radio");
    await expect(radios).toHaveCount(6);
    await expect(group.locator("[tabindex='0']")).toHaveCount(1);
    // It opens on the role that ran beside the most others.
    await expect(
      group.getByRole("radio", { checked: true })
    ).toHaveAccessibleName(/^Proghit/);
    await expect(read).toContainText("Lightwork AI answers widest");
    await expect(read).toContainText("all 10 of its months");
    await group.getByRole("radio", { checked: true }).focus();
    await page.keyboard.press("ArrowRight");
    const blai = group.getByRole("radio", { name: /^Blai/ });
    await expect(blai).toBeFocused();
    await expect(blai).toHaveAttribute("aria-checked", "true");
    await expect(read).toContainText("Blai set swinging");
    await expect.poll(() => swings(page)).toBeGreaterThan(0);
    await atRest(page);
    await page.keyboard.press("Home");
    await expect(group.getByRole("radio", { name: /^FastLane/ })).toBeFocused();
    await expect(read).toContainText("FastLane set swinging");
    await page.keyboard.press("End");
    await expect(read).toContainText("Zunta set swinging");
    await expect(read).toContainText("Blai answers widest: 4 of its 8 months");
    await expect(group.locator("[tabindex='0']")).toHaveCount(1);
    await atRest(page);
  });

  test("a bob pulled aside and let go off the drawing sets it swinging", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse");
    await gotoSettled(page, "/work");
    const surface = page.locator("[data-sym-surface]");
    const read = page.locator(".rd-sym-read");
    await surface.scrollIntoViewIfNeeded();
    const box = await surface.boundingBox();
    if (!box) throw new Error("no drawing");
    // The first column is FastLane's: pull its bob right, release far off.
    const x = box.x + box.width / 12;
    const y = box.y + box.height * 0.8;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 4, { steps: 6 });
    await page.mouse.move(x + 60, box.y + box.height + 200, { steps: 4 });
    await page.mouse.up();
    await expect(read).toContainText("FastLane set swinging");
    expect(await page.evaluate(() => String(getSelection() ?? "").length)).toBe(
      0
    );
    // Moving back over the drawing pulls nothing: the press has ended.
    await page.mouse.move(box.x + box.width * 0.75, y, { steps: 4 });
    await expect(read).toContainText("FastLane set swinging");
    await atRest(page);
    // A move with no button down ends a lost press where it stands.
    const blai = box.x + (box.width * 9) / 12;
    await page.mouse.move(blai, y);
    await page.mouse.down();
    await page.mouse.move(blai - 50, y, { steps: 5 });
    await page.evaluate(() =>
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          pointerId: 1,
          pointerType: "mouse",
          buttons: 0,
          clientX: 10,
          clientY: 10,
        })
      )
    );
    await expect(read).toContainText("Blai set swinging");
    await page.mouse.up();
    // A plain click on a bob sets it swinging too.
    await page.mouse.click(box.x + (box.width * 5) / 12, y);
    await expect(read).toContainText("Lightwork AI set swinging");
    await atRest(page);
  });

  test("on a phone a sideways pull swings a bob and a vertical swipe scrolls", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "a finger");
    await gotoSettled(page, "/work");
    const surface = page.locator("[data-sym-surface]");
    const read = page.locator(".rd-sym-read");
    await surface.evaluate((el) => {
      scrollTo(0, el.getBoundingClientRect().top + scrollY - 120);
    });
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((p, id) => ({ ...p, id })),
      });
    const box = async () => {
      const b = await surface.boundingBox();
      if (!b) throw new Error("no drawing");
      return b;
    };
    const before = await page.evaluate(() => scrollY);
    let b = await box();
    let x = b.x + b.width / 12;
    let y = b.y + b.height * 0.7;
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x, y: y - i * 20 }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeGreaterThan(before + 40);
    await expect(read).toContainText("Proghit set swinging");
    // A sideways pull on the last column swings Zunta's bob.
    await expect
      .poll(async () => {
        const a = await page.evaluate(() => scrollY);
        await page.waitForTimeout(250);
        return (await page.evaluate(() => scrollY)) - a;
      })
      .toBe(0);
    b = await box();
    x = b.x + (b.width * 11) / 12;
    y = b.y + b.height * 0.7;
    await touch("touchStart", [{ x, y }]);
    for (let i = 1; i <= 6; i++) {
      await touch("touchMove", [{ x: x - i * 8, y }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect(read).toContainText("Zunta set swinging");
    // The next tap on a role still answers (once any fling has stopped: a
    // tap during a fling only stops it, as on any page).
    await expect
      .poll(async () => {
        const a = await page.evaluate(() => scrollY);
        await page.waitForTimeout(250);
        return (await page.evaluate(() => scrollY)) - a;
      })
      .toBe(0);
    await page.getByRole("radio", { name: /^MixR/ }).tap();
    await expect(read).toContainText("MixR set swinging");
    await atRest(page);
  });

  test("with motion off the reach stands engraved and nothing swings", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/work");
    const before = await frames(page);
    await page.getByRole("radio", { name: /^FastLane/ }).click();
    await expect(page.locator(".rd-sym-read")).toContainText(
      "FastLane set swinging"
    );
    expect(await swings(page)).toBe(0);
    // Each answering bob's reach is drawn: an arc and the bob at both ends.
    expect(await page.locator(".rd-sym-arc").count()).toBeGreaterThanOrEqual(4);
    expect(await page.locator(".rd-sym-ghost").count()).toBeGreaterThanOrEqual(
      8
    );
    await page.waitForTimeout(500);
    expect((await frames(page)) - before).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rd-sym-drawing")).toBeVisible();
  });

  test("the balance weighs the reader's own letter and rings when knocked", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const group = page.getByRole("radiogroup", {
      name: "Put a letter on the pan",
    });
    const read = page.locator(".rd-bal-read");
    const own = group.getByRole("radio", { name: "Your letter" });
    await expect(group.locator("[tabindex='0']")).toHaveCount(1);
    const letters = await group.getByRole("radio").count();
    if (letters === 1) {
      await expect(own).toHaveAttribute("aria-checked", "true");
    } else {
      await own.focus();
      await page.keyboard.press("End");
      await expect(own).toHaveAttribute("aria-checked", "true");
    }
    await expect(read).toContainText("Your letter weighs no words so far");
    const needle = page.locator(".rd-bal-needle");
    const rest = await needle.evaluate((el) => getComputedStyle(el).transform);
    const box = page.locator("#start textarea");
    await box.click();
    await box.fill("How do you choose which instrument to build next?");
    await expect(read).toContainText("Your letter weighs 9 words");
    await expect
      .poll(() => needle.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(rest);
    await atRest(page);
    // A tap on the glass knocks the pendulum; it rings back and stands.
    await page.locator("[data-balance-glass]").click();
    await expect.poll(() => swings(page)).toBeGreaterThan(0);
    await atRest(page);
    await expect(read).toContainText("9 words");
  });

  test("with motion off the needle stands at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/ask");
    const before = await frames(page);
    await page.locator("[data-balance-glass]").click();
    expect(await swings(page)).toBe(0);
    await page.waitForTimeout(500);
    expect((await frames(page)) - before).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rd-bal-drawing")).toBeVisible();
    await expect(
      page.getByRole("radiogroup", { name: "Put a letter on the pan" })
    ).toBeHidden();
  });
});

test.describe("Ringdown: one cabinet, heard", () => {
  test.beforeEach(({ page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ringdown", "Ringdown only");
    // Records every oscillator's starting pitch and every audio context made.
    return page.addInitScript(() => {
      const heard: number[] = [];
      const made = { contexts: 0 };
      Object.assign(window, { __heard: heard, __made: made });
      const Osc = window.OscillatorNode;
      const Ctx = window.AudioContext;
      if (Osc) {
        window.OscillatorNode = class extends Osc {
          constructor(context: BaseAudioContext, options?: OscillatorOptions) {
            super(context, options);
            heard.push(Math.round(options?.frequency ?? 0));
          }
        };
      }
      if (Ctx) {
        window.AudioContext = class extends Ctx {
          constructor(options?: AudioContextOptions) {
            super(options);
            made.contexts++;
          }
        };
      }
    });
  });

  const heard = (page: import("@playwright/test").Page) =>
    page.evaluate(() => {
      const list: unknown = Reflect.get(window, "__heard");
      return Array.isArray(list) ? list.map(Number) : [];
    });
  const contexts = (page: import("@playwright/test").Page) =>
    page.evaluate(() => {
      const made: unknown = Reflect.get(window, "__made");
      return made && typeof made === "object" && "contexts" in made
        ? Number(made.contexts)
        : 0;
    });
  const soundOn = (page: import("@playwright/test").Page) =>
    page.addInitScript(
      ({ key, prefs }) => window.localStorage.setItem(key, prefs),
      {
        key: PREFS_KEY,
        prefs: JSON.stringify({ ...defaultPrefs, sound: true }),
      }
    );

  test("sound is off until asked: a struck fork is silent", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("html")).toHaveAttribute("data-sound", "off");
    await page
      .getByRole("button", { name: /^Strike the Frontend fork/ })
      .click();
    await page.waitForTimeout(800);
    expect(await contexts(page)).toBe(0);
  });

  test("the sound key beside the forks turns the cabinet's sound on and off", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const key = page
      .locator("#forks-caption")
      .getByRole("button", { name: "Silent / Heard: sound", exact: true });
    await expect(key).toHaveAttribute("aria-pressed", "false");
    await key.click();
    await expect(key).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("html")).toHaveAttribute("data-sound", "on");
    // Turning it on strikes the reference fork once.
    await expect.poll(() => heard(page)).toContain(880);
    await page
      .getByRole("button", { name: /^Strike the Frontend fork/ })
      .click();
    await expect
      .poll(() => heard(page))
      .toEqual(expect.arrayContaining([528, 880]));
    await key.click();
    await expect(page.locator("html")).toHaveAttribute("data-sound", "off");
    await page.emulateMedia({ media: "print" });
    await expect(key).toBeHidden();
  });

  test("with motion off the sound key still answers, with a plain click", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/resume");
    await page
      .locator("#forks-caption")
      .getByRole("button", { name: "Silent / Heard: sound", exact: true })
      .click();
    await expect.poll(() => heard(page)).toContain(990);
  });

  test("every instrument that sounds carries the sound key", async ({
    page,
  }) => {
    for (const path of ["/about", "/work", "/ask"]) {
      await gotoSettled(page, path);
      await expect(
        page.getByRole("button", { name: "Silent / Heard: sound", exact: true })
      ).toHaveCount(1);
    }
  });

  test("with sound on, a fork rings against the reference at the pair's ratio", async ({
    page,
  }) => {
    await soundOn(page);
    await gotoSettled(page, "/resume");
    await expect(page.locator("html")).toHaveAttribute("data-sound", "on");
    // Frontend against Backend is 5 : 3: the reference at 880 Hz, the
    // struck fork at three fifths of it.
    await page
      .getByRole("button", { name: /^Strike the Frontend fork/ })
      .click();
    await expect
      .poll(() => heard(page))
      .toEqual(expect.arrayContaining([528, 880]));
  });

  test("with motion off the instruments do not ring", async ({ page }) => {
    await soundOn(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/resume");
    await page
      .getByRole("button", { name: /^Strike the Frontend fork/ })
      .click();
    await page.waitForTimeout(800);
    expect(await heard(page)).not.toContain(528);
  });

  test("a fork struck on the resume hangs the About bob at its group", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await page
      .getByRole("button", { name: /^Strike the Databases fork/ })
      .click();
    await gotoSettled(page, "/about");
    await expect(
      page.getByRole("slider", { name: /The bob, set at Databases/ })
    ).toBeVisible();
    await expect(page.locator('[data-group="databases"]')).toHaveAttribute(
      "data-tuned",
      ""
    );
  });

  test("the page's own drawing is done within its time cap", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const start = performance.now();
      new MutationObserver((_, observer) => {
        const slot = document.querySelector("[data-scene-slot]");
        if (slot?.hasAttribute("data-intro-done")) {
          Reflect.set(window, "__drawn", performance.now() - start);
          observer.disconnect();
        }
      }).observe(document, {
        subtree: true,
        attributes: true,
        attributeFilter: ["data-intro-done"],
      });
    });
    await gotoSettled(page, "/");
    await expect
      .poll(
        () =>
          page.evaluate(
            () => typeof Reflect.get(window, "__drawn") === "number"
          ),
        { timeout: 20_000 }
      )
      .toBe(true);
    // DRAW_MAX is 8 s; the rest is the page loading under a test runner.
    expect(
      await page.evaluate(() => Number(Reflect.get(window, "__drawn")))
    ).toBeLessThan(14_000);
  });
});

test.describe("Ringdown: the drawn pendulum and the balance at full size", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ringdown", "Ringdown only");
  });

  test("the About poster draws the live pendulum's parts", async ({ page }) => {
    await page.addInitScript(
      ({ key, prefs }) => window.localStorage.setItem(key, prefs),
      {
        key: PREFS_KEY,
        prefs: JSON.stringify({ ...defaultPrefs, scene: "off" }),
      }
    );
    await gotoSettled(page, "/about");
    const frame = page.locator(".rd-tuning-frame");
    for (const part of [
      ".rd-drawn-bracket",
      ".rd-drawn-block",
      ".rd-drawn-bob",
      ".rd-drawn-shade",
    ]) {
      await expect(frame.locator(part)).toBeVisible();
    }
    // Two screws hold the cock, and the bob is turned in eight bands.
    await expect(frame.locator(".rd-drawn-bracket ellipse")).toHaveCount(3);
    await expect(frame.locator(".rd-drawn-bob .rd-drawn-turn")).toHaveCount(8);
  });

  test("the letter balance heads the letter book", async ({ page }) => {
    await gotoSettled(page, "/ask");
    const figure = page.locator(".rd-letters-spine .rd-letters-figure");
    await expect(figure.locator(".rd-bal-frame")).toBeVisible();
    const box = await figure.locator(".rd-bal-frame").boundingBox();
    const width = page.viewportSize()?.width ?? 0;
    // At full size: most of a phone's measure, a wide column on a desktop.
    expect(box?.width ?? 0).toBeGreaterThan(
      width >= 1024 ? 400 : Math.min(320, width * 0.8)
    );
  });

  test("the beam can be seen from the card it weighs", async ({ page }) => {
    await gotoSettled(page, "/ask");
    const field = page.locator("#start textarea");
    await field.click();
    await field.fill("How do you choose which instrument to build next?");
    await expect(page.locator(".rd-bal-read")).toContainText("9 words");
    const width = page.viewportSize()?.width ?? 0;
    const height = page.viewportSize()?.height ?? 0;
    // The needle's point that reads the letter: the balance's own beside the
    // card on a wide sheet, Fig. 8a in the card on a narrow one.
    const tip =
      width >= 1024
        ? page.locator(".rd-bal-frame .rd-bal-arrow")
        : page.locator(".rd-gauge-tip path");
    if (width < 1024) {
      await expect(page.locator(".rd-gauge-read")).toHaveText("9 words");
    } else {
      await expect(page.locator(".rd-gauge")).toBeHidden();
    }
    const t = await tip.boundingBox();
    const f = await field.boundingBox();
    for (const b of [t, f]) {
      expect(b).not.toBeNull();
      expect(b?.y ?? -1).toBeGreaterThanOrEqual(0);
      expect((b?.y ?? 0) + (b?.height ?? 0)).toBeLessThanOrEqual(height);
    }
  });
});
