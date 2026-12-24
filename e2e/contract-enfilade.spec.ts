import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract on Enfilade: the wall labels on the walk are the
// server-rendered ProjectList, and axe also reads the rooms rebuilt for it.
editionContract("enfilade", {
  listSelector: "[data-project-list]",
  axePaths: [
    "/",
    "/projects",
    "/projects/infinitunes",
    "/work",
    "/about",
    "/now",
    "/ask",
    "/lab",
    "/lab/signature-field",
    "/resume",
  ],
});

// Enfilade's own showcase: the walk down the axis, the orbit round one
// work, the fold-out floor plan, and the empty bay.
test.describe("enfilade showcase", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "enfilade", "Enfilade only");
  });

  test("link cards are for links that leave the gallery, and only on a real hover", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/projects");
    const card = page.locator("[data-link-preview]");
    const first = page.locator("#projects [data-project]").first();
    await first.scrollIntoViewIfNeeded();

    // A link within the gallery: a doorway to the work's room. No card.
    const entry = first.locator("a[data-project-link]");
    const box = await entry.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    await page.mouse.move(box.x + 12, box.y + 12, { steps: 4 });
    await page.waitForTimeout(900);
    await expect(card).toHaveCount(0);

    // A link out of the gallery gets a card, clear of the header.
    const out = first.getByRole("link", { name: /Visit the work/ });
    await out.hover();
    await expect(card).toBeVisible({ timeout: 3_000 });
    const top = await card.evaluate((el) => el.getBoundingClientRect().top);
    const headerFoot = await page
      .locator("header")
      .first()
      .evaluate((el) => el.getBoundingClientRect().bottom);
    expect(top).toBeGreaterThanOrEqual(headerFoot);

    // Away, then let the page scroll a link out of the gallery under a
    // resting pointer: no card opens, as nobody pointed at it.
    await page.mouse.move(8, 400);
    await expect(card).toHaveCount(0);
    await page.waitForTimeout(1_000);
    const resting = await out.boundingBox();
    expect(resting).not.toBeNull();
    if (!resting) return;
    // The page moves so the link lands where the pointer already rests.
    await page.mouse.move(resting.x + 10, resting.y - 300);
    await page.waitForTimeout(1_000);
    await page.evaluate(() => window.scrollBy(0, 300));
    await page.waitForTimeout(900);
    await expect(card).toHaveCount(0);
  });

  test("the arrow keys walk the axis one bay at a time, Home goes back to the door", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const walk = page.getByRole("navigation", {
      name: "Walk through the rooms",
    });
    const here = walk.locator("[aria-live='polite']");
    await expect(here).toContainText("The door");
    await page.keyboard.press("ArrowRight");
    await expect(here).toContainText("No. 01");
    await page.keyboard.press("ArrowRight");
    await expect(here).toContainText("No. 02");
    // The step hands focus to the label's link, so Enter opens the entry.
    await expect(
      page.locator("#projects a[data-project-link]:focus")
    ).toHaveCount(1);
    await page.keyboard.press("Home");
    await expect(here).toContainText("The door");
  });

  test("a sideways drag walks the hall by hand and settles on the nearest stop", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/projects");
    const walk = page.getByRole("navigation", {
      name: "Walk through the rooms",
    });
    const here = walk.locator("[aria-live='polite']");
    await expect(here).toContainText("The door");
    // A press dragged along the axis, as the browser reports it: a little
    // over one bay to the left, held still, then let go (no throw).
    const drag = (dx: number, dy: number, type: string) =>
      page.locator("#entrance").evaluate(
        (el, at) => {
          const box = el.getBoundingClientRect();
          const x0 = box.left + box.width * 0.7;
          const y0 = Math.min(box.bottom - 40, innerHeight * 0.6);
          const per = Math.min(420, Math.max(180, innerWidth * 0.32));
          const fire = (kind: string, x: number, y: number, buttons: number) =>
            el.dispatchEvent(
              new PointerEvent(kind, {
                bubbles: true,
                pointerId: 7,
                pointerType: at.type,
                isPrimary: true,
                button: 0,
                buttons,
                clientX: x,
                clientY: y,
              })
            );
          const dx = at.dx * per;
          fire("pointerdown", x0, y0, 1);
          for (let i = 1; i <= 12; i++) {
            fire("pointermove", x0 + (dx * i) / 12, y0 + (at.dy * i) / 12, 1);
          }
          return new Promise<void>((done) =>
            setTimeout(() => {
              fire("pointerup", x0 + dx, y0 + at.dy, 0);
              done();
            }, 200)
          );
        },
        { dx, dy, type }
      );
    const type = hasTouch ? "touch" : "mouse";
    // Mostly up and down: a scroll, not a walk.
    await drag(-0.1, 160, type);
    await page.waitForTimeout(300);
    await expect(here).toContainText("The door");
    // Sideways, a little over a bay: it settles on the first work.
    await drag(-1.35, 6, type);
    await expect(here).toContainText("No. 01");
    // The keys still step on from there.
    if (!hasTouch) {
      await page.keyboard.press("ArrowRight");
      await expect(here).toContainText("No. 02");
    }
    await expect(page).toHaveURL(/\/projects$/);
  });

  test("a catalogue entry is one room with numbered guide stops", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const guide = page.getByRole("navigation", {
      name: "Guide stops in this room",
    });
    const stops = guide.locator("[data-guide-stop]");
    // The label, at least one part of the essay, and the materials.
    expect(await stops.count()).toBeGreaterThanOrEqual(3);
    await expect(stops.first()).toHaveAttribute("href", "#the-work");
    await expect(stops.last()).toHaveAttribute("href", "#materials");
    // The walk-round control arrives with the driver; it moves the marker.
    const walkRound = guide.getByRole("slider");
    await expect(walkRound).toBeVisible();
    await walkRound.focus();
    await page.keyboard.press("End");
    await expect(stops.last()).toHaveAttribute("aria-current", "location");
    await stops.first().click();
    await expect(stops.first()).toHaveAttribute("aria-current", "location");
  });

  test("dragging the room itself walks round the work", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const guide = page.getByRole("navigation", {
      name: "Guide stops in this room",
    });
    const walkRound = guide.getByRole("slider");
    await expect(walkRound).toBeVisible();
    const before = Number(await walkRound.inputValue());
    const room = page.locator(isMobile ? "#orbit-band" : "#orbit-room");
    await expect(room).toHaveAttribute("data-orbit-ready", "");
    // A vertical swipe stays the page's scroll.
    await expect(room).toHaveCSS("touch-action", "pan-y");
    const box = await room.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    if (isMobile) {
      // A sideways finger drag across the band, as pointer events.
      await room.evaluate(
        (el, at) => {
          const fire = (type: string, x: number) =>
            el.dispatchEvent(
              new PointerEvent(type, {
                bubbles: true,
                pointerId: 7,
                pointerType: "touch",
                isPrimary: true,
                button: 0,
                clientX: x,
                clientY: at.y,
              })
            );
          fire("pointerdown", at.x);
          for (let i = 1; i <= 8; i++) fire("pointermove", at.x + i * 20);
          fire("pointerup", at.x + 160);
        },
        { x: box.x + box.width * 0.2, y: box.y + box.height / 2 }
      );
    } else {
      await expect(room).toHaveCSS("cursor", "grab");
      // The right of the stage, clear of the wall texts.
      const x = box.x + box.width * 0.7;
      const y = box.y + box.height * 0.45;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 240, y + 6, { steps: 8 });
      await page.mouse.up();
    }
    await expect
      .poll(async () => Number(await walkRound.inputValue()))
      .toBeGreaterThan(before);
  });

  test("the first drag back toward the doorway moves the room too", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the mouse drag; the finger is covered above");
    await gotoSettled(page, "/projects/infinitunes");
    const walkRound = page
      .getByRole("navigation", { name: "Guide stops in this room" })
      .getByRole("slider");
    const room = page.locator("#orbit-room");
    await expect(room).toHaveAttribute("data-orbit-ready", "");
    const before = Number(await walkRound.inputValue());
    // From the first stop there is room to walk back as well as on.
    expect(before).toBeGreaterThanOrEqual(20);
    const box = await room.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    const x = box.x + box.width * 0.8;
    const y = box.y + box.height * 0.45;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 240, y + 6, { steps: 8 });
    await page.mouse.up();
    await expect
      .poll(async () => Number(await walkRound.inputValue()))
      .toBeLessThan(before - 10);
  });

  test.describe("on a tablet, by finger", () => {
    test.use({ viewport: { width: 1024, height: 768 }, hasTouch: true });

    test("a tap on a guide stop after a finger drag across the plan lands first time", async ({
      page,
      isMobile,
    }) => {
      test.skip(isMobile, "the tablet plan is the desktop project's");
      await gotoSettled(page, "/projects/infinitunes");
      const surface = page.locator("[data-guide-surface]:visible").first();
      await expect(surface).toBeVisible();
      const guide = page.getByRole("navigation", {
        name: "Guide stops in this room",
      });
      await expect(guide.getByRole("slider")).toBeVisible();
      const box = await surface.boundingBox();
      expect(box).not.toBeNull();
      if (!box) return;
      // A finger dragged across the plan, as the browser reports it.
      await surface.evaluate(
        (el, at) => {
          const fire = (type: string, x: number, buttons: number) =>
            el.dispatchEvent(
              new PointerEvent(type, {
                bubbles: true,
                pointerId: 11,
                pointerType: "touch",
                isPrimary: true,
                button: 0,
                buttons,
                clientX: x,
                clientY: at.y,
              })
            );
          fire("pointerdown", at.x, 1);
          for (let i = 1; i <= 8; i++) fire("pointermove", at.x + i * 18, 1);
          fire("pointerup", at.x + 144, 0);
        },
        { x: box.x + box.width * 0.15, y: box.y + box.height * 0.6 }
      );
      // Then one tap on the last stop: it is not eaten by the drag.
      const last = surface.locator("[data-guide-stop]").last();
      const stop = await last.boundingBox();
      expect(stop).not.toBeNull();
      if (!stop) return;
      await page.touchscreen.tap(
        stop.x + stop.width / 2,
        stop.y + stop.height / 2
      );
      await expect(last).toHaveAttribute("aria-current", "location");
      await expect(page.locator("#materials")).toBeFocused();
    });
  });

  test("the floor plan leaflet unfolds with a dot where you stand", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const toggle = page.getByRole("button", { name: "Plan" });
    await expect(toggle).toBeVisible({ timeout: 15_000 });
    await toggle.click();
    const plan = page.getByRole("navigation", { name: "Floor plan" });
    await expect(plan).toBeVisible();
    await expect(plan.locator("a[aria-current='page']")).toHaveAttribute(
      "href",
      "/work"
    );
    await page.keyboard.press("Escape");
    await expect(plan).toBeHidden();
  });

  test("the 404 is the empty bay past the last work", async ({ page }) => {
    await page.goto("/no-such-room");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "empty"
    );
    await expect(
      page.getByRole("navigation", { name: "Floor plan" }).getByRole("link")
    ).toHaveCount(8);
  });

  test("paper leaves the rooms off", async ({ page, isMobile }) => {
    test.skip(isMobile, "print does not depend on the device");
    await gotoSettled(page, "/projects/infinitunes");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-scene-slot]").first()).toBeHidden();
    await expect(
      page.getByRole("heading", { level: 1, name: "Infinitunes" })
    ).toBeVisible();
  });
});
