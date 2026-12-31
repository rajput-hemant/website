import { expect, test, type Page } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The rack is the shared ProjectList itself: every plate is a link in the
// tab order, and a focused plate comes forward and sharp.
editionContract("lens", { listSelector: "[data-project-list]" });

// Lens's own pieces: the turret, the rack, the rail, the trace, the rings,
// the empty rack and the fallbacks. Each runs on both lens projects.
test.describe("lens showcase", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "lens",
      `runs on the lens projects (mobile: ${isMobile})`
    );
  });

  test("the turret puts the current page in the beam and turns to the next", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/work");
    const nav = page.getByRole("navigation", { name: "Pages" });
    await expect(nav.locator("[aria-current=page]")).toHaveText(/Experience/);
    // In the beam and two either side on a wide header (one on a phone),
    // plus the knurled ends.
    await expect(nav.locator(".turret-ring a")).toHaveCount(isMobile ? 3 : 5);
    const all = page.getByRole("navigation", { name: "All pages" });
    for (const href of [
      "/",
      "/projects",
      "/work",
      "/lab",
      "/about",
      "/now",
      "/ask",
      "/resume",
    ]) {
      await expect(all.locator(`a[href="${href}"]`)).toHaveCount(1);
    }
    await nav.getByRole("link", { name: "Next objective: Lab" }).click();
    await expect(page).toHaveURL(/\/lab$/);
    await expect(nav.locator("[aria-current=page]")).toHaveText(/Lab/);
  });

  test("tabbing through the turret brings the next objective round", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a keyboard path");
    await gotoSettled(page, "/");
    const nav = page.getByRole("navigation", { name: "Pages" });
    await nav.locator('.turret-ring a[href="/projects"]').focus();
    await page.keyboard.press("Tab");
    await expect(nav.locator('.turret-ring a[href="/work"]')).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(nav.locator('.turret-ring a[href="/lab"]')).toBeFocused();
  });

  test("with motion off a click on an objective lands on its page", async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    const nav = page.getByRole("navigation", { name: "Pages" });
    // Off centre, so a swing on the press would move it out from under
    // the pointer. A phone shows one either side; a wide header two.
    const href = isMobile ? "/projects" : "/work";
    await nav.locator(`.turret-ring a[href="${href}"]`).click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(nav.locator("[aria-current=page]")).toHaveAttribute(
      "href",
      href
    );
  });

  test("a 404 puts no page in the beam and shows the empty rack", async ({
    page,
  }) => {
    await page.goto("/no-plate-here");
    await expect(
      page.getByRole("heading", { level: 1, name: /focal point/ })
    ).toBeVisible();
    await expect(
      page.getByRole("navigation", { name: "Pages" }).locator("[aria-current]")
    ).toHaveCount(0);
    await expect(page.locator(".rack-empty")).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Pages on the bench" })
        .getByRole("link")
    ).toHaveCount(8);
  });

  test("scrolling pulls focus from plate to plate", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const plates = page.locator(".rack-plate");
    /** A plate's blur radius in px. */
    const blur = (i: number) =>
      plates
        .nth(i)
        .evaluate((el) =>
          Number(
            /blur\(([\d.]+)px\)/.exec(getComputedStyle(el).filter)?.[1] ?? -1
          )
        );
    await expect.poll(() => blur(0)).toBeLessThan(0.5);
    expect(await blur(2)).toBeGreaterThan(2);
    await page
      .locator(".rack-stop")
      .nth(2)
      .evaluate((el) => {
        scrollTo({ top: el.getBoundingClientRect().top + scrollY });
      });
    await expect.poll(() => blur(2)).toBeLessThan(0.5);
    expect(await blur(0)).toBeGreaterThan(2);
  });

  test("a plate focused by keyboard is sharp and comes forward", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a keyboard path");
    await gotoSettled(page, "/projects");
    const link = page.locator("[data-project-link]").nth(4);
    await link.focus();
    const plate = page.locator(".rack-plate").nth(4);
    await expect
      .poll(() => plate.evaluate((el) => getComputedStyle(el).filter))
      .toMatch(/^blur\(0(\.0\d*)?px\)$/);
    await expect(link).toBeInViewport();
  });

  test("with reduced motion the rack is a still column of plates", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects");
    const filters = await page
      .locator(".rack-plate")
      .evaluateAll((els) => els.map((el) => getComputedStyle(el).filter));
    expect(filters.every((f) => f === "none")).toBe(true);
    await expect(page.locator(".rack-scale")).toBeHidden();
  });

  test("elements on the rail bring their parts into the beam", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const elements = page.getByRole("group", { name: /The bench/ });
    const boxes = elements.getByRole("checkbox");
    const panels = page.locator(".rail-panel");
    await expect(boxes.nth(0)).toBeChecked();
    await expect(boxes.nth(1)).toBeChecked();
    await expect(panels.nth(0)).toBeVisible();
    await expect(panels.nth(1)).toBeVisible();
    await expect(panels.nth(2)).toBeHidden();
    if (!isMobile) {
      // Two in the beam are read side by side.
      const a = await panels.nth(0).boundingBox();
      const b = await panels.nth(1).boundingBox();
      expect(a && b && Math.abs(a.y - b.y) < 2 && b.x > a.x).toBe(true);
    }
    await boxes.nth(2).check({ force: true });
    await expect(panels.nth(2)).toBeVisible();
    await expect(panels.nth(2)).toContainText("Next.js");
    await boxes.nth(0).uncheck({ force: true });
    await expect(panels.nth(0)).toBeHidden();
  });

  test("sliding an element along the bench moves the focus, and says where", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    // The slide is the deferred layer's: keys pressed before it binds are lost.
    await page.locator("[data-rail-bound]").waitFor({ state: "attached" });
    const readout = page.locator("[data-rail-readout]");
    const before = await readout.textContent();
    expect(before).toMatch(/focus/i);
    const ray = page.locator("[data-rail-ray]").first();
    const path = await ray.getAttribute("d");
    const second = page
      .getByRole("group", { name: /The bench/ })
      .getByRole("checkbox")
      .nth(1);
    await second.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowLeft");
    await expect(readout).toHaveText(
      /Focus \d+ mm (short of|past) the image plane/
    );
    await expect(readout).not.toHaveText(before ?? "");
    expect(await ray.getAttribute("d")).not.toBe(path);
    // Sliding is not toggling: the element is still in the beam.
    await expect(second).toBeChecked();
  });

  test("a project prints every part, without the rail", async ({ page }) => {
    await gotoSettled(page, "/projects/infinitunes");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rail-bench")).toBeHidden();
    for (const panel of await page.locator(".rail-panel").all()) {
      await expect(panel).toBeVisible();
    }
  });

  test("the field and a decentred element re-trace the beam", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const trace = page.locator(".trace");
    await expect(
      trace.getByText("Comes to focus today, on the axis")
    ).toBeVisible();
    const before = await trace.locator(".trace-ray").first().getAttribute("d");
    const field = trace.getByRole("slider", { name: /^Field/ });
    await field.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(trace.locator("output")).toHaveText("+1.0°");
    // A tilted beam still focuses today, but off the axis: the readout says so.
    await expect(
      trace.getByText(/Comes to focus today, [\d.]+ (above|below) the axis/)
    ).toBeVisible();
    expect(
      await trace.locator(".trace-ray").first().getAttribute("d")
    ).not.toBe(before);
    const element = trace.getByRole("slider", { name: /Decentre element 01/ });
    await element.focus();
    await page.keyboard.press("ArrowUp");
    await expect(element).toHaveAttribute("aria-valuetext", /up/);
    await trace.getByRole("button", { name: "Realign" }).click();
    await expect(
      trace.getByText("Comes to focus today, on the axis")
    ).toBeVisible();
  });

  test("a focus ring turns to the next tool", async ({ page }) => {
    await gotoSettled(page, "/about");
    const ring = page.getByRole("slider", { name: "Turn the Frontend ring" });
    await expect(ring).toHaveAttribute("aria-valuetext", "HTML");
    await ring.focus();
    await page.keyboard.press("ArrowRight");
    await expect(ring).toHaveAttribute("aria-valuetext", "CSS");
    await expect(
      page.locator(".ring-item[data-read]", { hasText: "CSS" })
    ).toHaveCount(1);
  });

  test("without WebGL every page keeps its drawn lens and its content", async ({
    page,
  }) => {
    // No WebGL at all: every request for a webgl context answers null.
    await page.addInitScript({
      content: `{
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
          return String(type).startsWith("webgl") ? null : original.call(this, type, ...rest);
        };
      }`,
    });
    for (const path of ["/", "/projects/infinitunes"]) {
      await gotoSettled(page, path);
      await page.waitForTimeout(1_500);
      await expect(page.locator("[data-scene-live]")).toHaveCount(0);
      await expect(page.locator("[data-scene-poster]").first()).toBeVisible();
      await expect(page.locator("h1")).toBeVisible();
    }
    await gotoSettled(page, "/projects");
    await expect(page.locator("[data-project-link]")).toHaveCount(9);
  });
  test("every title and address sits whole inside its glass, clear of the rim", async ({
    page,
  }) => {
    for (const path of [
      "/",
      "/projects/rajputhemant-me",
      "/projects/jiosaavn-api-rs",
      "/projects/infinitunes",
      "/projects/lipi",
    ]) {
      await gotoSettled(page, path);
      await page.evaluate(() => document.fonts.ready);
      // The drawn loupe magnifies evenly over the live glass's clear
      // aperture at rest (its `data-clear` outline); the title, magnified
      // as the glass magnifies it, must sit inside it. (Across the rim the
      // warp eases the plate down to its own size.)
      const misses = await page.evaluate(() => {
        const bench = document.querySelector<HTMLElement>(".bench");
        const loupe = bench?.querySelector<HTMLElement>(".loupe-warp");
        const copy = loupe?.querySelector<HTMLElement>(".loupe-copy");
        if (!bench || !loupe || !copy) return ["no bench"];
        const box = loupe.getBoundingClientRect();
        const cx = box.left + box.width / 2;
        const cy = box.top + box.height / 2;
        const clear = 1;
        const polygon = (loupe.dataset.clear?.match(/[-\d.]+%/g) ?? []).map(
          (v) => parseFloat(v) / 100
        );
        const points: [number, number][] = [];
        for (let i = 0; i + 1 < polygon.length; i += 2) {
          const x = box.left + (polygon[i] ?? 0) * box.width;
          const y = box.top + (polygon[i + 1] ?? 0) * box.height;
          points.push([cx + (x - cx) * clear, cy + (y - cy) * clear]);
        }
        const inside = (x: number, y: number) => {
          let hit = false;
          for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
            const [xi, yi] = points[i] ?? [0, 0];
            const [xj, yj] = points[j] ?? [0, 0];
            if (
              yi > y !== yj > y &&
              x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
            )
              hit = !hit;
          }
          return hit;
        };
        const out: string[] = [];
        const range = document.createRange();
        // The magnified copy in the loupe is the plate as the glass shows
        // it: its title and its engraved addresses.
        for (const line of copy.querySelectorAll(
          ".plate-line, .plate-address"
        )) {
          range.selectNodeContents(line);
          const r = range.getBoundingClientRect();
          // Not set on this bench (a phone hides the addresses).
          if (r.width < 1 || r.height < 1) continue;
          const corners: [number, number][] = [
            [r.left, r.top],
            [r.right, r.top],
            [r.left, r.bottom],
            [r.right, r.bottom],
          ];
          for (const [x, y] of corners) {
            if (!inside(x, y)) out.push(`${line.textContent} at ${x},${y}`);
          }
        }
        if (points.length < 3) out.push("no outline");
        return out;
      });
      expect(misses, path).toEqual([]);
    }
  });

  test("a touch drag on the bench leaves the next tap working", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a touch path");
    await gotoSettled(page, "/projects/infinitunes");
    const bench = page.getByRole("group", { name: /The bench/ });
    const boxes = bench.getByRole("checkbox");
    const glasses = page.locator(".rail-element .rail-glass");
    await glasses.nth(0).scrollIntoViewIfNeeded();
    // Let any scroll the page is still making come to rest.
    await page.waitForTimeout(500);
    const from = await glasses.nth(0).boundingBox();
    if (!from) throw new Error("no glass");
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      x: number,
      y: number
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    const x = from.x + from.width / 2;
    const y = from.y + from.height / 2;
    // Slide the first element sideways by touch: a drag, followed by no click.
    await touch("touchStart", x, y);
    for (let i = 1; i <= 6; i++) await touch("touchMove", x + i * 8, y);
    await touch("touchEnd", x + 48, y);
    await expect(boxes.nth(0)).toBeChecked();
    // The very next tap on another element toggles it.
    const before = await boxes.nth(2).isChecked();
    await glasses.nth(2).scrollIntoViewIfNeeded();
    await page.waitForTimeout(300);
    const target = await glasses.nth(2).boundingBox();
    if (!target) throw new Error("no glass");
    await page.touchscreen.tap(
      target.x + target.width / 2,
      target.y + target.height / 2
    );
    await expect(boxes.nth(2)).toBeChecked({ checked: !before });
  });

  test("a press released off the turret ends: no turning on hover after", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse path");
    await gotoSettled(page, "/work");
    const turret = page.locator("[data-turret]");
    const ring = page.locator(".turret-ring");
    const box = await turret.boundingBox();
    if (!box) throw new Error("no turret");
    const turn = () =>
      ring.evaluate((el) => getComputedStyle(el).getPropertyValue("--turn"));
    const before = await turn();
    const x = box.x + box.width / 2;
    // Press, leave straight down before any sideways move, release off it.
    await page.mouse.move(x, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(x + 1, box.y + box.height + 80, { steps: 6 });
    await page.mouse.up();
    // Hover across it with no button held: nothing turns.
    await page.mouse.move(x - 120, box.y + box.height / 2);
    await page.mouse.move(x + 120, box.y + box.height / 2, { steps: 10 });
    await expect(turret).not.toHaveAttribute("data-dragging");
    expect(await turn()).toBe(before);
    // The next click goes where it says.
    const nav = page.getByRole("navigation", { name: "Pages" });
    await nav.locator('.turret-ring a[href="/lab"]').click();
    await expect(page).toHaveURL(/\/lab$/);
  });

  test("with 3D off the slide tray still swaps the drawn plate", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a pointer path");
    await page.addInitScript(() => {
      localStorage.setItem(
        "hr.ln.prefs",
        JSON.stringify({ version: 1, scene: "off" })
      );
    });
    await gotoSettled(page, "/");
    await page.waitForTimeout(1_000);
    await expect(page.locator("[data-scene-live]")).toHaveCount(0);
    const poster = page.locator("[data-scene-poster]");
    const plate = page.locator("[data-lens-plate]");
    await expect(poster).toHaveAttribute("data-poster-plate", "page:index");
    const slides = page.locator(".tray .slide");
    for (const i of [0, 2, 0]) {
      const slide = slides.nth(i);
      const id = await slide.getAttribute("data-scene-item");
      if (!id) throw new Error("no slide id");
      const name = (await slide.locator(".slide-name").textContent()) ?? "";
      await slide.hover();
      await expect(poster).toHaveAttribute("data-poster-plate", id);
      await expect(plate).toHaveAttribute("data-plate-id", id);
      await expect(poster.locator(".loupe-warp .loupe-copy")).toContainText(
        name.replace(/\s+/g, "")
      );
    }
    // Off the tray the index plate comes back.
    await page.mouse.move(10, 300);
    await expect(poster).toHaveAttribute("data-poster-plate", "page:index");
    // Keyboard focus swaps it too.
    await slides.nth(1).focus();
    await expect(poster).toHaveAttribute(
      "data-poster-plate",
      (await slides.nth(1).getAttribute("data-scene-item")) ?? ""
    );
  });

  test("a phone is told to tap a slide, and its controls are finger sized", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a touch path");
    await gotoSettled(page, "/");
    await expect(page.getByText("tap one to open its plate")).toBeVisible();
    await expect(page.getByText("point at one to see it")).toBeHidden();
    await gotoSettled(page, "/about");
    const field = page.locator(".trace-field input");
    const box = await field.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    await gotoSettled(page, "/lab");
    // The empty slots close up into one short block.
    const slots = page.locator(".slide-slots-row");
    const height = (await slots.boundingBox())?.height ?? 0;
    expect(height).toBeLessThan(260);
    await gotoSettled(page, "/work");
    await expect(page.locator(".lens-data-hint")).toBeVisible();
  });

  test("a project shows its spectrum, one line per tool in its stack", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const figure = page.locator("figure", { hasText: "one line per tool" });
    await expect(figure).toBeVisible();
    // Infinitunes lists eight tools.
    await expect(figure.locator(".spectrum-line")).toHaveCount(8);
    await expect(page.locator("[data-lens-plate] .plate-emission")).toHaveCount(
      8
    );
    // A phone keys the names under the strip; a wide screen hangs them.
    const key = figure.locator(".spectrum-key li");
    if (isMobile) await expect(key).toHaveCount(8);
    else await expect(figure.locator(".spectrum-key")).toBeHidden();
    await gotoSettled(page, "/projects");
    await expect(page.locator(".rack-spectrum")).toHaveCount(9);
  });

  test("the glass can be picked up and slid over the plate, then goes home", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a pointer and keyboard path");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects/lipi");
    const bench = page.locator(".bench");
    await bench.scrollIntoViewIfNeeded();
    // The plate engraves where the work lives.
    await expect(
      page.locator("[data-lens-plate] .plate-address").first()
    ).toBeVisible();
    const field = await page
      .locator("[data-lens-plate] .plate-matter")
      .boundingBox();
    if (!field) throw new Error("no field");
    const cx = field.x + field.width / 2;
    const cy = field.y + field.height / 2;
    const offset = () =>
      bench.evaluate((el) => [
        el.style.getPropertyValue("--dx"),
        "held" in el.dataset,
      ]);
    for (const round of [0, 1]) {
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 120 + round * 20, cy, { steps: 6 });
      expect(await offset()).toEqual([`${120 + round * 20}.0px`, true]);
      await page.mouse.up();
      expect(await offset()).toEqual(["0.0px", false]);
    }
    // A release lost off the window ends the press: hover moves nothing.
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 40, cy, { steps: 3 });
    await page.evaluate(() =>
      window.dispatchEvent(
        new PointerEvent("pointermove", {
          pointerId: 1,
          pointerType: "mouse",
          isPrimary: true,
          buttons: 0,
        })
      )
    );
    expect(await offset()).toEqual(["0.0px", false]);
    await page.mouse.move(cx + 120, cy, { steps: 3 });
    expect(await offset()).toEqual(["0.0px", false]);
    await page.mouse.up();
    // A press off the glass is not a grab.
    await page.mouse.move(field.x - 40, field.y + 10);
    await page.mouse.down();
    await page.mouse.move(field.x + 80, field.y + 10, { steps: 3 });
    expect((await offset())[1]).toBe(false);
    await page.mouse.up();
    // The keyboard: arrows slide it, Escape sets it home.
    const grip = page.getByRole("button", { name: /The glass/ });
    await grip.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    expect(Number.parseFloat(String((await offset())[0]))).toBeGreaterThan(0);
    await page.keyboard.press("Escape");
    // Set down, the bench is no longer held even while the grip has focus.
    expect(await offset()).toEqual(["0.0px", false]);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    expect(await offset()).toEqual(["0.0px", false]);
    await page.keyboard.press("ArrowLeft");
    await grip.blur();
    expect(await offset()).toEqual(["0.0px", false]);
  });

  test("the first slide pointed at swaps the plate and the drawn glass together", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a pointer path");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const slide = page.locator(".tray .slide").nth(1);
    const id = (await slide.getAttribute("data-scene-item")) ?? "";
    await slide.hover();
    const pair = () =>
      page.evaluate(() => [
        document.querySelector<HTMLElement>("[data-lens-plate]")?.dataset
          .plateId,
        document.querySelector<HTMLElement>("[data-scene-poster]")?.dataset
          .posterPlate,
      ]);
    for (let i = 0; i < 10; i++) {
      const [plate, poster] = await pair();
      expect(plate).toBe(poster);
      await page.waitForTimeout(30);
    }
    await expect(page.locator("[data-lens-plate]")).toHaveAttribute(
      "data-plate-id",
      id
    );
  });
});

// The spectroscope on Now and the trial frame on the resume.
test.describe("lens instruments", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "lens", "lens only");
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

  test("the spectroscope reads the present, then steps line to line", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const cross = page.getByRole("slider", { name: "Move the crosshair" });
    const reading = page.locator(".scope-reading");
    await expect(cross).toHaveAttribute("aria-valuetext", /the present/);
    await expect(reading).toContainText("The present");
    // Three lines in the triplet, one for each thing in focus.
    await expect(page.locator(".scope-line.is-now")).toHaveCount(
      await page.locator("#focus-heading + ol > li").count()
    );
    await cross.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(cross).not.toHaveAttribute("aria-valuetext", /the present/);
    await expect(reading).toContainText("In the log");
    await page.keyboard.press("Home");
    const first = await cross.getAttribute("aria-valuetext");
    await page.keyboard.press("ArrowLeft");
    await expect(cross).toHaveAttribute("aria-valuetext", first ?? "");
    await page.keyboard.press("End");
    await expect(cross).toHaveAttribute("aria-valuetext", /the present/);
    expect(await framesAtRest(page)).toBe(0);
  });

  test("a press on the band reads the line under it", async ({ page }) => {
    await gotoSettled(page, "/now");
    const band = page.locator(".scope-band");
    await band.scrollIntoViewIfNeeded();
    const box = await band.boundingBox();
    if (!box) throw new Error("no band");
    await page.mouse.click(box.x + box.width * 0.06, box.y + box.height / 2);
    await expect(
      page.getByRole("slider", { name: "Move the crosshair" })
    ).not.toHaveAttribute("aria-valuetext", /the present/);
    expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
      ""
    );
  });

  test("a mouse drags the crosshair, and a release off the page ends the drag", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse only");
    await gotoSettled(page, "/now");
    const cross = page.getByRole("slider", { name: "Move the crosshair" });
    const band = page.locator(".scope-band");
    await band.scrollIntoViewIfNeeded();
    const box = await band.boundingBox();
    if (!box) throw new Error("no band");
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.1, y);
    await page.mouse.down();
    const first = await cross.inputValue();
    await page.mouse.move(box.x + box.width * 0.5, y, { steps: 4 });
    const held = await cross.inputValue();
    expect(Number(held)).toBeGreaterThan(Number(first));
    await page.mouse.move(box.x + box.width * 0.5, 1, { steps: 3 });
    await page.mouse.up();
    await page.mouse.move(box.x + box.width * 0.9, y, { steps: 4 });
    await expect(cross).toHaveValue(held);
  });

  test("a sideways drag of a finger moves the crosshair", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "Touch only");
    await gotoSettled(page, "/now");
    const cross = page.getByRole("slider", { name: "Move the crosshair" });
    const band = page.locator(".scope-band");
    await band.scrollIntoViewIfNeeded();
    const box = await band.boundingBox();
    if (!box) throw new Error("no band");
    const before = await cross.inputValue();
    const cdp = await page.context().newCDPSession(page);
    const y = box.y + box.height / 2;
    const x0 = box.x + box.width * 0.85;
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    await touch("touchStart", [{ x: x0, y }]);
    for (let i = 1; i <= 8; i++)
      await touch("touchMove", [{ x: x0 - i * 20, y: y + 1 }]);
    await touch("touchEnd", []);
    await expect(cross).not.toHaveValue(before);
  });

  test("a vertical swipe over the band scrolls and leaves the crosshair", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "Touch only");
    await gotoSettled(page, "/now");
    const cross = page.getByRole("slider", { name: "Move the crosshair" });
    const band = page.locator(".scope-band");
    await band.scrollIntoViewIfNeeded();
    const box = await band.boundingBox();
    if (!box) throw new Error("no band");
    const before = await cross.inputValue();
    const scrolled = await page.evaluate(() => scrollY);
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
    await page.waitForTimeout(400);
    expect(await cross.inputValue()).toBe(before);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
  });

  test("a trial lens put in the frame brings its group into focus", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const chart = page.locator(".trial-chart");
    const lenses = page.locator(".trial-lens");
    expect(await lenses.count()).toBeGreaterThan(1);
    await expect(page.getByRole("radio").first()).toBeChecked();
    const second = lenses.nth(1);
    const title = (await second.locator("span.block").innerText()).trim();
    const tall = () =>
      page
        .locator(".trial")
        .evaluate((el) => el.getBoundingClientRect().height);
    const before = await tall();
    await second.click();
    expect(await tall()).toBe(before);
    await expect(chart).toContainText(title);
    await expect(page.locator(".trial-cell")).toContainText(/^\+\d+$/);
    // Arrows walk the case as one stop.
    await page.getByRole("radio").nth(1).focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("radio").nth(2)).toBeChecked();
    expect(await framesAtRest(page)).toBe(0);
  });

  test("with motion off the chart is sharp at once", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/resume");
    await page.locator(".trial-lens").nth(1).click();
    const filter = await page
      .locator(".trial-chart")
      .evaluate((el) => getComputedStyle(el).filter);
    expect(filter).toBe("none");
  });

  test("the resume prints on one page at 8pt or more, without the frame", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".trial")).toBeHidden();
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    const min = await page.locator(".data-sheet").evaluate((sheet) => {
      let least = Infinity;
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        least = Math.min(least, parseFloat(getComputedStyle(el).fontSize));
      }
      return least;
    });
    expect(min).toBeGreaterThanOrEqual(10.6);
  });

  test("Projects loads at the top of the page, the header whole", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    // Long enough for a scroll snap to have moved the page.
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test("Work prints its roles across the sheets, not one to a sheet", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/work");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages.length).toBeLessThanOrEqual(4);
  });

  test("one warp is served to a bench, and its carried twin built on pick-up", async ({
    page,
    isMobile,
    baseURL,
  }) => {
    test.skip(isMobile, "a keyboard path");
    const response = await page.request.get(`${baseURL}/f/lens`);
    const markup = await response.text();
    expect(markup.match(/<filter /g)).toHaveLength(1);
    await gotoSettled(page, "/");
    const carried = page.locator('.bench filter[id$="-carried"]');
    await expect(carried).toHaveCount(0);
    await page.locator(".glass-grip").focus();
    await page.keyboard.press("ArrowRight");
    await expect(carried).toHaveCount(1);
    await expect(page.locator(".bench")).toHaveAttribute("data-carried", "");
    await page.keyboard.press("Escape");
    await expect(page.locator(".bench")).not.toHaveAttribute("data-carried");
  });
});

test.describe("lens: what every page carries", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "lens", "Lens only");
  });

  test("the 404's warp is served without its profile and drawn on hydration", async ({
    page,
    isMobile,
    baseURL,
  }) => {
    test.skip(isMobile, "one check is enough");
    // Every page carries the 404's tree in its data, but not its profile
    // (the outline stamped as a path; the two small ramps stay).
    const about = await (
      await page.request.get(`${baseURL}/f/lens/about`)
    ).text();
    expect(about).toContain("%3ClinearGradient");
    expect(about).not.toContain("%3Cpath id=%22o%22");
    await page.goto("/no-plate-here");
    const profile = page.locator(".bench filter[data-warp] [data-profile]");
    await expect(profile).toHaveAttribute("href", /^data:image\/svg\+xml,/);
  });

  test("the loupe's box is square, so its bend is the same across and down", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const box = await page.locator(".loupe-warp").first().boundingBox();
    expect(box).not.toBeNull();
    expect(Math.abs((box?.width ?? 0) - (box?.height ?? 1))).toBeLessThan(1);
  });

  test("Projects is served in under 300 KB of HTML", async ({
    page,
    isMobile,
    baseURL,
  }) => {
    test.skip(isMobile, "one check is enough");
    const html = await (
      await page.request.get(`${baseURL}/f/lens/projects`)
    ).text();
    expect(html.length).toBeLessThan(300_000);
  });
});

test.describe("lens: the stage on Lab and the path of a note on Ask", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "lens", "lens only");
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

  /** Layout shift so far, from the buffered entries. */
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

  const touch = async (page: Page) => {
    const cdp = await page.context().newCDPSession(page);
    return (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  };

  test("the fine focus racks through the slide's planes", async ({ page }) => {
    await gotoSettled(page, "/lab");
    const focus = page.getByRole("slider", { name: "Fine focus" });
    await expect(focus).toHaveAttribute(
      "aria-valuetext",
      "50 µm: the specimen, in focus"
    );
    const reading = page.locator(".stage-reading");
    await focus.focus();
    await page.keyboard.press("PageUp");
    await expect(focus).toHaveValue("14");
    await expect(reading).toContainText("the label, in focus");
    await page.keyboard.press("PageDown");
    await page.keyboard.press("PageDown");
    await expect(focus).toHaveValue("86");
    await expect(reading).toContainText("Made with");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Home");
    await expect(focus).toHaveValue("0");
    await expect(reading).toContainText("Nothing is sharp at this depth");
    // The plane in focus is sharp; the others are blurred.
    await page.keyboard.press("End");
    await page.keyboard.press("PageUp");
    const blur = (cls: string) =>
      page
        .locator(`.stage-plane.${cls}`)
        .evaluate((el) => getComputedStyle(el).filter);
    await expect.poll(() => blur("is-underside")).toBe("blur(0px)");
    expect(await blur("is-label")).not.toBe("blur(0px)");
    await expect(
      reading.getByRole("link", { name: /^Run trial 01/ })
    ).toBeVisible();
    expect(await shift(page)).toBeLessThanOrEqual(0.001);
    expect(await framesAtRest(page)).toBe(0);
  });

  test("a mouse racks the focus, and a release off the page ends it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse only");
    await gotoSettled(page, "/lab");
    const focus = page.getByRole("slider", { name: "Fine focus" });
    await focus.scrollIntoViewIfNeeded();
    const box = await focus.boundingBox();
    if (!box) throw new Error("no slider");
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + 10, y);
    await page.mouse.down();
    await expect(focus).toHaveValue("0");
    await page.mouse.move(box.x + box.width * 0.3, y, { steps: 4 });
    const held = await focus.inputValue();
    expect(Number(held)).toBeGreaterThan(0);
    await page.mouse.move(box.x + box.width * 0.3, 1, { steps: 3 });
    await page.mouse.up();
    await page.mouse.move(box.x + box.width - 10, y, { steps: 4 });
    await expect(focus).toHaveValue(held);
    expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
      ""
    );
  });

  test("an upright swipe on the rack scrolls; a sideways one racks", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "Touch only");
    await gotoSettled(page, "/lab");
    const focus = page.getByRole("slider", { name: "Fine focus" });
    await focus.scrollIntoViewIfNeeded();
    const box = await focus.boundingBox();
    if (!box) throw new Error("no slider");
    const send = await touch(page);
    const x = box.x + box.width * 0.2;
    const y = box.y + box.height / 2;
    const scrolled = await page.evaluate(() => scrollY);
    await send("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++)
      await send("touchMove", [{ x: x + 1, y: y - i * 14 }]);
    await send("touchEnd", []);
    await page.waitForTimeout(400);
    await expect(focus).toHaveValue("50");
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);

    await focus.scrollIntoViewIfNeeded();
    const again = await focus.boundingBox();
    if (!again) throw new Error("no slider");
    const y0 = again.y + again.height / 2;
    const x0 = again.x + again.width * 0.5;
    await send("touchStart", [{ x: x0, y: y0 }]);
    for (let i = 1; i <= 8; i++)
      await send("touchMove", [{ x: x0 + i * 15, y: y0 + 1 }]);
    await send("touchEnd", []);
    await expect(focus).not.toHaveValue("50");
  });

  test("with motion off the planes change at once, and the stage never prints", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one check is enough");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/lab");
    expect(
      await page
        .locator(".stage-plane")
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration)
    ).toBe("0s");
    await page.emulateMedia({ media: "print", reducedMotion: "reduce" });
    await expect(page.locator("section.stage")).toBeHidden();
  });

  test("the path of a note: the stations, the drag and the notes", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/ask");
    const group = page.getByRole("group", {
      name: "Follow a note along the bench",
    });
    const radios = group.getByRole("radio");
    await expect(radios).toHaveCount(4);
    await expect(radios.first()).toBeChecked();
    const on = page.locator(".path-note-text.is-on");
    await expect(on).toContainText("Between 10 and 1000 characters");
    // The slip at the source reads the note being written above.
    await page.getByPlaceholder("Write your question…").click();
    await page.locator("#start textarea").fill("What got you into Rust?");
    await expect(on).toContainText("23 on the slip; ready to send.");
    await expect(page.locator("#start textarea")).toHaveValue(
      "What got you into Rust?"
    );
    // A tap on a station's name; then the keys, one stop.
    await page.locator("label.path-station").nth(2).click();
    await expect(radios.nth(2)).toBeChecked();
    await expect(on).toContainText(/answered/);
    await radios.nth(2).focus();
    await page.keyboard.press("End");
    await expect(radios.nth(3)).toBeChecked();
    await expect(on).toContainText(/in the open/);
    await page.keyboard.press("Home");
    await expect(radios.first()).toBeChecked();
    expect(await shift(page)).toBeLessThanOrEqual(0.001);

    const bench = page.locator(".path-bench");
    await bench.scrollIntoViewIfNeeded();
    const box = await bench.boundingBox();
    if (!box) throw new Error("no bench");
    const x = box.x + box.width * 0.125;
    const y = box.y + box.height * 0.45;
    if (!isMobile) {
      // A mouse carries the note two stations; released off the page it settles.
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + box.width * 0.5, y + 2, { steps: 6 });
      await page.mouse.move(x + box.width * 0.5, 1, { steps: 3 });
      await page.mouse.up();
      await expect(radios.nth(2)).toBeChecked();
      await page.mouse.move(x + box.width * 0.8, y, { steps: 4 });
      await expect(radios.nth(2)).toBeChecked();
    } else {
      const send = await touch(page);
      const scrolled = await page.evaluate(() => scrollY);
      await send("touchStart", [{ x, y }]);
      for (let i = 1; i <= 8; i++)
        await send("touchMove", [{ x: x + 1, y: y - i * 14 }]);
      await send("touchEnd", []);
      await page.waitForTimeout(400);
      await expect(radios.first()).toBeChecked();
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);
      await bench.scrollIntoViewIfNeeded();
      const again = await bench.boundingBox();
      if (!again) throw new Error("no bench");
      const x0 = again.x + again.width * 0.125;
      const y0 = again.y + again.height * 0.45;
      await send("touchStart", [{ x: x0, y: y0 }]);
      for (let i = 1; i <= 8; i++)
        await send("touchMove", [
          { x: x0 + (i * again.width * 0.25) / 8, y: y0 + 1 },
        ]);
      await send("touchEnd", []);
      await expect(radios.nth(1)).toBeChecked();
    }
    expect(await framesAtRest(page)).toBe(0);
    // On paper the four notes print as a list.
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".path-bench")).toBeHidden();
    await expect(page.locator(".path-note-text")).toHaveCount(4);
    for (const note of await page.locator(".path-note-text").all())
      await expect(note).toBeVisible();
  });
});

test.describe("lens: the iris on Experience", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "lens", "lens only");
  });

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

  const inBeam = (page: Page) => page.locator(".iris-roles > li[data-in]");

  test("the aperture steps a role at a time, and the table stays", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    // The table is still the record, for every reader.
    await expect(
      page.getByRole("region", { name: "Lens data" }).locator("tbody tr")
    ).toHaveCount(await page.locator(".iris-roles > li").count());
    const range = page.getByRole("slider", { name: "Aperture" });
    const n = await page.locator(".iris-roles > li").count();
    // Wide open at first: the whole path in the beam.
    await expect(range).toHaveValue(String(n - 1));
    await expect(inBeam(page)).toHaveCount(n);
    await range.focus();
    await page.keyboard.press("Home");
    await expect(range).toHaveValue("0");
    await expect(inBeam(page)).toHaveCount(1);
    await expect(range).toHaveAttribute(
      "aria-valuetext",
      /^Stop 1 of \d+, stopped down: /
    );
    await page.keyboard.press("ArrowRight");
    await expect(inBeam(page)).toHaveCount(2);
    await expect(page.locator(".iris-reading")).toContainText(
      `2 of ${n} roles in the beam`
    );
    await page.keyboard.press("End");
    await expect(inBeam(page)).toHaveCount(n);
    expect(await shift(page)).toBeLessThanOrEqual(0.001);
    expect(await framesAtRest(page)).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("section.iris")).toBeHidden();
    await expect(page.locator(".lens-data table")).toBeVisible();
  });

  test("a mouse turns the ring, a press opens to a ring, and a release off the page ends it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse only");
    await gotoSettled(page, "/work");
    const range = page.getByRole("slider", { name: "Aperture" });
    const scope = page.locator(".iris-scope");
    await scope.scrollIntoViewIfNeeded();
    const box = await scope.boundingBox();
    if (!box) throw new Error("no iris");
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    // A press at the centre opens the iris just to the newest role.
    await page.mouse.click(cx, cy);
    await expect(range).toHaveValue("0");
    // Drag right: the ring turns and the iris opens.
    await page.mouse.move(cx, cy + box.height * 0.3);
    await page.mouse.down();
    await page.mouse.move(cx + box.width * 0.45, cy + box.height * 0.3, {
      steps: 10,
    });
    await expect(scope).toHaveAttribute("data-drag", "");
    // Released off the page: the press ends and settles on a whole stop.
    await page.mouse.move(cx + box.width * 0.45, 1, { steps: 3 });
    await page.mouse.up();
    await expect(scope).not.toHaveAttribute("data-drag", "");
    const held = await range.inputValue();
    expect(Number(held)).toBeGreaterThan(0);
    await page.mouse.move(cx - box.width * 0.4, cy, { steps: 4 });
    await expect(range).toHaveValue(held);
    expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
      ""
    );
  });

  test("an upright swipe on the iris scrolls; a sideways one turns it", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "Touch only");
    await gotoSettled(page, "/work");
    const range = page.getByRole("slider", { name: "Aperture" });
    const scope = page.locator(".iris-scope");
    await scope.scrollIntoViewIfNeeded();
    const box = await scope.boundingBox();
    if (!box) throw new Error("no iris");
    const start = await range.inputValue();
    const cdp = await page.context().newCDPSession(page);
    const send = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
    const x = box.x + box.width / 2;
    const y = box.y + box.height * 0.7;
    const scrolled = await page.evaluate(() => scrollY);
    await send("touchStart", [{ x, y }]);
    for (let i = 1; i <= 8; i++)
      await send("touchMove", [{ x: x + 1, y: y - i * 14 }]);
    await send("touchEnd", []);
    await page.waitForTimeout(400);
    await expect(range).toHaveValue(start);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(scrolled);

    await scope.scrollIntoViewIfNeeded();
    const again = await scope.boundingBox();
    if (!again) throw new Error("no iris");
    const x0 = again.x + again.width * 0.8;
    const y0 = again.y + again.height * 0.5;
    await send("touchStart", [{ x: x0, y: y0 }]);
    for (let i = 1; i <= 8; i++)
      await send("touchMove", [{ x: x0 - i * 18, y: y0 + 1 }]);
    await send("touchEnd", []);
    await expect(range).not.toHaveValue(start);
    // A tap at the centre opens the iris just to the newest role.
    await page.touchscreen.tap(
      again.x + again.width / 2,
      again.y + again.height / 2
    );
    await expect(range).toHaveValue("0");
    await cdp.detach();
  });

  test("with motion off the blades move at once", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one check is enough");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/work");
    expect(
      await page
        .locator(".iris-blade")
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration)
    ).toBe("0s");
  });
});

test.describe("lens round 6: the rim and the field", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "lens", "Lens only");
  });

  test("the drawn glass eases from its magnification to the plate's own size across the rim, in one copy", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const loupe = page.locator("[data-scene-poster] .loupe");
    // One copy, magnified as the glass magnifies, so no seam can cut a line.
    await expect(loupe).toHaveCount(1);
    await expect(loupe.locator(".loupe-copy")).toContainText("Infinitunes");
    expect(
      await loupe
        .locator(".loupe-copy")
        .evaluate((el) => getComputedStyle(el).scale)
    ).toBe("1.24");
    // Its warp is a radial displacement that reaches the plate's own size
    // at the edge: the glass's magnification less one, in the loupe's box.
    const warp = await loupe.evaluate((el) => {
      const id = /url\("?#([^")]+)"?\)/.exec(getComputedStyle(el).filter)?.[1];
      const filter = id ? document.getElementById(id) : null;
      const map = filter?.querySelector("feDisplacementMap");
      return {
        units: filter?.getAttribute("primitiveUnits"),
        scale: map?.getAttribute("scale"),
      };
    });
    expect(warp.units).toBe("objectBoundingBox");
    expect(Number(warp.scale)).toBeCloseTo(0.24, 5);
  });

  test("a swipe up that starts on the field range scrolls and leaves it", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a finger");
    await gotoSettled(page, "/about");
    const range = page.getByRole("slider", { name: /^Field/ });
    await range.scrollIntoViewIfNeeded();
    const box = await range.boundingBox();
    if (!box) throw new Error("the range has no box");
    const before = await range.inputValue();
    const start = await page.evaluate(() => window.scrollY);
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + box.width * 0.8;
    const y = box.y + box.height / 2;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 8; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + i, y: y - i * 20 }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await cdp.detach();
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(start + 40);
    expect(await range.inputValue()).toBe(before);
    // A tap still sets it.
    await range.scrollIntoViewIfNeeded();
    const tapBox = await range.boundingBox();
    if (!tapBox) throw new Error("the range has no box");
    await page.touchscreen.tap(
      tapBox.x + tapBox.width * 0.9,
      tapBox.y + tapBox.height / 2
    );
    await expect
      .poll(async () => Number(await range.inputValue()))
      .toBeGreaterThan(0);
  });
});

test.describe("lens round 7: the rack of focus between pages", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "lens", "Lens only");
  });

  test("the old page goes soft before the new one can be read", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one viewport is enough for the timing");
    await gotoSettled(page, "/");
    // Hold the page change still as soon as it starts, then step through it.
    await page.evaluate(() => {
      const w = window as Window & { __held?: boolean };
      const poll = () => {
        const parts = document
          .getAnimations()
          .filter((a) =>
            a.effect instanceof KeyframeEffect
              ? /^::view-transition-(old|new)/.test(
                  a.effect.pseudoElement ?? ""
                )
              : false
          );
        if (parts.length >= 2) {
          for (const a of parts) a.pause();
          w.__held = true;
          return;
        }
        requestAnimationFrame(poll);
      };
      requestAnimationFrame(poll);
    });
    await page
      .locator('a[href="/work"]')
      .filter({ visible: true })
      .first()
      .click();
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as Window & { __held?: boolean }).__held === true
        )
      )
      .toBe(true);
    const both: string[] = [];
    for (const t of [40, 80, 120, 160, 200, 240, 280]) {
      const frame = await page.evaluate((t) => {
        const read = (kind: string) => {
          const a = document
            .getAnimations()
            .find((x) =>
              x.effect instanceof KeyframeEffect
                ? (x.effect.pseudoElement ?? "").startsWith(
                    `::view-transition-${kind}(`
                  )
                : false
            );
          if (!a || !(a.effect instanceof KeyframeEffect)) return null;
          a.currentTime = t;
          const style = getComputedStyle(
            document.documentElement,
            a.effect.pseudoElement ?? ""
          );
          const blur = /blur\(([\d.]+)px\)/.exec(style.filter)?.[1];
          return { blur: Number(blur ?? 0), opacity: Number(style.opacity) };
        };
        return { old: read("old"), next: read("new") };
      }, t);
      const legible = (p: { blur: number; opacity: number } | null) =>
        p !== null && p.opacity > 0.25 && p.blur < 3.5;
      if (legible(frame.old) && legible(frame.next)) {
        both.push(`${t}ms ${JSON.stringify(frame)}`);
      }
    }
    await page.evaluate(() => {
      for (const a of document.getAnimations()) a.finish();
    });
    expect(both).toEqual([]);
    await expect(page).toHaveURL(/\/work$/);
  });
});
