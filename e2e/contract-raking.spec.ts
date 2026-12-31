import { openingLine } from "@/flavors/raking/lib/collection";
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

/** A real finger drag (touch events through CDP), from one point to another. */
async function touchDrag(
  page: Page,
  from: { x: number; y: number },
  to: { x: number; y: number },
  steps = 8
) {
  const cdp = await page.context().newCDPSession(page);
  const point = (x: number, y: number) => [{ x, y, id: 1 }];
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: point(from.x, from.y),
  });
  for (let i = 1; i <= steps; i++) {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: point(
        from.x + ((to.x - from.x) * i) / steps,
        from.y + ((to.y - from.y) * i) / steps
      ),
    });
  }
  await cdp.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  await cdp.detach();
}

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

  test("the first tap after a finger drags a screen open still works", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "touch only");
    await gotoSettled(page, "/projects");
    const first = screens(page).first();
    await first.scrollIntoViewIfNeeded();
    const box = await first.boundingBox();
    expect(box).not.toBeNull();
    const y = (box?.y ?? 0) + (box?.height ?? 0) * 0.4;
    const x = box?.x ?? 0;
    await touchDrag(
      page,
      { x: x + 12, y },
      { x: x + (box?.width ?? 0) * 0.9, y }
    );
    await expect(first).toHaveAttribute("aria-pressed", "true");
    // No click follows a finger's drag, so nothing is left to swallow the
    // very next tap on another screen.
    const second = screens(page).nth(1);
    await second.scrollIntoViewIfNeeded();
    await second.tap();
    await expect(second).toHaveAttribute("aria-pressed", "true");
  });

  test("a press released off a screen ends there; hovering back does nothing", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "mouse only");
    await gotoSettled(page, "/projects");
    const first = screens(page).first();
    const box = await first.boundingBox();
    expect(box).not.toBeNull();
    const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const y = (box?.y ?? 0) + 40;
    // Press, leave upwards (too little sideways to slide), release off it.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, (box?.y ?? 0) - 160, { steps: 6 });
    await page.mouse.up();
    // Back across the screen with no button held: it must not slide.
    await page.mouse.move(x - 60, y, { steps: 4 });
    await page.mouse.move(x + 80, y, { steps: 8 });
    await page.mouse.move(x - 80, y + 60, { steps: 8 });
    await expect(first).toHaveAttribute("aria-pressed", "false");
    expect(
      await first.evaluate((el) =>
        el instanceof HTMLElement ? el.style.getPropertyValue("--slide") : "x"
      )
    ).toBe("");
    // The next plain click still opens it.
    await first.click();
    await expect(first).toHaveAttribute("aria-pressed", "true");
  });

  test("a press on a closed screen slides it and stays on the veranda", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/projects");
    const screen = screens(page).nth(1);
    await screen.scrollIntoViewIfNeeded();
    const box = await screen.boundingBox();
    expect(box).not.toBeNull();
    const x = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(screen).toHaveAttribute("aria-pressed", "true");
    // The click that follows a tap must not fall through to the work's link.
    await page.waitForTimeout(800);
    await expect(page).toHaveURL(/\/projects$/);
    await expect(screen).toHaveAttribute("aria-pressed", "true");
  });

  test("the strip of paper an open screen keeps closes it", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/projects");
    const bay = page.locator("li[data-project]").nth(1);
    const screen = bay.locator("button[data-screen]");
    await screen.scrollIntoViewIfNeeded();
    await screen.focus();
    await screen.press("Enter");
    await expect(screen).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(900);
    // The first point from the frame's right edge that the screen takes.
    const hit = await bay.locator(".rl-bay-frame").evaluate((frame) => {
      const r = frame.getBoundingClientRect();
      const y = r.top + r.height / 2;
      for (let x = Math.floor(r.right) - 1; x > r.left; x--) {
        const el = document.elementFromPoint(x, y);
        if (el?.closest("button[data-screen]")) {
          return { x: x - 3, y, width: r.right - x };
        }
      }
      return null;
    });
    expect(hit).not.toBeNull();
    // Only a strip stays: a finger's width on touch, a narrow one for a mouse.
    expect(hit?.width ?? 99).toBeLessThan(hasTouch ? 50 : 14);
    const x = hit?.x ?? 0;
    const y = hit?.y ?? 0;
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(screen).toHaveAttribute("aria-pressed", "false");
    await page.waitForTimeout(800);
    await expect(page).toHaveURL(/\/projects$/);
  });

  test("an open bay is the link to its work", async ({ page, hasTouch }) => {
    await gotoSettled(page, "/projects");
    const bay = page.locator("li[data-project]").nth(1);
    const slug = await bay.getAttribute("data-slug");
    const screen = bay.locator("button[data-screen]");
    await screen.scrollIntoViewIfNeeded();
    await screen.focus();
    await screen.press("Enter");
    await expect(screen).toHaveAttribute("aria-pressed", "true");
    await page.waitForTimeout(900);
    const box = await bay.locator(".rl-bay-frame").boundingBox();
    expect(box).not.toBeNull();
    const x = (box?.x ?? 0) + (box?.width ?? 0) * 0.4;
    const y = (box?.y ?? 0) + (box?.height ?? 0) * 0.6;
    if (hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await expect(page).toHaveURL(new RegExp(`/projects/${slug ?? "x"}$`));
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

test.describe("Raking Light: behind the screens", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "raking", "Raking Light only");
  });

  test("an opened bay names the tools its rings stand for", async ({
    page,
  }) => {
    const withTools = projects.find((p) => p.stack.length > 0);
    test.skip(!withTools, "no project names a tool");
    if (!withTools) return;
    await gotoSettled(page, "/projects");
    const bay = page.locator(`li[data-slug="${withTools.slug}"]`);
    const slip = bay.locator(".rl-bay-slip");
    await expect(slip).toContainText(withTools.stack[0] ?? "");
    await bay.locator("button[data-screen]").click();
    await expect(slip).toBeVisible();
    await expect(slip).toHaveCSS("opacity", "1");
  });

  test("an opened bay shows the work's own opening line", async ({ page }) => {
    const line = openingLine(first);
    test.skip(!line, "the first project has no text");
    await gotoSettled(page, "/projects");
    const bay = page.locator(`li[data-slug="${first.slug}"]`);
    await bay.locator("button[data-screen]").click();
    const slip = bay.locator(".rl-bay-slip-line");
    await expect(slip).toHaveText(line?.text ?? "");
    await expect(slip).toBeVisible();
    // The form's label sits whole inside the bay, clear of the paper's strip.
    const form = bay.locator(".rl-bay-form");
    await expect(form).toHaveCSS("opacity", "1");
    const fits = await form.evaluate((el) => el.scrollWidth <= el.clientWidth);
    expect(fits).toBe(true);
  });

  test("with no WebGL the drawn plate still takes the rake, then rests", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "a fine pointer rakes by passing over the gravel");
    // No WebGL: the tier is 0 from the start, as after a step-down.
    await page.addInitScript(() => {
      const proto = HTMLCanvasElement.prototype;
      const get: unknown = Reflect.get(proto, "getContext");
      if (typeof get !== "function") return;
      Object.defineProperty(proto, "getContext", {
        value: function (this: HTMLCanvasElement, ...args: unknown[]) {
          if (typeof args[0] === "string" && args[0].includes("webgl"))
            return null;
          const context: unknown = Reflect.apply(get, this, args);
          return context;
        },
      });
    });
    await gotoSettled(page, "/");
    const rake = page.locator("[data-poster-rake]");
    await expect(rake).toHaveCount(1);
    const box = await page.locator("[data-scene-slot]").first().boundingBox();
    if (!box) throw new Error("no plate");
    const y = box.y + box.height * 0.8;
    for (let i = 0; i <= 16; i++) {
      await page.mouse.move(box.x + 80 + (i * (box.width - 160)) / 16, y, {
        steps: 2,
      });
    }
    const painted = () =>
      rake.evaluate((el) => {
        if (!(el instanceof HTMLCanvasElement)) return 0;
        const data = el
          .getContext("2d")
          ?.getImageData(0, 0, el.width, el.height).data;
        let n = 0;
        for (let i = 3; i < (data?.length ?? 0); i += 4)
          if ((data?.[i] ?? 0) > 0) n++;
        return n;
      });
    expect(await painted()).toBeGreaterThan(100);
    // The strokes settle back into the rows and the canvas stops drawing.
    await expect.poll(painted, { timeout: 9_000 }).toBe(0);

    // A stroke drawn with the button held is kept for the visit: it
    // settles halfway, and then the canvas rests with it still drawn.
    await page.mouse.move(box.x + 80, y);
    await page.mouse.down();
    for (let i = 0; i <= 16; i++) {
      await page.mouse.move(box.x + 80 + (i * (box.width - 160)) / 16, y, {
        steps: 2,
      });
    }
    await page.mouse.up();
    await page.mouse.move(box.x + box.width / 2, box.y - 40);
    await page.waitForTimeout(5_000);
    const kept = await painted();
    expect(kept).toBeGreaterThan(100);
    const frames = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let n = 0;
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            n++;
            return raf(cb);
          };
          setTimeout(() => resolve(n), 1000);
        })
    );
    expect(frames).toBe(0);
    expect(await painted()).toBe(kept);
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
    const reading = page.getByText(/^Parts? \d+.* of \d+$/);
    const total = Number(
      /of (\d+)/.exec((await reading.textContent()) ?? "")?.[1]
    );
    const sb = await scroller.boundingBox();
    await page.mouse.move((sb?.x ?? 0) + 300, (sb?.y ?? 0) + 300);
    for (let i = 0; i < 40; i++) {
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(60);
    }
    await expect(reading).toHaveText(new RegExp(`${total} of ${total}$`));
    await expect(unroll).toBeDisabled();
    // At its end the wheel scrolls the page again: the scroll holds no one.
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
  });

  test("unrolls to the end by the button and rolls back one step at a time", async ({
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
    const back = page.getByRole("button", { name: "Roll back" });
    const reading = page.getByText(/^Parts? \d+.* of \d+$/);
    const left = () => scroller.evaluate((el) => Math.round(el.scrollLeft));
    const readings: string[] = [(await reading.textContent()) ?? ""];
    const stops: number[] = [await left()];
    for (let i = 0; i < 12 && (await unroll.isEnabled()); i++) {
      const before = stops.at(-1) ?? 0;
      await unroll.click();
      await expect.poll(left).toBeGreaterThan(before + 2);
      await page.waitForTimeout(700);
      stops.push(await left());
      readings.push((await reading.textContent()) ?? "");
    }
    await expect(unroll).toBeDisabled();
    // Every press moved it on, and the reading named each part on the way.
    expect(new Set(readings).size).toBe(readings.length);
    const total = Number(/of (\d+)/.exec(readings[0] ?? "")?.[1]);
    expect(readings.at(-1)).toMatch(new RegExp(`${total} of ${total}$`));
    const named = new Set<number>();
    for (const text of readings) {
      const [, a, b] = /Parts? (\d+)(?: (?:and|to) (\d+))?/.exec(text) ?? [];
      const lo = Number(a);
      const hi = Number(b ?? a);
      for (let n = lo; n <= hi; n++) named.add(n);
    }
    expect(named.size).toBe(total);
    // Back from the end, one stop per press, the same way it came.
    for (let i = stops.length - 2; i >= 0; i--) {
      const before = await left();
      await back.click();
      await expect.poll(left).toBeLessThan(before - 2);
      await page.waitForTimeout(700);
      expect(Math.abs((await left()) - (stops[i] ?? 0))).toBeLessThanOrEqual(3);
      await expect(reading).toHaveText(readings[i] ?? "");
    }
    await expect(back).toBeDisabled();
  });

  test("a press on the band released off it ends there; hovering back rolls nothing", async ({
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
    const band = page.locator("[data-hs-band]");
    const box = await band.boundingBox();
    expect(box).not.toBeNull();
    const x = (box?.x ?? 0) + 500;
    const y = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    // Off the band, downwards, less than a drag's worth sideways.
    await page.mouse.move(x + 2, y + (box?.height ?? 0) + 140, { steps: 6 });
    await page.mouse.up();
    const before = await scroller.evaluate((el) => el.scrollLeft);
    await page.mouse.move(x - 200, y, { steps: 6 });
    await page.mouse.move(x + 200, y, { steps: 12 });
    await page.waitForTimeout(200);
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBe(before);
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
    // Both ends, from the first, so the hour held always differs from the
    // one shown: before 06:00 the visitor's own hour reads as the first
    // light, after 18:00 as the last.
    await page.keyboard.press("Home");
    await page.keyboard.press("End");
    await expect(dial).toHaveAttribute("aria-valuetext", /18:00/);
    await page.keyboard.press("Home");
    await expect(dial).toHaveAttribute("aria-valuetext", /06:00/);
    // The sun's sync is a deferred layer: it may land a moment later.
    await expect
      .poll(() =>
        page
          .locator("html")
          .evaluate((el) => el.style.getPropertyValue("--rl-day"))
      )
      .not.toBe("");
    await page.getByRole("button", { name: "Your own hour" }).click();
    await expect(
      page.getByRole("button", { name: "Your own hour" })
    ).toBeHidden();
  });

  test("a press on an hour figure gives that hour, and the arc stays free", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name.startsWith("mobile"),
      "fine pointer presses on the dial face"
    );
    await gotoSettled(page, "/projects");
    const dial = page.getByRole("slider", { name: "Hour of the light" });
    const face = page.locator(".rl-veranda-dial .rl-dial-face");
    for (const hour of ["9", "15", "12"]) {
      await face
        .locator(".rl-dial-hour", { hasText: new RegExp(`^${hour}$`) })
        .click();
      await expect(dial).toHaveAttribute(
        "aria-valuetext",
        new RegExp(`^${hour.padStart(2, "0")}:00,`)
      );
    }
    // With an hour held, a press on the arc's afternoon still sets an hour:
    // nothing lies over the face.
    const box = await face.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    const reset = page.getByRole("button", { name: "Your own hour" });
    await expect(reset).toBeVisible();
    const resetBox = await reset.boundingBox();
    expect(resetBox?.y ?? 0).toBeGreaterThan(box.y + box.height - 1);
    await page.mouse.click(box.x + box.width * 0.78, box.y + box.height * 0.35);
    await expect(reset).toBeVisible();
    await expect(dial).not.toHaveAttribute("aria-valuetext", /^12:00,/);
  });

  test("before first light, the first press on the 6 gives six", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name.startsWith("mobile"),
      "fine pointer presses on the dial face"
    );
    const early = new Date();
    early.setHours(4, 45, 0, 0);
    await page.clock.setFixedTime(early);
    await gotoSettled(page, "/projects");
    const dial = page.getByRole("slider", { name: "Hour of the light" });
    await expect(dial).toHaveAttribute("aria-valuetext", /before first light/);
    await page
      .locator(".rl-veranda-dial .rl-dial-face .rl-dial-hour", {
        hasText: /^6$/,
      })
      // The sun waits on the 6 before first light: the press lands on it, inside the face.
      .click({ force: true });
    await expect(dial).toHaveAttribute("aria-valuetext", /^06:00,/);
    await expect(
      page.getByRole("button", { name: "Your own hour" })
    ).toBeVisible();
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

test.describe("Raking Light: the water clock and the stone plan", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "raking", "raking only");
  });

  const restFrames = (page: Page) =>
    page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let n = 0;
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            n++;
            return raf(cb);
          };
          setTimeout(() => resolve(n), 1000);
        })
    );

  test("the water clock fills by the month and tips once a year", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/work");
    const slider = page.getByRole("slider", { name: "Month on the record" });
    const read = page.locator(".rl-clock-read");
    const max = Number(await slider.getAttribute("aria-valuemax"));
    // It starts at today: the whole record.
    await expect(slider).toHaveAttribute("aria-valuenow", String(max));
    if (!isMobile) {
      await slider.focus();
      await page.keyboard.press("Home");
      await expect(slider).toHaveAttribute("aria-valuenow", "0");
      await expect(read).toContainText("Not yet a year");
      await page.keyboard.press("PageUp");
      await expect(slider).toHaveAttribute("aria-valuenow", "12");
      await expect(read).toContainText("tipped once");
      await expect(page.locator(".rl-clock")).toHaveAttribute(
        "data-knock",
        "a"
      );
      // The year's pebble drops into the basin, and the basin ripples.
      await expect(page.locator(".rl-clock-pebble[data-fresh]")).toHaveCount(1);
      await expect(page.locator(".rl-clock-ripple")).toHaveCount(1);
      await expect(read).toContainText("running then:");
    } else {
      await slider.scrollIntoViewIfNeeded();
      const box = await slider.boundingBox();
      if (box) await page.touchscreen.tap(box.x + 4, box.y + box.height / 2);
      await expect(slider).toHaveAttribute("aria-valuenow", "0");
    }
    // The tip's choreography is 2 s of CSS, and the ripple 2.6 s.
    await page.waitForTimeout(2800);
    expect(await restFrames(page)).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rl-clock")).toBeHidden();
  });

  test("the stone plan turns, comes to rest, and reads a stone", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/resume");
    const stones = page
      .getByRole("toolbar", { name: /Stones on the plan/ })
      .getByRole("button");
    await expect(stones).toHaveCount(
      await page.locator(".rl-plan-poster .rl-stone").count()
    );
    const second = stones.nth(1);
    if (isMobile) await second.tap();
    else await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true");
    const stage = page.locator(".rl-plan-stage");
    await page.getByRole("button", { name: "Turn right" }).click();
    await expect(stage).toHaveAttribute("style", /--turn: ?45deg/);
    await expect(page.getByText("Seen from the east side")).toBeVisible();
    await page.getByRole("button", { name: "Back to the veranda" }).click();
    await expect(stage).toHaveAttribute("style", /--turn: ?0deg/);
    if (!isMobile) {
      const box = await stage.boundingBox();
      if (box) {
        await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(
          box.x + box.width * 0.3 + 100,
          box.y + box.height / 2,
          { steps: 8 }
        );
        await page.mouse.up();
      }
      // 100 px at 0.45 degrees a pixel comes to rest on 45.
      await expect(stage).toHaveAttribute("style", /--turn: ?45deg/);
      // The drag's click is eaten: the picked stone is unchanged.
      await expect(second).toHaveAttribute("aria-pressed", "true");
      await second.focus();
      await page.keyboard.press("End");
      await expect(stones.last()).toBeFocused();
      await expect(stones.last()).toHaveAttribute("aria-pressed", "true");
      // Focus is drawn on the name, not as a second ring round the stone.
      await expect(stones.last()).toHaveCSS("outline-style", "none");
      await expect(stones.last().locator(".rl-plan-name")).toHaveCSS(
        "outline-style",
        "solid"
      );
    }
    // Live, the eye eases round to the last turn in about a second.
    await page.waitForTimeout(1800);
    expect(await restFrames(page)).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rl-plan")).toBeHidden();
  });
});

test.describe("Raking Light: the alcove post and the incense clock", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "raking", "raking only");
  });

  const restFrames = (page: Page) =>
    page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let n = 0;
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            n++;
            return raf(cb);
          };
          setTimeout(() => resolve(n), 1000);
        })
    );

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

  test("the post reads a ring by key, press and finger", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/about");
    const post = page.getByRole("slider", { name: "Year on the post" });
    const max = Number(await post.getAttribute("aria-valuemax"));
    const year = new Date().getFullYear();
    // It rests on this year, under the bark.
    await expect(post).toHaveAttribute("aria-valuenow", String(max));
    await expect(post).toHaveAttribute(
      "aria-valuetext",
      new RegExp(`^${year}, ring`)
    );
    const shown = page.locator(".rl-post-read[data-at]");
    await expect(shown).toHaveCount(1);
    await post.scrollIntoViewIfNeeded();
    const box = await post.boundingBox();
    if (!box) throw new Error("no post");
    if (!isMobile) {
      await post.focus();
      await page.keyboard.press("Home");
      await expect(post).toHaveAttribute("aria-valuenow", "0");
      await expect(shown).toContainText("Completed the Matriculation");
      await page.keyboard.press("ArrowRight");
      await expect(post).toHaveAttribute("aria-valuenow", "1");
      await page.keyboard.press("End");
      await expect(post).toHaveAttribute("aria-valuenow", String(max));
      // A press near the heart reads an early ring; a drag out to the bark, this year.
      const cx = box.x + box.width / 2;
      const cy = box.y + box.height / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      expect(Number(await post.getAttribute("aria-valuenow"))).toBeLessThan(2);
      await page.mouse.move(box.x + box.width - 2, cy, { steps: 6 });
      await expect(post).toHaveAttribute("aria-valuenow", String(max));
      // Released off the page: the press ends, and moving reads nothing more.
      await page.mouse.move(box.x + box.width - 2, 1, { steps: 2 });
      await page.mouse.up();
      await page.mouse.move(cx, cy, { steps: 4 });
      await expect(post).toHaveAttribute("aria-valuenow", String(max));
      expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
        ""
      );
    } else {
      // An upright swipe scrolls and leaves the ring; a tap reads one.
      const cdp = await page.context().newCDPSession(page);
      const send = (
        type: "touchStart" | "touchMove" | "touchEnd",
        points: { x: number; y: number }[]
      ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
      const x = box.x + box.width / 2;
      const y = box.y + box.height * 0.6;
      const scrolled = await page.evaluate(() => scrollY);
      await send("touchStart", [{ x, y }]);
      for (let i = 1; i <= 8; i++)
        await send("touchMove", [{ x: x + 1, y: y - i * 14 }]);
      await send("touchEnd", []);
      await page.waitForTimeout(400);
      await expect(post).toHaveAttribute("aria-valuenow", String(max));
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
      await post.scrollIntoViewIfNeeded();
      const again = await post.boundingBox();
      if (!again) throw new Error("no post");
      await page.touchscreen.tap(
        again.x + again.width / 2,
        again.y + again.height / 2
      );
      await expect(post).not.toHaveAttribute("aria-valuenow", String(max));
      await cdp.detach();
    }
    expect(await shift(page)).toBeLessThanOrEqual(0.001);
    await page.waitForTimeout(600);
    expect(await restFrames(page)).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rl-post")).toBeHidden();
  });

  test("the ember burns along the diary and rests at the present", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/now");
    const ember = page.getByRole("slider", {
      name: "The ember on the incense trail",
    });
    const max = Number(await ember.getAttribute("aria-valuemax"));
    await expect(ember).toHaveAttribute("aria-valuenow", String(max));
    await expect(ember).toHaveAttribute("aria-valuetext", /^Now, /);
    const shown = page.locator(".rl-incense-read[data-at]");
    await expect(shown).toContainText("in hand");
    await ember.scrollIntoViewIfNeeded();
    const box = await ember.boundingBox();
    if (!box) throw new Error("no incense box");
    if (!isMobile) {
      await ember.focus();
      await page.keyboard.press("Home");
      await expect(ember).toHaveAttribute("aria-valuenow", "0");
      await expect(shown).toContainText("Started a B.Tech");
      // A month-only entry is read by its month, with no day made up.
      await expect(ember).toHaveAttribute("aria-valuetext", /^Aug 2020, /);
      await page.keyboard.press("ArrowRight");
      await expect(ember).toHaveAttribute("aria-valuenow", "1");
      await page.keyboard.press("End");
      await expect(ember).toHaveAttribute("aria-valuenow", String(max));
      // A press at the trail's start reads the first entry; a drag along the
      // first run burns on, and a release off the page ends it.
      const x0 = box.x + box.width * (60 / 640);
      const y0 = box.y + box.height * (66 / 260);
      await page.mouse.move(x0, y0);
      await page.mouse.down();
      await expect(ember).toHaveAttribute("aria-valuenow", "0");
      await page.mouse.move(box.x + box.width * 0.8, y0, { steps: 8 });
      const held = await ember.getAttribute("aria-valuenow");
      await page.mouse.move(box.x + box.width * 0.8, 1, { steps: 2 });
      await page.mouse.up();
      await page.mouse.move(box.x + box.width * 0.2, box.y + box.height * 0.9, {
        steps: 4,
      });
      await expect(ember).toHaveAttribute("aria-valuenow", held ?? "");
      expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
        ""
      );
    } else {
      const cdp = await page.context().newCDPSession(page);
      const send = (
        type: "touchStart" | "touchMove" | "touchEnd",
        points: { x: number; y: number }[]
      ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
      const x = box.x + box.width / 2;
      const y = box.y + box.height * 0.5;
      const scrolled = await page.evaluate(() => scrollY);
      await send("touchStart", [{ x, y }]);
      for (let i = 1; i <= 8; i++)
        await send("touchMove", [{ x: x + 1, y: y - i * 14 }]);
      await send("touchEnd", []);
      await page.waitForTimeout(400);
      await expect(ember).toHaveAttribute("aria-valuenow", String(max));
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
      // A sideways draw along the first run carries the ember back to the start.
      await ember.scrollIntoViewIfNeeded();
      const again = await ember.boundingBox();
      if (!again) throw new Error("no incense box");
      const ry = again.y + again.height * (84 / 560);
      const rx = again.x + again.width * 0.5;
      await send("touchStart", [{ x: rx, y: ry }]);
      for (let i = 1; i <= 8; i++)
        await send("touchMove", [{ x: rx - i * 18, y: ry + 1 }]);
      await send("touchEnd", []);
      await expect(ember).toHaveAttribute("aria-valuenow", "0");
      await cdp.detach();
    }
    expect(await shift(page)).toBeLessThanOrEqual(0.001);
    await page.waitForTimeout(600);
    expect(await restFrames(page)).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rl-incense")).toBeHidden();
    await expect(page.locator(".rl-diary")).toBeVisible();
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

  test("Ask prints on one sheet and Now without its year links", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/ask");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("#start")).toBeHidden();
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    await page.emulateMedia({ media: "screen" });
    await gotoSettled(page, "/now");
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("navigation", { name: "Years", includeHidden: true })
    ).toBeHidden();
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
