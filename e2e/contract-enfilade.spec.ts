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
