import { expect, test, type Page } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled, html } from "./support/site";
import { expectSwipeScrollsRange } from "./support/touch";

// The shared showcase contract, held to ProjectList's own list.
editionContract("mission", { listSelector: "[data-project-list]" });

/**
 * Flight Plan's own behaviour, beyond the shared shell: the poster globe,
 * the live mission time on a prerendered page, Fig. 2 as a slider, the
 * thumb tabs, the mission clock over the manifest, the go/no-go polls, the
 * qualifications panel, the 404's title, and print on Paper.
 */
test.describe("Flight Plan", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "mission",
      "Flight Plan-only UI"
    );
  });

  /** Today in months from T-0, as the slot's board carries it (`t0@now|…`). */
  async function boardNow(page: Page) {
    const value = await page
      .locator("[data-scene-board]")
      .first()
      .getAttribute("data-scene-board");
    const [head = ""] = (value ?? "").split("|");
    const [t0 = "", now = ""] = head.split("@");
    return { t0: Number(t0), now: Number(now) };
  }

  test.describe("poster globe", () => {
    test("the craft and the launch site are filled, never stroked", async ({
      page,
    }) => {
      await gotoSettled(page, "/projects");
      const marks = page.locator(
        ".globe .st > circle:not(.rg), .globe rect.st"
      );
      expect(await marks.count()).toBeGreaterThan(0);
      for (const mark of await marks.all()) {
        expect(await mark.evaluate((el) => getComputedStyle(el).stroke)).toBe(
          "none"
        );
      }
      const ring = page.locator(".globe .rg").first();
      await expect(ring).toHaveAttribute("vector-effect", "non-scaling-stroke");
    });
  });

  test.describe("mission time", () => {
    test("a prerendered page reads the real day after hydration", async ({
      page,
    }) => {
      await gotoSettled(page, "/");
      const built = await boardNow(page);
      expect(Number.isFinite(built.now)).toBe(true);

      // Two years on: the board, and so the globe, move with the day.
      await page.clock.install({
        time: new Date(Date.now() + 2 * 365 * 864e5),
      });
      await gotoSettled(page, "/");
      await expect
        .poll(async () => (await boardNow(page)).now - built.now)
        .toBeGreaterThan(23);
      expect((await boardNow(page)).t0).toBe(built.t0);
    });
  });

  test.describe("Fig. 2", () => {
    test("Home scrubs to the first ground test year", async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "keyboard scrubbing; desktop only");
      await gotoSettled(page, "/");
      const slider = page.getByRole("slider").filter({ visible: true }).first();
      await slider.focus();
      await page.keyboard.press("Home");
      await expect(slider).toHaveAttribute("aria-valuetext", /^Pre-launch/);
      await expect(page.locator(".traj .py.on").first()).toBeAttached();
    });

    test("closing ⌘K opened from the slider gives focus back to it", async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "keyboard shortcuts; desktop only");
      await gotoSettled(page, "/");
      const slider = page.getByRole("slider").filter({ visible: true }).first();
      await slider.focus();
      const dialog = page.getByRole("dialog");
      await expect(async () => {
        if (!(await dialog.isVisible())) await page.keyboard.press("Control+k");
        await expect(dialog).toBeVisible({ timeout: 2_000 });
      }).toPass({ timeout: 10_000 });
      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(slider).toBeFocused();
    });
  });

  test.describe("404", () => {
    test("keeps its title after hydration", async ({ page }) => {
      const response = await page.goto("/nope-xyz");
      expect(response?.status()).toBe(404);
      await expect(page).toHaveTitle(/^Loss of signal/);
      await page.waitForTimeout(1_500);
      await expect(page).toHaveTitle(/^Loss of signal/);
    });

    test("a phone's first screen has a figure: the trace losing lock", async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, "the phone's first screen");
      await page.goto("/nope-xyz");
      const trace = page.locator(".los-trace");
      await expect(trace).toBeVisible();
      const box = await trace.boundingBox();
      const height = page.viewportSize()?.height ?? 0;
      expect(box && box.y + box.height <= height).toBeTruthy();
    });
  });

  test("the MET clock stops while the tab is hidden", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the clock is the same code on a phone");
    await gotoSettled(page, "/");
    const clock = page.getByRole("timer").first();
    const setVisibility = (state: "hidden" | "visible") =>
      page.evaluate((value) => {
        Object.defineProperty(document, "visibilityState", {
          configurable: true,
          get: () => value,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      }, state);
    await setVisibility("hidden");
    const held = await clock.textContent();
    await page.waitForTimeout(2_500);
    expect(await clock.textContent()).toBe(held);
    await setVisibility("visible");
    await expect(clock).not.toHaveText(held ?? "");
  });

  test.describe("print", () => {
    test("prints on Paper from the Orbit theme", async ({ page }) => {
      await page.emulateMedia({ colorScheme: "dark" });
      await gotoSettled(page, "/work");
      await page.emulateMedia({ media: "print", colorScheme: "dark" });
      const ground = await page.evaluate(
        () => getComputedStyle(document.body).backgroundColor
      );
      expect(ground).toBe("rgb(255, 255, 255)");
      // The text reads as dark ink on the white sheet, not Orbit's pale ink.
      for (const target of [
        page.getByRole("heading", { level: 1 }),
        page.locator("main p:not([aria-hidden])").first(),
      ]) {
        const ink = await target.evaluate((el) => getComputedStyle(el).color);
        const channels = (ink.match(/\d+/g) ?? []).slice(0, 3).map(Number);
        expect(channels).toHaveLength(3);
        for (const channel of channels) expect(channel).toBeLessThan(90);
      }
      await expect(html(page)).toHaveAttribute("data-theme", "dark");
    });
  });

  test.describe("thumb tabs", () => {
    test("every section is one press from the right edge", async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "the tabs show from 64rem");
      await gotoSettled(page, "/projects");
      const tabs = page.locator("nav.thumb-tabs");
      await expect(tabs.getByRole("link")).toHaveCount(8);
      await expect(
        tabs.getByRole("link", { name: /Projects/ })
      ).toHaveAttribute("aria-current", "page");
    });
  });

  test.describe("mission clock", () => {
    test("scrubbing back holds later missions off the manifest", async ({
      page,
    }) => {
      await gotoSettled(page, "/projects");
      const clock = page.getByRole("slider", { name: /Mission clock/ });
      await expect(clock).toBeVisible();
      await clock.focus();
      await page.keyboard.press("Home");
      const future = page.locator("[data-project][data-future]");
      await expect.poll(() => future.count()).toBeGreaterThan(0);
      await page.keyboard.press("End");
      await expect(future).toHaveCount(0);
      // The list itself never leaves the server HTML.
      await expect(
        page.locator("[data-project-list] [data-project]").first()
      ).toBeVisible();
    });

    test("the clock restates the fact block and, on a phone, shows Fig. 1", async ({
      page,
      isMobile,
    }) => {
      await gotoSettled(page, "/projects");
      const flown = page.locator('[data-clock-fact="flown"]');
      const today = await flown.getAttribute("data-today");
      const clock = page.getByRole("slider", { name: /Mission clock/ });
      await clock.focus();
      await page.keyboard.press("Home");
      await expect
        .poll(async () => Number(await flown.textContent()))
        .toBeLessThan(Number(today));
      await page.keyboard.press("End");
      await expect(flown).toHaveText(today ?? "");
      const thumb = page.locator(".clock-globe svg");
      if (isMobile) await expect(thumb).toBeVisible();
      else await expect(thumb).toBeHidden();
    });
  });

  test.describe("phone nav", () => {
    test("all eight sections in one pinned strip", async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, "the strip is the phone's nav");
      await gotoSettled(page, "/work");
      const nav = page.locator("nav.phone-nav");
      await expect(nav.getByRole("link")).toHaveCount(8);
      await expect(
        nav.getByRole("link", { name: /Experience/ })
      ).toHaveAttribute("aria-current", "page");
      await page.evaluate(() => window.scrollTo(0, 2000));
      await expect.poll(async () => (await nav.boundingBox())?.y).toBe(0);
    });
  });

  test.describe("figures", () => {
    test("the inspect hint never sits on a drawing", async ({ page }) => {
      await gotoSettled(page, "/projects");
      await expect(
        page.locator("[data-scene-root] [data-inspect-hint]")
      ).toHaveCount(0);
    });

    test("Fig. 2's band keeps its height while reading on a phone", async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, "phone band");
      await gotoSettled(page, "/work");
      const band = page.locator("[data-print=hide].sticky").first();
      const heights = new Set<number>();
      for (const y of [0, 1200, 2600, 4000, 0]) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(400);
        heights.add(Math.round((await band.boundingBox())?.height ?? 0));
      }
      expect(heights.size).toBe(1);
    });
  });

  test.describe("flight sequence", () => {
    test("a GO poll hands the reader to the next stage", async ({ page }) => {
      await gotoSettled(page, "/projects");
      const first = page.locator("[data-project-link]").first();
      const href = await first.getAttribute("href");
      await gotoSettled(page, href ?? "/projects");
      const poll = page.locator("label.seq-poll").first();
      const box = poll.locator("input[data-go]");
      await poll.click();
      await expect(box).toBeChecked();
      await expect(page.locator(":focus")).toHaveJSProperty("tagName", "H2");
    });
  });

  test.describe("crew dossier", () => {
    test("a lit qualification reads out where it was used", async ({
      page,
    }) => {
      await gotoSettled(page, "/about");
      const lamp = page.locator(".quals button[aria-pressed]").first();
      await lamp.click();
      await expect(lamp).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator(".quals-readout a").first()).toBeVisible();
    });
  });
  test.describe("round six", () => {
    test("Ask draws the loop: three legs, one tab stop, and the keys walk it", async ({
      page,
    }) => {
      await gotoSettled(page, "/ask");
      // The loop is the figure here, not the globe.
      await expect(page.locator("[data-scene-slot]")).toHaveCount(0);
      const loop = page.locator("[data-loop]");
      await expect(loop).toHaveAttribute("data-leg", "transmit");
      const legs = loop.getByRole("radio");
      await expect(legs).toHaveCount(3);
      await expect(loop.locator('[role="radio"][tabindex="0"]')).toHaveCount(1);
      await legs.first().focus();
      await page.keyboard.press("ArrowRight");
      await expect(loop).toHaveAttribute("data-leg", "answer");
      await expect(legs.nth(1)).toBeFocused();
      await expect(legs.nth(1)).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("End");
      await expect(loop).toHaveAttribute("data-leg", "release");
      await expect(loop.locator("figcaption")).toContainText(
        "the transcript is public"
      );
      await page.keyboard.press("Home");
      await expect(loop).toHaveAttribute("data-leg", "transmit");
    });

    test("choosing a leg runs a pulse along it; the transcripts wait as blips", async ({
      page,
    }) => {
      await gotoSettled(page, "/ask");
      const loop = page.locator("[data-loop]");
      await expect(loop.locator("[data-pulse]")).toHaveCount(0);
      await loop.getByRole("radio").nth(1).click();
      await expect(loop.locator("[data-pulse]")).toHaveAttribute(
        "data-pulse",
        "answer"
      );
      const blips = Number(
        await loop.locator("[data-blips]").getAttribute("data-blips")
      );
      expect(blips).toBeGreaterThanOrEqual(0);
      expect(blips).toBeLessThanOrEqual(12);
      await expect(loop.locator("[data-blips] circle")).toHaveCount(blips);
    });

    test("Now plots each log entry as a burn, and reading one lights it", async ({
      page,
    }) => {
      await gotoSettled(page, "/now");
      await expect(page.locator("[data-scene-slot]")).toHaveCount(0);
      const burns = page.locator(".traj .burn");
      expect(await burns.count()).toBeGreaterThan(0);
      await expect(page.locator(".traj .burn.on")).toHaveCount(0);
      await page
        .locator("#log [data-log-t] .log-body")
        .first()
        .dispatchEvent("pointerover", { bubbles: true });
      await expect(page.locator(".traj .burn.on").first()).toBeAttached();
    });

    test("a jump back to the top rests Fig. 2 on today", async ({ page }) => {
      await gotoSettled(page, "/work");
      const slider = page.locator('[role="slider"]').first();
      const today = await slider.getAttribute("aria-valuenow");
      // Read down to a briefing, then jump straight back up.
      await page
        .locator('section[aria-labelledby="briefings-heading"] [id]')
        .nth(2)
        .scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, 120));
      await expect
        .poll(() => slider.getAttribute("aria-valuenow"), { timeout: 5000 })
        .not.toBe(today);
      await page.evaluate(() =>
        window.scrollTo({ top: 0, behavior: "instant" })
      );
      await expect
        .poll(() => slider.getAttribute("aria-valuenow"), { timeout: 5000 })
        .toBe(today);
    });
  });

  test.describe("round two", () => {
    test("on a phone, scrolling rocks the patch relief", async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, "the scroll tilt is for coarse pointers");
      await gotoSettled(page, "/projects");
      const href = await page
        .locator("[data-project-link]")
        .first()
        .getAttribute("href");
      await gotoSettled(page, href ?? "/projects");
      const relief = page.locator(".relief").filter({ visible: true }).first();
      await relief.scrollIntoViewIfNeeded();
      const tilt = () =>
        relief.evaluate((el) => el.style.getPropertyValue("--tilt-x"));
      const before = await tilt();
      await page.evaluate(() => window.scrollBy(0, 160));
      await expect.poll(tilt).not.toBe(before);
    });

    test("Experience keeps Fig. 1 beside Fig. 2 on a phone", async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, "phone layout");
      await gotoSettled(page, "/work");
      const globe = page.locator(".scene-mini [data-scene-board]").first();
      await expect(globe).toBeVisible();
      const box = await globe.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThan(40);
    });

    test("a project's card carries its patch", async ({ page, request }) => {
      await gotoSettled(page, "/projects");
      const href = await page
        .locator("[data-project-link]")
        .first()
        .getAttribute("href");
      await gotoSettled(page, href ?? "/projects");
      const image = await page
        .locator('meta[property="og:image"]')
        .getAttribute("content");
      expect(image ?? "").toMatch(/\/projects\/[a-z0-9-]+\/opengraph-image/);
      const response = await request.get(new URL(image ?? "").pathname);
      expect(response.status()).toBe(200);
      expect(response.headers()["content-type"]).toContain("image/png");
    });
  });
});

test.describe("mission: the mission clock under a finger and a mouse", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "mission", "mission only");
  });

  test("a scroll swipe that starts on it leaves its value; a sideways drag or a tap sets it", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "touch on a phone");
    await gotoSettled(page, "/projects");
    const range = page.getByRole("slider", { name: /Mission clock/ });
    await expect(range).toBeAttached({ timeout: 15_000 });
    await expectSwipeScrollsRange(page, range, () =>
      range.getAttribute("aria-valuetext")
    );
  });

  test("a mouse click on it still sets it", async ({ page, isMobile }) => {
    test.skip(isMobile, "a mouse");
    await gotoSettled(page, "/projects");
    const range = page.getByRole("slider", { name: /Mission clock/ });
    await range.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const before = await range.getAttribute("aria-valuetext");
    const box = await range.boundingBox();
    expect(box).not.toBeNull();
    const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
    await page.mouse.click(b.x + b.width * 0.15, b.y + b.height / 2);
    await expect
      .poll(() => range.getAttribute("aria-valuetext"))
      .not.toBe(before);
    const left = await range.getAttribute("aria-valuetext");
    await page.mouse.click(b.x + b.width * 0.85, b.y + b.height / 2);
    await expect
      .poll(() => range.getAttribute("aria-valuetext"))
      .not.toBe(left);
  });
});

test.describe("mission: Fig. 2 on home under a finger and a mouse", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "mission", "mission only");
  });

  test("a scroll swipe that starts on it leaves its value; a sideways drag or a tap sets it", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "touch on a phone");
    await gotoSettled(page, "/");
    const range = page
      .getByRole("slider", { name: /Scrub mission elapsed time/ })
      .filter({ visible: true })
      .first();
    await expect(range).toBeAttached({ timeout: 15_000 });
    await expectSwipeScrollsRange(page, range, () =>
      range.getAttribute("aria-valuetext")
    );
  });

  test("a mouse click on it still sets it", async ({ page, isMobile }) => {
    test.skip(isMobile, "a mouse");
    await gotoSettled(page, "/");
    const range = page
      .getByRole("slider", { name: /Scrub mission elapsed time/ })
      .filter({ visible: true })
      .first();
    await range.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const before = await range.getAttribute("aria-valuetext");
    const box = await range.boundingBox();
    expect(box).not.toBeNull();
    const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
    await page.mouse.click(b.x + b.width * 0.15, b.y + b.height / 2);
    await expect
      .poll(() => range.getAttribute("aria-valuetext"))
      .not.toBe(before);
    const left = await range.getAttribute("aria-valuetext");
    await page.mouse.click(b.x + b.width * 0.85, b.y + b.height / 2);
    await expect
      .poll(() => range.getAttribute("aria-valuetext"))
      .not.toBe(left);
  });
});
