import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

editionContract("device", { listSelector: "[data-project-list]" });

test.describe("device: the unit as the interface", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "device", "Device-only UI");
  });

  test("the nav is the unit's function keys, the current one held", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const primary = page.getByRole("navigation", { name: "Primary" });
    const current = primary.getByRole("link", { name: /Experience/ });
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(current).toHaveAttribute("data-pressed", "");
    await expect(primary.getByRole("link")).toHaveCount(4);
  });

  test("the configurator's dial loads a program into the readout and memory", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const rows = page.locator("[data-project-list] [data-project]");
    const first = (await rows.nth(0).getAttribute("data-slug")) ?? "";
    const second = (await rows.nth(1).getAttribute("data-slug")) ?? "";
    const open = page.getByRole("link", { name: /^Open P\d\d/ });
    await expect(open).toHaveAttribute("href", `/projects/${first}`);

    const dial = page.getByRole("slider", { name: "Program dial" });
    await dial.focus();
    await page.keyboard.press("ArrowRight");
    await expect(dial).toHaveAttribute("aria-valuenow", "2");
    await expect(open).toHaveAttribute("href", `/projects/${second}`);
    await expect(rows.nth(1)).toHaveAttribute("data-current", "");
    await expect(rows.nth(0)).not.toHaveAttribute("data-current", "");

    // Pointing at a row of the memory tunes the unit to it.
    await rows.nth(3).getByRole("link").hover();
    await expect(dial).toHaveAttribute("aria-valuenow", "4");
  });

  test("the product page reads feature by feature, and marks the one being read", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Infinitunes"
    );
    const parts = page.locator(".product-part");
    const ids = await parts.evaluateAll((els) => els.map((el) => el.id));
    expect(ids[0]).toBe("overview");
    expect(ids.slice(-4)).toEqual([
      "specifications",
      "parts",
      "connections",
      "rating-plate",
    ]);
    // Read as a visitor scrolls: the section's top just past the reading line.
    await page.evaluate(() => {
      const el = document.getElementById("parts");
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({ top: top - innerHeight * 0.4, behavior: "instant" });
    });
    await expect(page.locator("#parts")).toHaveAttribute("data-current", "");
    await expect(page.locator(".product-leader")).toHaveAttribute(
      "data-anchor",
      "board"
    );
  });

  test("a feature's part is worked from its text, and comes back on moving on", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const read = async (id: string) => {
      await page.evaluate((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top - innerHeight * 0.4, behavior: "instant" });
      }, id);
      await expect(page.locator(`#${id}`)).toHaveAttribute("data-current", "");
    };
    const dialPart = page
      .locator(".product-part")
      .filter({ has: page.getByRole("button", { name: /Turn on/ }) })
      .first();
    const dialId = (await dialPart.getAttribute("id")) ?? "";
    await read(dialId);
    await dialPart.getByRole("button", { name: /Turn on/ }).click();
    await expect(dialPart.getByText(/^Showing P\d\d, /)).toBeVisible();
    await dialPart.getByRole("button", { name: /^Back to P\d\d$/ }).click();
    await expect(dialPart.getByText(/^Showing P\d\d, /)).toHaveCount(0);

    // A turn away is put back when the reader moves on.
    await dialPart.getByRole("button", { name: /Turn on/ }).click();
    await read("specifications");
    await read(dialId);
    await expect(dialPart.getByText(/^Showing P\d\d, /)).toHaveCount(0);

    await read("parts");
    const caseKey = page
      .locator("#parts")
      .getByRole("button", { name: "Close the case" });
    await caseKey.click();
    await expect(
      page.locator("#parts").getByRole("button", { name: "Open the case" })
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("the teardown's separation lever opens and closes the unit", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const lever = page.getByRole("slider", { name: "Separation" });
    await expect(lever).toHaveValue("100");
    await lever.focus();
    await page.keyboard.press("Home");
    await expect(lever).toHaveValue("0");
    await page.keyboard.press("End");
    await expect(lever).toHaveValue("100");
    // Every skill group is listed as a layer, with or without the scene.
    await expect(
      page.getByRole("heading", { name: "Layers, top down" })
    ).toBeVisible();
  });

  test("with the scene off, the drawn unit takes presses and offers no grab", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "hr.dv.prefs",
        JSON.stringify({ version: 1, scene: "off" })
      );
    });
    await gotoSettled(page, "/projects");
    await expect(page.locator("html")).toHaveAttribute("data-scene", "off");
    const slot = page.locator("main [data-scene-slot]").first();
    await expect(slot.locator("[data-scene-root]")).toHaveCount(1);
    const dial = page.getByRole("slider", { name: "Program dial" });
    await expect(dial).toHaveAttribute("aria-valuenow", "1");

    const next = slot.locator('[data-scene-poster] [data-control="next"]');
    const box = await next.boundingBox();
    if (!box) throw new Error("the drawn next key has no box");
    const host = slot.locator("[data-scene-root] > div");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await expect(host).toHaveCSS("cursor", "pointer");
    await page.mouse.down();
    await page.mouse.up();
    await expect(dial).toHaveAttribute("aria-valuenow", "2");

    // Off the controls the drawn unit cannot be turned: no grab.
    const whole = await slot.boundingBox();
    if (!whole) throw new Error("the slot has no box");
    await page.mouse.move(whole.x + 8, whole.y + 8);
    await expect(host).not.toHaveCSS("cursor", "grab");

    // Pressed on the drawing, released off it: nothing acts.
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(whole.x + whole.width / 2, whole.y - 40, {
      steps: 4,
    });
    await page.mouse.up();
    await expect(dial).toHaveAttribute("aria-valuenow", "2");
  });

  test("with the scene off, the drawn unit runs its motors and closes its case", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem(
        "hr.dv.prefs",
        JSON.stringify({ version: 1, scene: "off" })
      );
    });
    await gotoSettled(page, "/projects/infinitunes");
    const read = async (id: string) => {
      await page.evaluate((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top - innerHeight * 0.4, behavior: "instant" });
      }, id);
      await expect(page.locator(`#${id}`)).toHaveAttribute("data-current", "");
    };
    const poster = page.locator(".product-stage [data-scene-poster]");

    // The motors: the drawn caps slide to their stops and come home.
    const fadersPart = page
      .locator(".product-part")
      .filter({ has: page.getByRole("button", { name: "Run the motors" }) })
      .first();
    await read((await fadersPart.getAttribute("id")) ?? "");
    const caps = poster.locator(
      'svg[data-poster-view="front"] [data-poster-faders] > g'
    );
    await fadersPart.getByRole("button", { name: "Run the motors" }).click();
    await expect
      .poll(() =>
        caps.evaluateAll(
          (els) => els.filter((el) => el.getAnimations().length > 0).length
        )
      )
      .toBe(3);
    // And nothing is left running once they land.
    await expect
      .poll(
        () =>
          caps.evaluateAll((els) =>
            els.reduce((n, el) => n + el.getAnimations().length, 0)
          ),
        { timeout: 5000 }
      )
      .toBe(0);

    // The case: closing it shows the drawing shut, opening it the board again.
    await read("parts");
    await expect(poster).toHaveAttribute("data-view", "board");
    await page
      .locator("#parts")
      .getByRole("button", { name: "Close the case" })
      .click();
    await expect(poster).toHaveAttribute("data-view", "front");
    // Shut, the leader ends on the case, not through it on the display.
    await expect(page.locator("[data-leader-probe]")).toHaveAttribute(
      "data-anchor",
      "shell"
    );
    await page
      .locator("#parts")
      .getByRole("button", { name: "Open the case" })
      .click();
    await expect(poster).toHaveAttribute("data-view", "board");
  });

  test("a missing page is the configurator with nothing loaded", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "No signal"
    );
    const memory = page.getByRole("navigation", { name: "Memory" });
    await expect(
      memory.getByRole("link", { name: /Projects/ })
    ).toHaveAttribute("href", "/projects");
  });

  test("the spec sheet prints no local address", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator(".datasheet")).not.toContainText("localhost");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("body")).not.toContainText("localhost");
  });

  test("the spec sheet prints on one readable A4 page", async ({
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
    const sizes = await page.locator(".datasheet").evaluate((sheet) => {
      const all: number[] = [];
      const body: number[] = [];
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        all.push(size);
        if (!el.closest(".font-mono") && el.closest("li, dd, p"))
          body.push(size);
      }
      return { min: Math.min(...all), body: Math.min(...body) };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.66);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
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

test.describe("device: the product page's leaders", () => {
  // Reduced motion: each view lands in a frame, so a software-rendered
  // scene never sustains the slow frames that step it down to the poster.
  test.use({ reducedMotion: "reduce" });

  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "device", "Device-only UI");
  });

  test("each feature's leader and label render whole, above the stage, ending at its text", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/lipi");
    await expect(page.locator("html")).toHaveAttribute("data-scene-live", "");
    const leader = page.locator(".product-leader");
    const label = leader.locator(".product-leader-label");
    const ids = await page
      .locator(".product-part")
      .evaluateAll((els) => els.map((el) => el.id));
    expect(ids.length).toBeGreaterThan(5);

    for (const [i, id] of ids.entries()) {
      await page.evaluate((id) => {
        const el = document.getElementById(id);
        if (!el) return;
        const top = el.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: top - innerHeight * 0.4, behavior: "instant" });
      }, id);
      await expect(page.locator(`#${id}`)).toHaveAttribute("data-current", "");
      await expect(leader).toHaveAttribute("data-ready", "");
      await expect(leader).toHaveCSS("opacity", "1");
      await expect(label).toHaveText(
        new RegExp(`^${String(i + 1).padStart(2, "0")} \\S`)
      );

      const m = await page.evaluate((id) => {
        const overlay = document.querySelector<HTMLElement>(".product-leader");
        const label = overlay?.querySelector<HTMLElement>(
          ".product-leader-label"
        );
        const slot = document.querySelector(".product-stage [data-scene-slot]");
        const canvas = document.querySelector("body > canvas");
        const eyebrow = document.querySelector(`#${id} [data-part-label]`);
        const points = (
          overlay?.querySelector("polyline")?.getAttribute("points") ?? ""
        )
          .trim()
          .split(" ")
          .map((p) => p.split(",").map(Number));
        if (!overlay || !label || !slot || !eyebrow) return null;
        const o = overlay.getBoundingClientRect();
        const l = label.getBoundingClientRect();
        const s = slot.getBoundingClientRect();
        let left = Infinity;
        let right = -Infinity;
        for (const child of eyebrow.children) {
          const r = child.getBoundingClientRect();
          left = Math.min(left, r.left);
          right = Math.max(right, r.right);
        }
        const end = points.at(-1) ?? [0, 0];
        const length = points
          .slice(1)
          .reduce(
            (sum, p, k) =>
              sum +
              Math.hypot(
                (p[0] ?? 0) - (points[k]?.[0] ?? 0),
                (p[1] ?? 0) - (points[k]?.[1] ?? 0)
              ),
            0
          );
        return {
          inStage: overlay.closest(".product-stage") === null,
          above:
            Number(getComputedStyle(overlay).zIndex) >
            Number(canvas ? getComputedStyle(canvas).zIndex : 0),
          clipped: label.scrollWidth > label.clientWidth + 1,
          label: { left: l.left, right: l.right, top: l.top, bottom: l.bottom },
          slot: { left: s.left, right: s.right, top: s.top, bottom: s.bottom },
          viewport: { width: innerWidth, height: innerHeight },
          endX: end[0] ?? 0,
          edgeLeft: left - o.left,
          edgeRight: right - o.left,
          wide: matchMedia("(min-width: 64rem)").matches,
          length,
        };
      }, id);
      expect(m).not.toBeNull();
      if (!m) continue;
      // Drawn outside the stage's clip and over the canvas.
      expect(m.inStage).toBe(true);
      expect(m.above).toBe(true);
      // The label whole: not cut by its box, inside the stage and the screen.
      expect(m.clipped).toBe(false);
      expect(m.label.left).toBeGreaterThanOrEqual(m.slot.left - 1);
      expect(m.label.right).toBeLessThanOrEqual(m.slot.right + 1);
      expect(m.label.top).toBeGreaterThanOrEqual(Math.max(0, m.slot.top) - 1);
      expect(m.label.bottom).toBeLessThanOrEqual(m.viewport.height + 1);
      expect(m.length).toBeGreaterThan(24);
      // On a wide screen the line reaches the text's own label.
      if (m.wide) {
        const gap = Math.min(
          Math.abs(m.endX - m.edgeLeft),
          Math.abs(m.endX - m.edgeRight)
        );
        expect(gap).toBeLessThanOrEqual(16);
      }
    }
  });

  test("the teardown's lever stays under the pointer", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "A mouse drag; touch keeps the swipe for scrolling");
    await gotoSettled(page, "/about");
    const lever = page.getByRole("slider", { name: "Separation" });
    const cap = page.locator(".teardown-lever .hw-key");
    await cap.scrollIntoViewIfNeeded();
    const track = await page
      .locator(".teardown-lever [aria-hidden] > span")
      .first()
      .boundingBox();
    const start = await cap.boundingBox();
    expect(track).not.toBeNull();
    expect(start).not.toBeNull();
    if (!track || !start) return;
    const x = start.x + start.width / 2;
    const y = start.y + start.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let step = 1; step <= 10; step++) {
      await page.mouse.move(x - step * 15, y);
    }
    await page.mouse.up();
    const moved = await cap.boundingBox();
    expect(moved).not.toBeNull();
    if (!moved) return;
    // 150 px of hand is 150 px of cap, and the value the track's share of it.
    expect(Math.abs(start.x - moved.x - 150)).toBeLessThanOrEqual(3);
    const expected = Math.round(100 - (150 / track.width) * 100);
    expect(
      Math.abs(Number(await lever.inputValue()) - expected)
    ).toBeLessThanOrEqual(1);
  });
});

test.describe("device: the flash reader and the skills jig", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "device", "Device-only UI");
  });

  test("the flash reader reads the change log by address, and rests", async ({
    page,
    isMobile,
  }) => {
    await page.addInitScript(() => {
      Reflect.set(window, "__raf", 0);
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) => {
        Reflect.set(window, "__raf", Number(Reflect.get(window, "__raf")) + 1);
        return raf(cb);
      };
    });
    await gotoSettled(page, "/now");
    const reader = page.locator("[data-flash-reader]");
    const address = reader.getByRole("slider", { name: /Address/ });
    const text = reader.locator("[data-flash-text]");
    const rows = page.locator("#log li[id^='entry-']");
    const second = (await rows.nth(1).locator("p").textContent()) ?? "";
    await expect(rows.nth(0)).toHaveAttribute("data-flash", "");

    // Every entry reads at one height, so the track never jumps.
    const height = () =>
      reader.evaluate((el) => el.getBoundingClientRect().height);
    const tall = await height();

    await address.focus();
    await page.keyboard.press("ArrowRight");
    await expect(address).toHaveValue("1");
    await expect(text).toContainText(second.trim());
    await expect(rows.nth(1)).toHaveAttribute("data-flash", "");
    await expect(rows.nth(0)).not.toHaveAttribute("data-flash", "");
    expect(await height()).toBe(tall);
    await reader.getByRole("button", { name: /Newer/ }).click();
    await expect(address).toHaveValue("0");
    await reader.getByRole("button", { name: /Older/ }).click();
    await expect(address).toHaveValue("1");
    await expect(
      reader.getByRole("link", { name: "Read in the log" })
    ).toHaveAttribute(
      "href",
      `#${(await rows.nth(1).getAttribute("id")) ?? ""}`
    );

    const track = await reader.locator(".flash-track").boundingBox();
    expect(track).not.toBeNull();
    if (!track) return;
    const y = track.y + track.height / 2;
    if (isMobile) {
      // A vertical swipe over the track scrolls the page and leaves the address.
      const cdp = await page.context().newCDPSession(page);
      const before = await page.evaluate(() => window.scrollY);
      const x = track.x + track.width / 2;
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: y - i * 20 }],
        });
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(before + 40);
      await expect(address).toHaveValue("1");
      // A tap on the track's far end jumps there.
      // A tap made while the fling is still coasting only stops it, so tap
      // again until one lands.
      const max = (await address.getAttribute("max")) ?? "";
      await expect(async () => {
        const moved = await reader.locator(".flash-track").boundingBox();
        expect(moved).not.toBeNull();
        if (!moved) return;
        await page.touchscreen.tap(
          moved.x + moved.width - 2,
          moved.y + moved.height / 2
        );
        await expect(address).toHaveValue(max, { timeout: 1000 });
      }).toPass();
    } else {
      // A drag along the track runs the address 1:1; a click jumps.
      await page.mouse.move(track.x + 2, y);
      await page.mouse.down();
      for (let i = 1; i <= 10; i++) {
        await page.mouse.move(track.x + 2 + (i * (track.width - 4)) / 10, y);
      }
      await page.mouse.up();
      const max = Number(await address.getAttribute("max"));
      await expect(address).toHaveValue(String(max));
      await page.mouse.click(track.x + 2, y);
      await expect(address).toHaveValue("0");
    }

    // The unit the reader belongs to: its dial turns the reader, one entry
    // a detent, and a press on it steps one older.
    const dial = reader.locator("[data-reader-dial]");
    await expect(reader.locator("[data-reader-unit]")).toBeVisible();
    if (isMobile) {
      await address.focus();
      await page.keyboard.press("Home");
      await dial.tap();
      await expect(address).toHaveValue("1");
      // A finger dragged sideways over the dial steps entries, both ways.
      const cdp = await page.context().newCDPSession(page);
      const drag = async (dx: number) => {
        const box = await dial.boundingBox();
        expect(box).not.toBeNull();
        if (!box) return;
        const x = box.x + box.width / 2;
        const touchY = box.y + box.height / 2;
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ x, y: touchY }],
        });
        for (let i = 1; i <= 8; i++) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [{ x: x + (dx * i) / 8, y: touchY }],
          });
        }
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      };
      await drag(60);
      await expect(address).toHaveValue("3");
      await drag(-60);
      await expect(address).toHaveValue("1");
      // A press on the dial at the oldest entry comes round to the newest.
      await address.focus();
      await page.keyboard.press("End");
      await dial.tap();
      await expect(address).toHaveValue("0");
    } else {
      await page.mouse.click(track.x + 2, y);
      await expect(address).toHaveValue("0");
      const hub = await dial.boundingBox();
      expect(hub).not.toBeNull();
      if (hub) {
        const cx = hub.x + hub.width / 2;
        const cy = hub.y + hub.height / 2;
        await page.mouse.move(cx, cy);
        await page.mouse.down();
        await page.mouse.move(cx + 56, cy, { steps: 6 });
        await page.mouse.up();
        await expect(address).toHaveValue("2");
        await page.mouse.click(cx, cy);
        await expect(address).toHaveValue("3");
      }
    }

    // At rest the reader runs nothing.
    await page.waitForTimeout(1500);
    const a = await page.evaluate(() => Number(Reflect.get(window, "__raf")));
    await page.waitForTimeout(1500);
    const b = await page.evaluate(() => Number(Reflect.get(window, "__raf")));
    expect(b - a).toBe(0);

    await page.emulateMedia({ media: "print" });
    await expect(reader).toBeHidden();
    await expect(rows.first()).toBeVisible();
  });

  test("the skills jig lights the programs whose stack lists the probed skill", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const jig = page.locator("[data-skills-jig]");
    const bank = jig.locator("fieldset[data-probes]");
    const probes = bank.getByRole("radio");
    const checked = bank.getByRole("radio", { checked: true });
    await expect(checked).toHaveCount(1);
    const firstName = (await checked.getAttribute("value")) ?? "";
    const line = jig.locator("[aria-live]");
    const count = Number(
      (await line.textContent())?.match(/Contact (\d+) of/)?.[1] ?? "0"
    );
    expect(count).toBeGreaterThan(0);
    await expect(line.getByRole("link")).toHaveCount(count);

    // Arrows move the probe, as radios do; the pads and links follow.
    await checked.focus();
    await page.keyboard.press("ArrowRight");
    await expect(
      bank.getByRole("radio", { checked: true })
    ).not.toHaveAttribute("value", firstName);
    // Each probe's count is the pads its readout lights, and no choice moves
    // the probes under the fixture.
    const total = await probes.count();
    const probesTop = () =>
      bank.evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    const top = await probesTop();
    for (const i of [0, Math.floor(total / 2), total - 1]) {
      const probe = probes.nth(i);
      await probe.check({ force: true });
      const label = probe.locator("xpath=..");
      const n = Number(
        (await label.locator(".font-mono").textContent())?.match(/\d+/)?.[0]
      );
      await expect(line.getByRole("link")).toHaveCount(n);
      await expect(
        jig.locator(".jig-pad[fill='var(--color-signal)']")
      ).toHaveCount(n);
      expect(await probesTop()).toBe(top);
      // No probe on the board reads zero.
      expect(n).toBeGreaterThan(0);
    }

    // Worked the other way: a pressed pad lights the probes its stack lists.
    const pad = jig.locator("[data-jig-pad]").first();
    await pad.click();
    await expect(pad.locator("input")).toBeChecked();
    await expect(bank.getByRole("radio", { checked: true })).toHaveCount(0);
    const answers = Number(
      (await line.textContent())?.match(/(\d+) probes? answer/)?.[1] ?? "0"
    );
    await expect(bank.locator('[data-answer="on"]')).toHaveCount(answers);
    await expect(line.getByRole("link")).toHaveCount(1);
    expect(await probesTop()).toBe(top);
    // A probe takes the board back.
    await probes.nth(0).check({ force: true });
    await expect(bank.locator("[data-answer]")).toHaveCount(0);

    // Skills no program lists are named off the board, not shown as zeros.
    await expect(jig.locator("[data-off-board]")).toContainText(
      "used outside these programs"
    );

    await page.emulateMedia({ media: "print" });
    await expect(jig).toBeHidden();
  });
});

test.describe("device: the lab's logic board and the desk's printer", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "device", "Device-only UI");
  });

  test("a daughterboard seats to power it, and pulls to cut it", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/lab");
    const bench = page.locator("[data-bench]");
    const board = bench.getByRole("button", { name: /EVT-01/ });
    await expect(board).toHaveAttribute("aria-pressed", "true");
    await expect(bench).toHaveAttribute("data-powered", "");
    if (isMobile) await board.tap();
    else await board.click();
    await expect(board).toHaveAttribute("aria-pressed", "false");
    await expect(bench).not.toHaveAttribute("data-powered", "");
    await expect(bench).toContainText("Logic board, idle");
    // Pulled, the board's screen goes dark; seated, it shows the poster.
    const screen = bench.locator("[data-bench-screen]");
    await expect(screen).not.toHaveAttribute("data-on", "");
    await expect(screen).toContainText("No signal");
    await board.focus();
    await page.keyboard.press("Enter");
    await expect(board).toHaveAttribute("aria-pressed", "true");
    await expect(screen).toHaveAttribute("data-on", "");
    await expect(
      bench.getByRole("link", { name: /Run EVT-01/ })
    ).toHaveAttribute("href", /\/lab\//);
    // The bench is the index: its board says it once, beside the drawing.
    await expect(
      page.getByRole("link", { name: /Signature field/ })
    ).toHaveCount(0);
    await page.emulateMedia({ media: "print" });
    await expect(bench).toBeHidden();
  });

  test("the desk's printer prints the ticket as it is typed", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const printer = page.locator("[data-ticket-printer]");
    await expect(printer).toContainText("Ready");
    const field = page.getByRole("textbox", { name: "Ask a question" });
    await field.click();
    await field.fill("Is the fourteen-segment font drawn by hand?");
    await expect(printer).toContainText(
      "Is the fourteen-segment font drawn by hand?"
    );
    await expect(printer).toContainText("Printing");
  });
});
