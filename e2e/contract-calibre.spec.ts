import { expect, test, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";
import { touchSwipe } from "./support/touch";

// The showcase contract on Calibre: the parts list under the register is the
// server-rendered list, and axe also reads the inner pages rebuilt for it.
editionContract("calibre", {
  axePaths: [
    "/",
    "/projects",
    "/projects/infinitunes",
    "/work",
    "/about",
    "/now",
    "/ask",
    "/resume",
    "/lab",
  ],
});

// Calibre's own showcase: the crown turns the register, screws lift bridges,
// the service record winds, the bench tray shows where a tool is used, the
// nav is hour marks on the case, and paper leaves the case off.
test.beforeEach(({}, testInfo) => {
  test.skip(editionFromTestInfo(testInfo) !== "calibre", "Calibre only");
});

const board = (page: Page) => page.locator("[data-scene-slot]").first();

test("the crown turns the register one jewel per detent", async ({ page }) => {
  await gotoSettled(page, "/projects");
  const crown = page.getByRole("slider", {
    name: "Turn the crown to choose a jewel",
  });
  await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 01 of \d+/);
  await crown.focus();
  await page.keyboard.press("ArrowRight");
  await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 02 of \d+/);
  // The movement turns with the bezel: the board names dial position 1.
  await expect(board(page)).toHaveAttribute(
    "data-scene-board",
    /^\d+:2:d1(?::|$)/
  );
  await page.getByRole("button", { name: "Turn back" }).click();
  await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 01 of \d+/);
});

test("a screw lifts its bridge, and every bridge can be lifted and reseated", async ({
  page,
}) => {
  await gotoSettled(page, "/projects/infinitunes");
  const triggers = page.locator("[data-voice='ratchet'][aria-expanded]");
  await expect(triggers.first()).toHaveAttribute("aria-expanded", "true");
  const second = triggers.nth(1);
  await expect(second).toHaveAttribute("aria-expanded", "false");
  await second.click();
  await expect(second).toHaveAttribute("aria-expanded", "true");
  // Both bridges off: bits 0 and 1 of the board's open mask.
  await expect(board(page)).toHaveAttribute("data-scene-board", /:o3(?::|$)/);
  await expect(page.getByRole("button", { name: "Reassemble" })).toBeVisible();
  await page.getByRole("button", { name: "Reassemble" }).click();
  await expect(triggers.first()).toHaveAttribute("aria-expanded", "false");
  await expect(
    page.getByRole("button", { name: "Lift every bridge" })
  ).toBeVisible();
});

test("the service record winds back through the months", async ({ page }) => {
  await gotoSettled(page, "/work");
  const hand = page.getByRole("slider", {
    name: "Wind the service record through the months",
  });
  const panel = page.locator("[data-wind-panel]");
  const before = await panel.innerText();
  const valueBefore = await hand.getAttribute("aria-valuetext");
  await page.getByRole("button", { name: "A year back" }).click();
  await expect(hand).not.toHaveAttribute("aria-valuetext", valueBefore ?? "");
  await expect(panel).not.toHaveText(before);
  await page.getByRole("button", { name: "To this month" }).click();
  await expect(hand).toHaveAttribute("aria-valuetext", valueBefore ?? "");
});

test("a tool on the bench tray shows the jewels it is set in", async ({
  page,
}) => {
  await gotoSettled(page, "/about");
  const tool = page.locator(".bench-tool[data-set]").first();
  await tool.click();
  await expect(tool).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.locator("[aria-live='polite'] a[href^='/projects/']").first()
  ).toBeVisible();
});

test("the nav marks the current page with its lume pip", async ({ page }) => {
  await gotoSettled(page, "/work");
  const current = page
    .getByRole("navigation", { name: "Primary" })
    .locator("a[aria-current='page']");
  await expect(current).toHaveCount(1);
  await expect(current).toHaveAttribute("href", "/work");
  await expect(current.locator(".lume[data-on]")).toHaveCount(1);
});

test("the 404 is the register's empty setting", async ({ page }) => {
  await page.goto("/no-such-page");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "stopped"
  );
  await expect(page.locator(".register-empty")).toHaveCount(1);
});

test("paper leaves the case and its frame off", async ({ page, isMobile }) => {
  test.skip(isMobile, "print does not depend on the device");
  await gotoSettled(page, "/projects/infinitunes");
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-bezel]").first()).toBeHidden();
  await expect(page.locator(".case-window")).toBeHidden();
});

test("a finger held on the movement brings up the loupe; a swipe does not", async ({
  page,
}) => {
  await gotoSettled(page, "/projects/infinitunes");
  const live = await page
    .locator("[data-bezel] [data-scene-live]")
    .first()
    .waitFor({ timeout: 15_000 })
    .then(() => true)
    .catch(() => false);
  test.skip(!live, "the loupe needs the live scene (WebGL)");
  const ring = page.locator(".loupe-ring");
  const touch = (type: string, x: number, y: number) =>
    page.evaluate(
      ({ type, x, y }) => {
        const pane = document.querySelector(".loupe-ring")?.parentElement;
        const target =
          pane?.querySelector("[data-scene-slot]") ?? pane ?? document.body;
        target.dispatchEvent(
          new PointerEvent(type, {
            pointerType: "touch",
            pointerId: 7,
            isPrimary: true,
            clientX: x,
            clientY: y,
            bubbles: true,
          })
        );
      },
      { type, x, y }
    );
  const box = await page.locator(".loupe-ring").evaluate((el) => {
    const r = el.parentElement?.getBoundingClientRect();
    return r ? { x: r.x + r.width / 2, y: r.y + r.height / 2 } : null;
  });
  expect(box).not.toBeNull();
  const { x, y } = box ?? { x: 0, y: 0 };

  // A swipe moves past the slop before the hold completes: no loupe.
  await touch("pointerdown", x, y);
  await touch("pointermove", x, y + 30);
  await page.waitForTimeout(600);
  await expect(ring).not.toHaveAttribute("data-on", "");
  await touch("pointerup", x, y + 30);

  // A hold brings it up, it follows the finger, and lifting puts it away.
  // A slow device may have stepped the scene down to its poster by now,
  // and the poster has no loupe.
  const stillLive = await page
    .locator("[data-bezel] [data-scene-live]")
    .count();
  test.skip(stillLive === 0, "the scene stepped down to its poster");
  await touch("pointerdown", x, y);
  await expect(ring).toHaveAttribute("data-on", "");
  await touch("pointermove", x + 20, y + 10);
  await touch("pointerup", x + 20, y + 10);
  await expect(ring).not.toHaveAttribute("data-on", "");
});

/** Whether `locator`'s box lies inside the viewport. */
const onScreen = async (page: Page, selector: string) => {
  const box = await page.locator(selector).first().boundingBox();
  const size = page.viewportSize();
  if (!box || !size) return false;
  return box.y >= 0 && box.y + box.height <= size.height;
};

test("the register, its crown and the selected jewel share the first screen", async ({
  page,
  isMobile,
}) => {
  await gotoSettled(page, "/projects");
  const turnOn = page.getByRole("button", { name: "Turn on" });
  const box = await turnOn.boundingBox();
  const size = page.viewportSize();
  expect(box && size && box.y + box.height <= size.height).toBeTruthy();
  // The card for the jewel at twelve is in view: in the dial, or between
  // the turn buttons on a narrow case.
  const link = page.getByRole("link", { name: /^Under the loupe/ }).first();
  await expect(link).toBeInViewport();
  if (isMobile) {
    const crown = await page.locator(".register-crown").boundingBox();
    expect(crown && size && crown.x + crown.width <= size.width).toBeTruthy();
  }
});

test("the wound record keeps its dial, reading and buttons on one screen", async ({
  page,
  isMobile,
}) => {
  await gotoSettled(page, "/work");
  await expect(
    page.getByRole("button", { name: "A year back" })
  ).toBeInViewport({
    ratio: 1,
  });
  if (isMobile) {
    await expect(page.locator("[data-wind-readout]")).toBeInViewport();
    await expect(page.locator("[data-wind-readout]")).toContainText(
      "Under the hand"
    );
  } else {
    expect(await onScreen(page, "[data-wind-panel] > p")).toBe(true);
  }
});

test("the rate log beats the movement's own balance", async ({ page }) => {
  await gotoSettled(page, "/now");
  await expect(page.locator("[data-scene-route='now']")).toHaveCount(1);
  await expect(page.locator(".trace-mark[data-tip]").first()).toHaveAttribute(
    "data-tip",
    /\d{4}-\d{2}-\d{2} · /
  );
});

test("the bench tray answers in its own well", async ({ page }) => {
  await gotoSettled(page, "/about");
  const readout = page.locator("[data-bench-readout]");
  const tool = page.locator(".bench-tool[data-set]").first();
  await tool.click();
  await expect(readout.locator("a[href^='/projects/']").first()).toBeVisible();
  await expect(
    readout.locator(".bench-mini-stone[data-on]").first()
  ).toHaveCount(1);
});

test("a crown press released off the crown ends there: hovering back turns nothing", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a mouse press");
  await gotoSettled(page, "/projects");
  const crown = page.getByRole("slider", {
    name: "Turn the crown to choose a jewel",
  });
  const surface = page.locator(".register-crown");
  await surface.scrollIntoViewIfNeeded();
  const box = await surface.boundingBox();
  expect(box).not.toBeNull();
  const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
  const x = b.x + b.width / 2;
  const y = b.y + b.height / 2;
  // A drag on the crown turns it.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 90, { steps: 20 });
  await page.mouse.up();
  await expect(crown).not.toHaveAttribute("aria-valuetext", /^Jewel 01 of/);
  await page.evaluate(() => getSelection()?.removeAllRanges());
  // Press, jump off the crown in one move, release out there. The press
  // follows the pointer while it is held, wherever it goes.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 300, y - 150);
  await page.mouse.up();
  const released = (await crown.getAttribute("aria-valuetext")) ?? "";
  // Back over the crown with no button held: nothing follows the pointer.
  await page.mouse.move(x, y - 30);
  await page.mouse.move(x, y + 30, { steps: 6 });
  await page.mouse.move(x, y - 30, { steps: 6 });
  await expect(crown).toHaveAttribute("aria-valuetext", released);
  expect(await page.evaluate(() => String(getSelection()).length)).toBe(0);
  // And the next press drags as before.
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 60, { steps: 15 });
  await page.mouse.up();
  await expect(crown).not.toHaveAttribute("aria-valuetext", released);
});

test("the band follows the hand from the first degree, wherever it is taken, and settles on release", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a mouse drag");
  await gotoSettled(page, "/projects");
  const caseEl = page.locator("[data-register] > div").first();
  const band = page.locator("[data-register-band]");
  await band.scrollIntoViewIfNeeded();
  const box = await band.boundingBox();
  expect(box).not.toBeNull();
  const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  // On the outer edge of the band, between two stones, at about IX o'clock.
  const r = b.width * 0.485;
  const at = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  };
  const nudge = () =>
    caseEl.evaluate((el) => el.style.getPropertyValue("--nudge").trim());
  const start = at(165);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  // Ten degrees: well short of a stone's share, yet the ring has moved.
  for (let d = 165; d <= 175; d += 2) {
    const p = at(d);
    await page.mouse.move(p.x, p.y);
  }
  await expect(caseEl).toHaveAttribute("data-band-drag", "");
  await expect
    .poll(async () => Math.abs(Number.parseFloat(await nudge()) || 0))
    .toBeGreaterThan(2);
  await page.mouse.up();
  await expect(caseEl).not.toHaveAttribute("data-band-drag", "");
  await expect.poll(nudge).toBe("");
});

test("a band drag that starts on a stone turns the band; a click on a stone still selects it", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "a mouse drag");
  await gotoSettled(page, "/projects");
  const crown = page.getByRole("slider", {
    name: "Turn the crown to choose a jewel",
  });
  const band = page.locator("[data-register-band]");
  await band.scrollIntoViewIfNeeded();
  const count = Number(await crown.getAttribute("aria-valuemax")) + 1;
  test.skip(count < 3, "needs a few stones");
  const box = await band.boundingBox();
  expect(box).not.toBeNull();
  const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
  const cx = b.x + b.width / 2;
  const cy = b.y + b.height / 2;
  // On the stones' ring: the press lands on the stone at XII.
  const r = b.width * 0.062 * 7.18;
  const at = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r };
  };
  const stone = page.locator(".register-stone[data-current]");
  const start = at(-90);
  expect(
    await page.evaluate(
      ({ x, y }) =>
        document.elementFromPoint(x, y)?.closest(".register-stone") !== null,
      start
    )
  ).toBe(true);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  // Anticlockwise, a stone and a half: the next jewel comes up to XII.
  const turn = (360 / count) * 1.4;
  for (let d = 0; d <= turn; d += 3) {
    const p = at(-90 - d);
    await page.mouse.move(p.x, p.y);
  }
  await page.mouse.up();
  await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 02 of/);
  // The click after the drag was the drag's, not the stone's.
  await expect(stone).toHaveCount(1);
  // A plain click on another stone turns it to XII.
  await page.locator(".register-stone").nth(2).click();
  await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 03 of/);
});

test.describe("calibre: the band under a finger", () => {
  test("a sideways swipe turns a stone per stone's width, as the finger moves", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a finger");
    await gotoSettled(page, "/projects");
    const crown = page.getByRole("slider", {
      name: "Turn the crown to choose a jewel",
    });
    const band = page.locator("[data-register-band]");
    await band.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await page.waitForTimeout(300);
    const count = Number(await crown.getAttribute("aria-valuemax")) + 1;
    test.skip(count < 3, "needs a few stones");
    const box = await band.boundingBox();
    expect(box).not.toBeNull();
    const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
    const r = b.width * 0.062 * 7.18;
    const stonePx = (2 * Math.PI * r) / count;
    const from = { x: b.x + b.width / 2, y: b.y + b.height / 2 - r };
    // A stone and a bit to the left: one stone, not four.
    await touchSwipe(page, from, { x: from.x - stonePx * 1.3, y: from.y }, 12);
    await expect(crown).toHaveAttribute("aria-valuetext", /^Jewel 02 of/);
  });
});

test("Ask's caseback sits beside the book in the first screen", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "the two-column first screen");
  await gotoSettled(page, "/ask");
  const book = await page
    .getByRole("region", { name: "Ask a question" })
    .boundingBox();
  const caseback = await page
    .locator("figure:has(.caseback)")
    .first()
    .boundingBox();
  expect(book).not.toBeNull();
  expect(caseback).not.toBeNull();
  const viewport = page.viewportSize()?.height ?? 900;
  expect(caseback?.y ?? viewport).toBeLessThan(viewport);
  expect(caseback?.x ?? 0).toBeGreaterThan(
    (page.viewportSize()?.width ?? 0) / 2
  );
  expect(book?.y ?? viewport).toBeLessThan(viewport);
});

test("paper gets each bridge's words once and no screen instructions", async ({
  page,
  isMobile,
}, testInfo) => {
  test.skip(isMobile, "print layout does not depend on the device");
  test.skip(editionFromTestInfo(testInfo) !== "calibre", "Calibre-only UI");
  await gotoSettled(page, `/projects/${projects[0]?.slug ?? ""}`);
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText(/Unscrew one and it/)).toBeHidden();
  await expect(
    page.locator("figure", { has: page.locator("[data-bezel]") })
  ).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await gotoSettled(page, "/about");
  await page.emulateMedia({ media: "print" });
  await expect(page.getByText(/Point at a tool, or press it/)).toBeHidden();
});
