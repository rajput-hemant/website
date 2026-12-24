import { expect, test, type Page } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, on the shared ProjectList the fan is built from.
editionContract("ebru", { listSelector: "[data-project-list]" });

/** A real touch drag (touchstart, moves, touchend), as a finger sends it. */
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

/** Every ink's outline in the dish, to see whether anything combed it. */
const inkPaths = (page: Page, scope: string) =>
  page
    .locator(`${scope} [data-dish-inks] path`)
    .evaluateAll((paths) => paths.map((p) => p.getAttribute("d")).join("|"));

test.describe("Ebru: the pointer rules", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ebru", "Ebru only");
  });

  test("a tap on the dish after a touch comb still drops ink", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Touch only");
    await gotoSettled(page, "/about");
    const dish = page.locator(".eb-pots-dish .eb-dish");
    await expect(dish).toHaveAttribute("data-dish-live", "");
    const svg = dish.locator("svg[data-dish]");
    await svg.scrollIntoViewIfNeeded();
    const box = await svg.boundingBox();
    if (!box) throw new Error("no dish");
    const inks = dish.locator("[data-dish-inks] path");
    const y = box.y + box.height / 2;
    await touchDrag(
      page,
      { x: box.x + box.width * 0.2, y },
      { x: box.x + box.width * 0.8, y }
    );
    await expect(dish.getByRole("status")).toContainText("1 pass of the comb");
    const before = await inks.count();
    await page.touchscreen.tap(box.x + box.width * 0.5, y);
    await expect(inks).toHaveCount(before + 1);
  });

  test("a press on the dish released off it leaves it: a hover then combs nothing", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse only");
    await gotoSettled(page, "/about");
    const dish = page.locator(".eb-pots-dish .eb-dish");
    await expect(dish).toHaveAttribute("data-dish-live", "");
    const svg = dish.locator("svg[data-dish]");
    await svg.scrollIntoViewIfNeeded();
    const box = await svg.boundingBox();
    if (!box) throw new Error("no dish");
    const inks = dish.locator("[data-dish-inks] path");
    const count = await inks.count();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    // Press, leave the dish before any move, release far off it.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, box.y - 120, { steps: 4 });
    await page.mouse.up();
    const settled = await inkPaths(page, ".eb-pots-dish");
    // Back over the dish with no button held.
    for (let i = 0; i <= 8; i++) {
      await page.mouse.move(box.x + box.width * (0.2 + i * 0.075), y);
    }
    await page.waitForTimeout(300);
    expect(await inkPaths(page, ".eb-pots-dish")).toBe(settled);
    await expect(inks).toHaveCount(count);
    expect(await page.evaluate(() => getSelection()?.toString() ?? "")).toBe(
      ""
    );
  });

  test("a tap on a blade after a touch spread still pulls it free", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Touch only");
    await gotoSettled(page, "/projects");
    const fan = page.locator("[data-eb-fan]");
    await expect(fan).toHaveAttribute("data-fan-live", "");
    const range = page.getByRole("slider", { name: "Spread the fan" });
    const before = Number(await range.inputValue());
    const box = await fan.boundingBox();
    if (!box) throw new Error("no fan");
    const y = box.y + box.height * 0.8;
    await touchDrag(
      page,
      { x: box.x + box.width * 0.75, y },
      { x: box.x + box.width * 0.3, y }
    );
    await expect
      .poll(async () => Number(await range.inputValue()))
      .not.toBe(before);
    const blade = fan.locator(".eb-blade").last();
    await blade.locator("[data-project-link]").tap();
    await expect(blade).toHaveAttribute("data-pulled", "");
    expect(new URL(page.url()).pathname).toBe("/projects");
  });

  test("a press on the fan released off it ends the spread: a hover then moves nothing", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse only");
    await gotoSettled(page, "/projects");
    const fan = page.locator("[data-eb-fan]");
    await expect(fan).toHaveAttribute("data-fan-live", "");
    const range = page.getByRole("slider", { name: "Spread the fan" });
    const box = await fan.boundingBox();
    if (!box) throw new Error("no fan");
    const x = box.x + box.width * 0.5;
    const y = box.y + box.height * 0.6;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, box.y - 60, { steps: 3 });
    await page.mouse.up();
    const after = await range.inputValue();
    for (let i = 0; i <= 8; i++) {
      await page.mouse.move(box.x + box.width * (0.1 + i * 0.1), y);
    }
    await page.waitForTimeout(300);
    expect(await range.inputValue()).toBe(after);
    expect(new URL(page.url()).pathname).toBe("/projects");
  });
});

test.describe("Ebru: the rack, the fan and the recipe", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ebru", "Ebru only");
  });

  test("the rack has a pot for every page, and the brush stands in the current one", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const rack = page.locator(".eb-rack");
    const pots = rack.locator(".eb-pot-link");
    await expect(pots).toHaveCount(7);
    const current = rack.locator('.eb-pot-link[aria-current="page"]');
    await expect(current).toHaveCount(1);
    await expect(current).toHaveAttribute("href", "/about");
    await expect(current.locator(".eb-brush")).toBeVisible();
  });

  test("the fan is one ordered list, walked with the arrow keys", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const fan = page.locator("[data-eb-fan]");
    await expect(fan).toHaveAttribute("data-fan-live", "");
    const links = fan.locator("[data-project-link]");
    const count = await links.count();
    expect(count).toBeGreaterThan(2);

    await links.first().focus();
    await expect(fan.locator(".eb-blade").first()).toHaveAttribute(
      "data-lift",
      ""
    );
    await page.keyboard.press("ArrowRight");
    await expect(links.nth(1)).toBeFocused();
    await expect(fan.locator(".eb-blade").nth(1)).toHaveAttribute(
      "data-lift",
      ""
    );
    // The reading beside the fan follows the lifted blade.
    await expect(page.locator('[data-reading="1"]')).toHaveAttribute(
      "data-show",
      ""
    );
    await page.keyboard.press("End");
    await expect(links.nth(count - 1)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(links.first()).toBeFocused();
  });

  test("the spread is a native range that fans the blades", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const range = page.getByRole("slider", { name: "Spread the fan" });
    const fan = page.locator("[data-eb-fan]");
    const last = fan.locator(".eb-blade").last();
    const angle = () => last.evaluate((el) => getComputedStyle(el).rotate);
    const open = await angle();
    await range.focus();
    await page.keyboard.press("Home");
    await expect(fan).toHaveAttribute("style", /--spread:\s*0\.12/);
    await expect.poll(angle).not.toBe(open);
  });

  test("a drag that starts on a blade's name spreads the fan, and opens nothing", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Mouse drag");
    await gotoSettled(page, "/projects");
    const fan = page.locator("[data-eb-fan]");
    await expect(fan).toHaveAttribute("data-fan-live", "");
    const range = page.getByRole("slider", { name: "Spread the fan" });
    await range.focus();
    await page.keyboard.press("End");
    await range.blur();
    const before = Number(await range.inputValue());
    // Press on the last blade's link (its named tip), then drag sideways.
    const box = await fan
      .locator(".eb-blade")
      .last()
      .locator("[data-project-link]")
      .boundingBox();
    if (!box) throw new Error("no blade link");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.evaluate(() => {
      document.addEventListener("dragstart", () => {
        document.documentElement.dataset.nativeDrag = "";
      });
    });
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) await page.mouse.move(x - i * 30, y);
    await page.mouse.up();
    await expect
      .poll(async () => Number(await range.inputValue()))
      .toBeLessThan(before - 0.3);
    expect(new URL(page.url()).pathname).toBe("/projects");
    await expect(page.locator("html")).not.toHaveAttribute(
      "data-native-drag",
      ""
    );
  });

  test("a touch pulls a blade free first, and opens it on the second", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Touch only");
    await gotoSettled(page, "/projects");
    const fan = page.locator("[data-eb-fan]");
    await expect(fan).toHaveAttribute("data-fan-live", "");
    const blade = fan.locator(".eb-blade").last();
    const link = blade.locator("[data-project-link]");
    const href = (await link.getAttribute("href")) ?? "";
    await link.tap();
    await expect(blade).toHaveAttribute("data-pulled", "");
    expect(new URL(page.url()).pathname).toBe("/projects");
    await link.tap();
    await page.waitForURL((url) => url.pathname === href);
  });

  test("the recipe marks the step being read, and the sheet can be pulled", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    const steps = page.locator(".eb-step");
    await expect(steps).toHaveCount(5);
    for (const kind of ["ground", "comb", "pull"]) {
      await page.evaluate((id) => {
        document.getElementById(id)?.scrollIntoView({ block: "center" });
      }, `step-${kind}`);
      await expect(page.locator(`#step-${kind}`)).toHaveAttribute(
        "aria-current",
        "step"
      );
    }
    await expect(page.locator('.eb-step[aria-current="step"]')).toHaveCount(1);
    // The book's own sheet stands at the last step, live bath or not.
    await expect(page.locator("#step-pull .eb-tipped").first()).toBeVisible();
    // The still bath's note is said only once a device stepped it down.
    await expect(page.locator(".eb-still-note")).toBeHidden();
  });

  test("with motion off the recipe still reads in full, and nothing is pulled live", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects/calculator");
    await expect(page.locator(".eb-step")).toHaveCount(5);
    // No live bench: the sheet is pulled as the book keeps it, from the
    // painted plate, so the reader can still take one away.
    await expect(
      page.locator(".eb-live-only").getByRole("button", {
        name: "Pull the sheet",
      })
    ).toBeHidden();
    await expect(
      page.locator(".eb-still-only").getByRole("button", {
        name: "Pull the sheet",
      })
    ).toBeVisible();
  });

  test("the resume never shows a local address", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("main")).not.toContainText("localhost");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("main")).not.toContainText("localhost");
  });

  test("the test dish takes a drop where it is clicked, and from the keyboard", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const dish = page.locator(".eb-pots-dish .eb-dish");
    await expect(dish).toHaveAttribute("data-dish-live", "");
    const inks = dish.locator("[data-dish-inks] path");
    const before = await inks.count();
    expect(before).toBeGreaterThan(0);
    await dish.locator("svg").scrollIntoViewIfNeeded();
    await dish.locator("svg").click({ position: { x: 60, y: 60 } });
    await expect(inks).toHaveCount(before + 1);
    // Another pot, dropped from its button.
    const pots = dish.getByRole("group", { name: "Pots" }).getByRole("button");
    await pots.nth(1).click();
    await expect(pots.nth(1)).toHaveAttribute("aria-pressed", "true");
    await dish.getByRole("button", { name: /^Drop / }).click();
    await expect(inks).toHaveCount(before + 2);
    await expect(dish.getByRole("status")).toContainText("2 drops");
    await dish.getByRole("button", { name: "Skim it clean" }).click();
    await expect(inks).toHaveCount(before);
  });

  test("the bench board floats rings the width of the bench, and takes a drop", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const board = page.locator(".eb-bench-board");
    await expect(board).toHaveAttribute("data-dish-live", "");
    const inks = board.locator("[data-dish-inks] path");
    const before = await inks.count();
    await board.getByRole("button", { name: /^Drop / }).click();
    await expect(inks).toHaveCount(before + 1);
    // The strip runs the bench's full width.
    const [tray, bench] = await Promise.all([
      board.locator(".eb-dish-tray").boundingBox(),
      page.locator(".eb-bench").boundingBox(),
    ]);
    expect(Math.round(tray?.width ?? 0)).toBe(Math.round(bench?.width ?? 1));
  });

  test("a hand passing the drying line swings a sheet, and it settles", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Pointer hover");
    await gotoSettled(page, "/work");
    const sheet = page.locator(".eb-hung-sheet").first();
    await sheet.scrollIntoViewIfNeeded();
    // The air arrives once idle.
    await page.waitForTimeout(500);
    const box = await sheet.boundingBox();
    if (!box) throw new Error("no sheet");
    await page.mouse.move(box.x + 20, box.y + 4);
    await page.mouse.move(box.x + box.width / 2, box.y + box.height - 4, {
      steps: 4,
    });
    await expect
      .poll(() => sheet.evaluate((el) => el.style.getPropertyValue("--sway")))
      .not.toBe("");
    await page.mouse.move(0, 0);
    await expect
      .poll(() => sheet.evaluate((el) => el.style.getPropertyValue("--sway")), {
        timeout: 6000,
      })
      .toBe("");
  });

  test("a missing page is the fan's empty state, with every page on a blank card", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-sheet");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "No sheet in the fan" })
    ).toBeVisible();
    const cards = page
      .getByRole("navigation", { name: "Every page of the book" })
      .getByRole("link");
    await expect(cards).toHaveCount(8);
  });
});

test.describe("Ebru: paper, hosts and hints", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ebru", "Ebru only");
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
    const sizes = await page.locator(".eb-cv").evaluate((sheet) => {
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

  test("a project prints its Fig. 1 with motion on, the live bath over it or not", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/calculator");
    // Give the live bath (where this browser has WebGL) time to arrive
    // over the poster; without it the poster is pulled as usual.
    await expect
      .poll(
        () =>
          page.evaluate(
            () => document.documentElement.dataset.ebBath !== undefined
          ),
        { timeout: 15_000 }
      )
      .toBe(true)
      .catch(() => undefined);
    await page.emulateMedia({ media: "print" });
    const plate = page.locator(".eb-recipe-bath");
    await expect(plate).toBeVisible();
    // A painted sheet is paper or ink everywhere: its middle is neither
    // clear nor the black of a dropped buffer.
    const painted = await plate.evaluate((box) => {
      const shown = [...box.querySelectorAll("canvas")].filter(
        (c) => c.getClientRects().length > 0 && c.width > 0 && c.height > 0
      );
      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return false;
      return shown.some((c) => {
        probe.clearRect(0, 0, 1, 1);
        probe.drawImage(
          c,
          Math.floor(c.width / 2),
          Math.floor(c.height / 2),
          1,
          1,
          0,
          0,
          1,
          1
        );
        const [r = 0, g = 0, b = 0, a = 0] = probe.getImageData(
          0,
          0,
          1,
          1
        ).data;
        return a > 0 && r + g + b > 0;
      });
    });
    expect(painted).toBe(true);
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    expect(pdf.byteLength).toBeGreaterThan(0);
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
