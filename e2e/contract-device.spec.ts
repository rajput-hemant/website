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
