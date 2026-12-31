import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import {
  editionFromTestInfo,
  gotoSettled,
  waitForNetworkIdleBounded,
} from "./support/site";
import { touchSwipe } from "./support/touch";

// The Darkroom's light table is the shared ProjectList itself: every frame
// on the contact sheet is a link in the tab order.
editionContract("darkroom", { listSelector: "[data-project-list]" });

// Darkroom's own pieces: the light table, the enlarger, the test strip, the
// sleeve page and the rebate nav. Each runs on both darkroom projects.
test.describe("darkroom showcase", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "darkroom",
      `runs on the darkroom projects (mobile: ${isMobile})`
    );
  });

  test("the rebate is the primary nav and rings the page you are on", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const nav = page.getByRole("navigation", { name: "Primary" });
    const current = nav.locator("[aria-current=page]");
    await expect(current).toHaveCount(1);
    await expect(current).toContainText("Experience");
    await expect(nav.getByRole("link", { name: /Projects/ })).toHaveAttribute(
      "href",
      "/projects"
    );
  });

  test("x crosses the frame under the loupe, and the cross is kept", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a keyboard path; touch picks up the loupe instead");
    await gotoSettled(page, "/projects");
    const frame = page.locator("[data-project][id]").first();
    const slug = await frame.getAttribute("data-slug");
    expect(slug).toBeTruthy();
    await frame.locator(".frame-link").focus();
    await page.keyboard.press("x");
    await expect(frame).toHaveAttribute("data-crossed", "");
    await expect(page.getByText("1 crossed by you")).toBeVisible();

    await page.reload();
    await waitForNetworkIdleBounded(page);
    const again = page.locator(`#project-${slug ?? ""}`);
    await expect(again).toHaveAttribute("data-crossed", "");

    await page.getByRole("button", { name: "Rub them all out" }).click();
    await expect(again).not.toHaveAttribute("data-crossed", "");
    await expect(page.getByText("No crosses yet")).toBeVisible();
  });

  test("touch picks up the loupe and a tap chooses a frame", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the touch path");
    await gotoSettled(page, "/projects");
    const pick = page.getByRole("button", { name: /Pick up the loupe/ });
    await pick.click();
    await expect(
      page.getByRole("button", { name: /Put the loupe down/ })
    ).toHaveAttribute("aria-pressed", "true");
    await page.locator("[data-project][id] .frame-link").first().tap();
    await expect(page).toHaveURL(/\/projects$/);
    const notes = page.getByRole("complementary", { name: "Under the loupe" });
    await expect(notes).toContainText("Under the glass");
    await expect(page.getByRole("link", { name: /Print it up/ })).toBeVisible();
  });

  test("the loupe is picked up above the sheet, not under it", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the touch path");
    await gotoSettled(page, "/projects");
    const button = page.getByRole("button", { name: /Pick up the loupe/ });
    await expect(button).toBeVisible();
    const pick = await button.boundingBox();
    const sheet = await page.locator(".sheet-paper").first().boundingBox();
    expect(pick && sheet && pick.y + pick.height <= sheet.y).toBe(true);
  });

  test("with the loupe up the sheet still scrolls, and only the glass drags", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the touch path");
    await gotoSettled(page, "/projects");
    await page.getByRole("button", { name: /Pick up the loupe/ }).click();
    const sheet = page.locator(".loupe-wrap");
    const rim = page.locator(".loupe-rim");
    await expect(sheet).toHaveAttribute("data-loupe", "on");

    // The glass is set down on the sheet, never over the filter above it.
    const inside = async () => {
      const s = await sheet.boundingBox();
      const r = await rim.boundingBox();
      return Boolean(
        s &&
        r &&
        r.x >= s.x - 1 &&
        r.y >= s.y - 1 &&
        r.x + r.width <= s.x + s.width + 1 &&
        r.y + r.height <= s.y + s.height + 1
      );
    };
    await expect.poll(inside).toBe(true);

    // An upright swipe on the sheet, away from the glass, scrolls the page.
    const s = (await sheet.boundingBox()) ?? {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    };
    const vh = page.viewportSize()?.height ?? 800;
    const startY = Math.min(s.y + s.height - 20, vh - 140);
    const glass = await rim.boundingBox();
    const startX = glass && glass.x > s.x + 60 ? s.x + 24 : s.x + s.width - 24;
    const before = await page.evaluate(() => window.scrollY);
    await touchSwipe(
      page,
      { x: startX, y: startY },
      { x: startX, y: startY - 200 }
    );
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(
      before + 40
    );

    // A drag that starts on the glass slides it and leaves the page put.
    await rim.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    const r0 = (await rim.boundingBox()) ?? { x: 0, y: 0, width: 0, height: 0 };
    const y0 = await page.evaluate(() => window.scrollY);
    const c = { x: r0.x + r0.width / 2, y: r0.y + r0.height / 2 };
    await touchSwipe(page, c, { x: c.x, y: c.y + 90 });
    expect(await page.evaluate(() => window.scrollY)).toBe(y0);
    const r1 = (await rim.boundingBox()) ?? r0;
    expect(r1.y - r0.y).toBeGreaterThan(40);
    await expect.poll(inside).toBe(true);
  });

  test("the notes show a frame before one is under the glass", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const notes = page.getByRole("complementary", { name: "Under the loupe" });
    await expect(notes).toContainText("On top of the pile");
    await expect(notes.getByRole("link", { name: /Print it up/ })).toHaveCount(
      1
    );
  });

  test("the contact sheet is printed large on a wide screen", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a wide-screen measure");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/projects");
    const frame = await page
      .locator("[data-project][id]")
      .first()
      .boundingBox();
    expect(frame?.width ?? 0).toBeGreaterThan(190);
  });

  test("wax circles one status and leaves the rest pale", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page.locator(".wax-option", { hasText: "Fixed" }).click();
    const other = page
      .locator('[data-project]:not([data-status="maintained"])')
      .first();
    await expect
      .poll(() => other.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(0.5);
    const fixed = page.locator('[data-project][data-status="maintained"]');
    await expect(fixed.first()).toHaveCSS("opacity", "1");
  });

  test("the enlarger head is a range input that crops the print", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    const head = page.getByRole("slider", { name: "Enlarger" });
    await expect(head).toHaveAttribute("aria-valuetext", /print 1\.0 times/);
    await head.focus();
    await page.keyboard.press("End");
    await expect(head).toHaveAttribute("aria-valuetext", /print 2\.2 times/);
    await expect(page.locator("output")).toContainText("2.2");
  });

  test("arrows move the enlarger head by a visible step", async ({ page }) => {
    await gotoSettled(page, "/projects/calculator");
    const head = page.getByRole("slider", { name: "Enlarger" });
    await head.focus();
    // The wider step arrives with hydration; until then an arrow moves one.
    await expect(async () => {
      await page.keyboard.press("Home");
      await page.keyboard.press("ArrowRight");
      await expect(head).toHaveValue("5", { timeout: 500 });
    }).toPass();
    await page.keyboard.press("PageUp");
    await expect(head).toHaveValue("30");
    await page.keyboard.press("ArrowLeft");
    await expect(head).toHaveValue("25");
  });

  test("raising the enlarger re-times every step of the test strip", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    const strip = page.getByRole("navigation", { name: "Exposures" });
    const first = strip.locator(".step-time").first();
    await expect(first).toHaveText("2 s");
    const head = page.getByRole("slider", { name: "Enlarger" });
    await head.focus();
    await page.keyboard.press("End");
    // 2 s at 2.2 times the size: 2 x 2.2 squared.
    await expect(first).toHaveText("9.7 s");
    await expect(head).toHaveAttribute(
      "aria-valuetext",
      /exposures 4\.8 times as long/
    );
  });

  test("the poster is the tray the scene draws, turned the same way", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    // The print is laid on the tray through the scene's camera at the
    // page's yaw, so it is turned and foreshortened, not drawn flat.
    const print = page.locator('[data-scene-poster] g[transform^="matrix"]');
    const m = ((await print.first().getAttribute("transform")) ?? "")
      .replace(/[^\d. -]/g, "")
      .trim()
      .split(/\s+/)
      .map(Number);
    expect(m).toHaveLength(6);
    // A turn shows in the matrix's skew terms.
    expect(Math.abs(m[1] ?? 0)).toBeGreaterThan(0.005);
  });

  test("the test strip marks the exposure being read", async ({ page }) => {
    await gotoSettled(page, "/projects/calculator");
    const strip = page.getByRole("navigation", { name: "Exposures" });
    await expect(strip.locator('[aria-current="step"]')).toHaveCount(1);
    const last = strip.getByRole("link").last();
    await last.click();
    await expect(last).toHaveAttribute("aria-current", "step");
  });

  test("the test strip always steps five exposures", async ({ page }) => {
    await gotoSettled(page, "/projects/calculator");
    const strip = page.getByRole("navigation", { name: "Exposures" });
    await expect(strip.locator(".test-step")).toHaveCount(5);
    // Every link lands on something on the page; nothing is made up.
    for (const href of await strip
      .getByRole("link")
      .evaluateAll((links) => links.map((a) => a.getAttribute("href")))) {
      await expect(page.locator(href ?? "#missing")).toHaveCount(1);
    }
  });

  test("the drying line hangs type prints, and the shelf holds bottles", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const prints = page.locator(".now-print");
    expect(await prints.count()).toBeGreaterThan(0);
    await expect(prints.first()).not.toBeEmpty();
    await gotoSettled(page, "/about");
    const bottles = page.locator(".shelf-row .bottle");
    expect(await bottles.count()).toBeGreaterThan(3);
    await expect(bottles.first().locator(".bottle-label")).not.toBeEmpty();
  });

  test("home shows the tray in the first view", async ({ page }) => {
    await gotoSettled(page, "/");
    const slot = page
      .getByRole("region", { name: "The sink" })
      .locator("[data-scene-slot]");
    const box = await slot.boundingBox();
    const height = page.viewportSize()?.height ?? 0;
    expect(box && box.y < height * 0.8).toBe(true);
  });

  test("about files each period of life in its own pocket", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const sleeve = page.getByRole("region", { name: "The sleeve page" });
    const pockets = sleeve.locator(".sleeve-pocket");
    expect(await pockets.count()).toBeGreaterThan(2);
    await expect(
      pockets.first().getByRole("heading", { level: 3 })
    ).toBeVisible();
  });

  test("a project prints as text and prints, without the controls", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".enlarger")).toBeHidden();
    await expect(
      page.getByRole("navigation", { name: "Exposures" })
    ).toBeHidden();
    const last = page.locator(".develop-on-view").last();
    await expect(last).toHaveCSS("opacity", "1");
  });

  test("a project prints its frame at the head, beside the title", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    const frame = page.locator(".print-frame");
    await expect(frame).toBeHidden();
    await page.emulateMedia({ media: "print" });
    await expect(frame).toBeVisible();
    await expect(frame.locator("svg.art")).toBeVisible();
    const title = await page.locator("h1").boundingBox();
    const box = await frame.boundingBox();
    expect(title && box && box.x > title.x && box.y < title.y + 200).toBe(true);
  });

  test("the loupe brings up the frame's data back, the sheet does not", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const sheetFine = page.locator(".sheet-paper .loupe-fine").first();
    await expect(sheetFine).toBeAttached();
    await expect(sheetFine).toHaveCSS("visibility", "hidden");
    await expect(page.locator(".loupe-view .loupe-fine").first()).toHaveCSS(
      "visibility",
      "visible"
    );
  });

  test("picking up the loupe sets it on a frame, not between frames", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the touch path");
    await gotoSettled(page, "/projects");
    await page.locator(".sheet-paper").first().scrollIntoViewIfNeeded();
    await page.getByRole("button", { name: /Pick up the loupe/ }).click();
    await expect
      .poll(() =>
        page.evaluate(() => {
          const wrap = document.querySelector<HTMLElement>(".loupe-wrap");
          if (!wrap) return false;
          const b = wrap.getBoundingClientRect();
          const x = b.left + parseFloat(wrap.style.getPropertyValue("--lx"));
          const y = b.top + parseFloat(wrap.style.getPropertyValue("--ly"));
          return [...wrap.querySelectorAll(".sheet-paper .frame-pic")].some(
            (pic) => {
              const r = pic.getBoundingClientRect();
              return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
            }
          );
        })
      )
      .toBe(true);
  });

  test("by safelight the poster carries the lamp's flood; by day it does not", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const flood = page.locator("[data-scene-poster] .poster-safelight").first();
    await expect(flood).toBeAttached();
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "light";
    });
    await expect(flood).toHaveCSS("display", "none");
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "dark";
    });
    await expect(flood).not.toHaveCSS("display", "none");
  });

  test("home is the sink: the live developer and two baths that lead on", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const sink = page.getByRole("region", { name: "The sink" });
    await expect(sink.locator("[data-scene-slot]")).toHaveCount(1);
    await expect(
      sink.getByRole("link", { name: "Experience" })
    ).toHaveAttribute("href", "/work");
    await expect(
      sink.getByRole("link", { name: "The selects" })
    ).toHaveAttribute("href", "#sheet");
    // The tray is not up in the header with the name.
    await expect(
      page
        .getByRole("region", { name: /./ })
        .first()
        .locator("[data-scene-slot]")
    ).toHaveCount(0);
  });

  test("a finger drags the enlarger head straight up", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the touch path");
    await gotoSettled(page, "/projects/calculator");
    const head = page.locator("#enlarger-head");
    const column = page.locator("[data-enlarger-column]");
    await expect(column).toHaveCSS("touch-action", "none");
    const box = await column.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    const x = box.x + box.width / 2;
    const bottom = box.y + box.height - 4;
    const fire = (type: string, y: number) =>
      column.dispatchEvent(type, {
        pointerId: 7,
        pointerType: "touch",
        isPrimary: true,
        button: 0,
        clientX: x,
        clientY: y,
      });
    await fire("pointerdown", bottom);
    for (const step of [0.25, 0.5, 0.75, 1]) {
      await fire("pointermove", bottom - step * box.height);
    }
    await fire("pointerup", box.y);
    await expect(head).toHaveAttribute("aria-valuetext", /print 2\.2 times/);
  });

  test("frame names are written whole on a phone", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the narrow sheet");
    for (const path of ["/projects", "/"]) {
      await gotoSettled(page, path);
      const clipped = await page
        .locator(".frame-caption")
        .evaluateAll((captions) =>
          captions
            .filter((el) => el.scrollWidth > el.clientWidth + 1)
            .map((el) => el.textContent)
        );
      expect(clipped).toEqual([]);
    }
  });

  test("about's return label is an address, not the footer's email again", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    await expect(page.locator("main a[href^='mailto:']")).toHaveCount(0);
    await expect(page.locator("footer a[href^='mailto:']")).toHaveCount(1);
  });

  test("the safelight switch is as wide in either light", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the header switch shows on wide screens");
    await gotoSettled(page, "/");
    const toggle = page
      .getByRole("banner")
      .getByRole("button", { name: /Switch to the/ });
    const before = await toggle.boundingBox();
    await toggle.click();
    await expect(toggle).toHaveAccessibleName(/Switch to the/);
    const after = await toggle.boundingBox();
    expect(after?.width).toBe(before?.width);
  });
});

test.describe("darkroom: the about print", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "darkroom",
      `runs on the darkroom projects (mobile: ${isMobile})`
    );
  });

  test("the sleeve strips wrap inside the sheet", async ({ page }) => {
    await page.setViewportSize({ width: 718, height: 1045 });
    await gotoSettled(page, "/about");
    await page.emulateMedia({ media: "print" });
    const spills = await page
      .locator(".pocket-strip")
      .evaluateAll(
        (strips) =>
          strips.filter((strip) => strip.scrollWidth > strip.clientWidth + 1)
            .length
      );
    expect(spills).toBe(0);
  });
});
