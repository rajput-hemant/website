import { expect, type Locator, type Page } from "@playwright/test";

type Point = { x: number; y: number };

/**
 * Real touch input through the browser (CDP `Input.dispatchTouchEvent`),
 * not synthetic pointer events, so a native range's own touch handling and
 * the page's scrolling both take part, as on a phone.
 */
async function touchSession(page: Page) {
  const cdp = await page.context().newCDPSession(page);
  const send = (
    type: "touchStart" | "touchMove" | "touchEnd",
    touchPoints: Point[]
  ) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  return { cdp, send };
}

/** A finger from `from` to `to` in `steps` moves, then lifted. */
export async function touchSwipe(
  page: Page,
  from: Point,
  to: Point,
  steps = 8
) {
  const { cdp, send } = await touchSession(page);
  await send("touchStart", [from]);
  for (let i = 1; i <= steps; i++) {
    await send("touchMove", [
      {
        x: from.x + ((to.x - from.x) * i) / steps,
        y: from.y + ((to.y - from.y) * i) / steps,
      },
    ]);
    await page.waitForTimeout(25);
  }
  await send("touchEnd", []);
  await cdp.detach();
  // Let a fling settle before reading the page.
  await page.waitForTimeout(400);
}

/** A tap at `at`. */
export async function touchTap(page: Page, at: Point) {
  const { cdp, send } = await touchSession(page);
  await send("touchStart", [at]);
  await page.waitForTimeout(50);
  await send("touchEnd", []);
  await cdp.detach();
  await page.waitForTimeout(300);
}

/**
 * The phone contract for a range: an upright swipe that starts on it
 * scrolls the page and leaves its value alone; a sideways drag and a tap
 * both set it. `read` returns the value as shown.
 */
export async function expectSwipeScrollsRange(
  page: Page,
  range: Locator,
  read: () => Promise<string | null>
) {
  await range.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(300);
  const box = await range.boundingBox();
  expect(box).not.toBeNull();
  const b = box ?? { x: 0, y: 0, width: 0, height: 0 };
  const before = await read();
  const scrolled = await page.evaluate(() => window.scrollY);
  const start = { x: b.x + b.width * 0.3, y: b.y + b.height / 2 };
  await touchSwipe(page, start, { x: start.x, y: start.y - 180 });
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(
    scrolled + 40
  );
  expect(await read()).toBe(before);

  const next = await range.boundingBox();
  const n = next ?? b;
  const from = { x: n.x + n.width * 0.3, y: n.y + n.height / 2 };
  await touchSwipe(page, from, { x: from.x + n.width * 0.4, y: from.y + 3 });
  const dragged = await read();
  expect(dragged).not.toBe(before);

  await touchTap(page, { x: n.x + n.width * 0.9, y: n.y + n.height / 2 });
  expect(await read()).not.toBe(dragged);
}
