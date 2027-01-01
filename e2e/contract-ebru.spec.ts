import { expect, test, type Page } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, on the shared ProjectList the fan is built from.
editionContract("ebru", { listSelector: "[data-project-list]" });

/** The resume's comb rack, opened where it folds (below lg). */
async function openRack(page: Page) {
  const open = page.getByRole("button", { name: "Take a comb down" });
  if (await open.isVisible()) {
    await open.click();
    await expect(
      page.getByRole("button", { name: "Hang the combs back up" })
    ).toHaveAttribute("aria-expanded", "true");
  }
}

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

test.describe("Ebru: the tool rest, the comb rack and the pattern book", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "ebru", "Ebru only");
  });

  test("the home bath's tools lie on a rest, and one picked up is in hand", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const rest = page.locator(".eb-rest");
    // Three tools and, at the rail's end, a fresh sheet to pull again.
    await expect(rest.locator(".eb-rest-tool")).toHaveCount(4);
    await expect(
      rest.getByRole("button", { name: "Pull again" })
    ).toBeAttached();
    // One set of controls: the rest is the bath's, no second row by it.
    await expect(page.locator(".eb-bath .eb-live-hint")).toHaveCount(0);
    const live = await rest
      .and(page.locator("[data-rest-live]"))
      .waitFor({ timeout: 20_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!live, "No live bath in this browser");
    const comb = rest.getByRole("button", { name: "Comb", exact: true });
    await comb.click();
    await expect(comb).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".eb-stage").first()).toHaveAttribute(
      "data-held",
      "comb"
    );
    await expect(rest.locator("[aria-live]")).toContainText("comb is in hand");
    // The keyboard uses the tool in hand once; Escape there puts it back
    // and leaves the focus on the tool.
    const use = rest.getByRole("button", { name: "Draw it through" });
    await use.focus();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(comb).toHaveAttribute("aria-pressed", "false");
    await expect(comb).toBeFocused();
    await expect(use).toHaveCount(0);
    await comb.click();
    // Another tool takes its place; a second press puts it back.
    const drops = rest.getByRole("button", { name: "Drops", exact: true });
    await drops.click();
    await expect(comb).toHaveAttribute("aria-pressed", "false");
    await expect(drops).toHaveAttribute("aria-pressed", "true");
    await drops.click();
    await expect(drops).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".eb-stage").first()).not.toHaveAttribute(
      "data-held",
      /./
    );
    // Escape puts a tool back too.
    await comb.click();
    await page.keyboard.press("Escape");
    await expect(comb).toHaveAttribute("aria-pressed", "false");
  });

  test("the rest lies in the first screen, under the bath, on laptops and phones", async ({
    page,
    isMobile,
  }) => {
    // Wide screens down to a laptop's window under its browser bars;
    // phones from short (browser bars showing) to tall.
    const sizes = isMobile
      ? [
          page.viewportSize() ?? { width: 390, height: 844 },
          { width: 390, height: 664 },
          { width: 375, height: 667 },
          { width: 360, height: 640 },
          { width: 412, height: 915 },
          { width: 430, height: 932 },
        ]
      : [
          { width: 1440, height: 900 },
          { width: 1366, height: 768 },
          { width: 1280, height: 720 },
          { width: 1024, height: 768 },
          { width: 1366, height: 657 },
          { width: 1100, height: 620 },
        ];
    await gotoSettled(page, "/");
    for (const size of sizes) {
      await page.setViewportSize(size);
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect
        .poll(async () => {
          const rail = await page.locator(".eb-rest-rail").boundingBox();
          return (rail?.y ?? 0) + (rail?.height ?? 0);
        })
        .toBeLessThanOrEqual(size.height);
      const rail = await page.locator(".eb-rest-rail").boundingBox();
      const stage = await page
        .locator(".eb-bath .eb-stage")
        .first()
        .boundingBox();
      expect(rail?.y ?? 0).toBeGreaterThan(
        (stage?.y ?? 0) + (stage?.height ?? 0)
      );
    }
  });

  test("a tool picked up while the bath is made ready is in hand when it arrives", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const rest = page.locator(".eb-rest");
    const stylus = rest.getByRole("button", { name: "Stylus", exact: true });
    // The first press the page can hear (a press before hydration is lost
    // on any page): never refused because the bath is not there yet.
    await expect(async () => {
      if ((await stylus.getAttribute("aria-pressed")) !== "true")
        await stylus.click({ timeout: 2000 });
      await expect(stylus).toHaveAttribute("aria-pressed", "true", {
        timeout: 500,
      });
    }).toPass({ timeout: 20_000 });
    const live = await rest
      .and(page.locator("[data-rest-live]"))
      .waitFor({ timeout: 30_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!live, "No live bath in this browser");
    await expect(stylus).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".eb-stage").first()).toHaveAttribute(
      "data-held",
      "stylus"
    );
    await page.keyboard.press("Escape");
  });

  test("on a narrow phone every pot stands on the screen, none cut at its edge", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Phones only");
    for (const width of [390, 375, 360]) {
      await page.setViewportSize({ width, height: 700 });
      await page.goto("/");
      const fit = await page
        .locator(".eb-shelf")
        .evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(fit).toBeLessThanOrEqual(0);
    }
  });

  test("while the live bath is made ready the tools wait drawn as tools", async ({
    page,
  }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const rest = page.locator(".eb-rest");
    await rest.waitFor();
    // Read in one go, so the bath cannot arrive between the reads.
    const seen = await rest.evaluate((el) => ({
      live: el.hasAttribute("data-rest-live"),
      kept: el.hasAttribute("data-rest-kept"),
      opacity: getComputedStyle(el.querySelector(".eb-rest-tool") ?? el)
        .opacity,
      says: el instanceof HTMLElement ? el.innerText : "",
    }));
    if (!seen.live && !seen.kept) {
      expect(seen.opacity).toBe("1");
      expect(seen.says).not.toContain("kept still");
    }
  });

  test("with motion off the rest says it is kept still from first paint", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "domcontentloaded" });
    const says = page.locator(".eb-rest-says");
    await says.waitFor();
    // Read at once, before the page is live, and again once it is.
    const first = await says.evaluate((el) =>
      el instanceof HTMLElement ? el.innerText : ""
    );
    expect(first).toContain("kept still");
    expect(first).not.toContain("Pick up a tool");
    await gotoSettled(page, "/");
    await expect(says).toContainText("kept still", { useInnerText: true });
    await expect(says).not.toContainText("Pick up a tool", {
      useInnerText: true,
    });
  });

  test("a tool picked up from the keyboard hands the focus to its use", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const rest = page.locator(".eb-rest");
    const live = await rest
      .and(page.locator("[data-rest-live]"))
      .waitFor({ timeout: 20_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!live, "No live bath in this browser");
    const stylus = rest.getByRole("button", { name: "Stylus", exact: true });
    await stylus.focus();
    await page.keyboard.press("Enter");
    const use = rest.getByRole("button", { name: "Draw a line" });
    await expect(use).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(stylus).toBeFocused();
    await expect(stylus).toHaveAttribute("aria-pressed", "false");
  });

  test("the rest runs the bath's width, and a tool in hand leaves its place on it", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const rest = page.locator(".eb-rest");
    const [r, stage] = await Promise.all([
      rest.locator(".eb-rest-rail").boundingBox(),
      page.locator(".eb-bath .eb-stage").first().boundingBox(),
    ]);
    expect(r?.width ?? 0).toBeGreaterThan((stage?.width ?? 0) * 0.95);
    const live = await rest
      .and(page.locator("[data-rest-live]"))
      .waitFor({ timeout: 20_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!live, "No live bath in this browser");
    const comb = rest.getByRole("button", { name: "Comb", exact: true });
    await comb.click();
    await expect(comb).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(() =>
        comb
          .locator(".eb-rest-art")
          .evaluate((el) => Number(getComputedStyle(el).opacity))
      )
      .toBeLessThan(0.5);
    await comb.click();
  });

  test("a bath stepped down to its still plate takes the tools out of hand", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const rest = page.locator(".eb-rest");
    // Mark the page as the step-down does, and hold the mark there.
    await page.evaluate(() => {
      const root = document.documentElement;
      const keep = () => {
        if (root.dataset.ebStill === undefined) root.dataset.ebStill = "";
      };
      new MutationObserver(keep).observe(root, { attributes: true });
      keep();
    });
    await expect(rest.locator(".eb-rest-rail")).toHaveAttribute("inert", "");
    await expect(rest).toContainText("kept still", { useInnerText: true });
  });

  test("with motion off the tools rest as a still picture, out of the tab order", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    const rest = page.locator(".eb-rest");
    await expect(rest.locator(".eb-rest-art")).toHaveCount(4);
    await expect(rest.locator(".eb-rest-art").first()).toBeVisible();
    await expect(rest.locator(".eb-rest-rail")).toHaveAttribute("inert", "");
    await expect(rest).toContainText("kept still", { useInnerText: true });
    // Drawn as a picture, not as tools ready to be taken.
    await expect(rest.locator(".eb-rest-tool").first()).toHaveCSS(
      "opacity",
      "0.55"
    );
    await expect(rest.locator(".eb-rest-name").first()).toBeHidden();
  });

  test("picking up a tool moves nothing below the rest", async ({ page }) => {
    await gotoSettled(page, "/");
    const rest = page.locator(".eb-rest");
    const live = await rest
      .and(page.locator("[data-rest-live]"))
      .waitFor({ timeout: 20_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!live, "No live bath in this browser");
    const height = () =>
      page.evaluate(() => document.documentElement.scrollHeight);
    const before = await height();
    for (const name of ["Stylus", "Comb", "Drops"]) {
      await rest.getByRole("button", { name, exact: true }).click();
      expect(await height()).toBe(before);
    }
  });

  test("the lab prints its board and its whole pattern book on two sheets", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/lab");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const sheets = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(sheets.length).toBe(2);
  });

  test("the comb rack has a comb for each group of skills, drawn from the keyboard", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await openRack(page);
    const rack = page.locator(".eb-combs");
    const combs = rack.locator(".eb-rack-hook");
    expect(await combs.count()).toBeGreaterThan(1);
    await expect(combs.first()).toHaveAttribute("aria-pressed", "true");
    const second = combs.nth(1);
    const tall = () => rack.evaluate((el) => el.getBoundingClientRect().height);
    const height = await tall();
    const name = (await second.locator(".eb-rack-name").innerText()).trim();
    await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await expect(combs.first()).toHaveAttribute("aria-pressed", "false");
    await expect(rack.locator("[aria-live]")).toContainText(name);
    expect(await tall()).toBe(height);
    const stripe = rack.locator(".eb-strip path").nth(12);
    const before = await stripe.getAttribute("d");
    const range = rack.getByRole("slider", { name: "Draw the comb" });
    await range.focus();
    await page.keyboard.press("End");
    await expect(range).toHaveValue("100");
    await expect.poll(() => stripe.getAttribute("d")).not.toBe(before);
    await page.keyboard.press("Home");
    await expect.poll(() => stripe.getAttribute("d")).toBe(before);
  });

  test("the comb in hand parks on the tray at the end of its travel", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await openRack(page);
    const range = page.getByRole("slider", { name: "Draw the comb" });
    await range.focus();
    await page.keyboard.press("End");
    await expect(range).toHaveValue("100");
    const past = await page.locator(".eb-strip").evaluate((strip) => {
      const back = strip.querySelector(".eb-strip-back");
      const rack = strip.closest(".eb-combs");
      if (!back || !rack) throw new Error("no comb");
      return {
        back:
          back.getBoundingClientRect().right -
          strip.getBoundingClientRect().right,
        card:
          Math.max(
            ...[...strip.querySelectorAll(".eb-strip-tip")].map(
              (tip) => tip.getBoundingClientRect().right
            )
          ) - rack.getBoundingClientRect().right,
      };
    });
    expect(past.back).toBeLessThanOrEqual(0);
    expect(past.card).toBeLessThanOrEqual(0);
    // Halfway along the range, the comb is halfway through the strip.
    for (let i = 0; i < 50; i++) await page.keyboard.press("ArrowLeft");
    await expect(range).toHaveValue("50");
    const half = await page.locator(".eb-strip").evaluate((strip) => {
      const tip = strip.querySelector(".eb-strip-tip");
      if (!tip) throw new Error("no comb");
      const s = strip.getBoundingClientRect();
      const t = tip.getBoundingClientRect();
      return (t.left + t.width / 2 - s.left) / s.width;
    });
    expect(Math.abs(half - 0.5)).toBeLessThan(0.03);
  });

  test("a sideways drag draws the comb through the strip; a vertical swipe scrolls", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/resume");
    await openRack(page);
    const strip = page.locator(".eb-strip");
    await strip.scrollIntoViewIfNeeded();
    const box = await strip.boundingBox();
    if (!box) throw new Error("no strip");
    const range = page.getByRole("slider", { name: "Draw the comb" });
    const y = box.y + box.height / 2;
    if (isMobile) {
      const top = await page.evaluate(() => window.scrollY);
      await touchDrag(
        page,
        { x: box.x + box.width / 2, y: box.y + box.height * 0.8 },
        { x: box.x + box.width / 2 + 4, y: box.y + box.height * 0.8 - 160 }
      );
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(top + 40);
      await expect(range).toHaveValue("0");
      const now = await strip.boundingBox();
      if (!now) throw new Error("no strip");
      const ny = now.y + now.height / 2;
      await touchDrag(
        page,
        { x: now.x + 10, y: ny },
        { x: now.x + now.width * 0.7, y: ny + 4 }
      );
    } else {
      await page.mouse.move(box.x + 10, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.7, y, { steps: 8 });
      await page.mouse.up();
    }
    expect(Number(await range.inputValue())).toBeGreaterThan(40);
    if (!isMobile) {
      // Pressed, dragged off and let go there: a hover then draws nothing.
      await page.mouse.move(box.x + 40, box.y + 10);
      await page.mouse.down();
      await page.mouse.move(box.x + 40, box.y - 200, { steps: 4 });
      await page.mouse.up();
      const at = await range.inputValue();
      await page.mouse.move(box.x + box.width * 0.6, y, { steps: 6 });
      await expect(range).toHaveValue(at);
    }
  });

  test("the comb taken down leaves its peg, and a finger's upright swipe on the range scrolls", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/resume");
    await openRack(page);
    const rack = page.locator(".eb-combs");
    const combs = rack.locator(".eb-rack-hook");
    await expect(rack.locator(".eb-rack-comb[data-taken]")).toHaveCount(1);
    await expect(
      combs.first().locator(".eb-rack-comb[data-taken]")
    ).toHaveCount(1);
    await combs.nth(1).click();
    await expect(combs.nth(1).locator(".eb-rack-comb[data-taken]")).toHaveCount(
      1
    );
    // The range runs the strip's width, under it.
    const range = rack.getByRole("slider", { name: "Draw the comb" });
    const [strip, track] = await Promise.all([
      rack.locator(".eb-strip-wrap").boundingBox(),
      range.boundingBox(),
    ]);
    expect(Math.abs((track?.width ?? 0) - (strip?.width ?? 0))).toBeLessThan(2);
    const scrub = rack.locator(".eb-strip-scrub");
    await scrub.scrollIntoViewIfNeeded();
    const box = await scrub.boundingBox();
    if (!box) throw new Error("no range");
    const y = box.y + box.height / 2;
    if (isMobile) {
      const top = await page.evaluate(() => window.scrollY);
      await touchDrag(
        page,
        { x: box.x + box.width * 0.6, y },
        { x: box.x + box.width * 0.6 + 3, y: y - 160 }
      );
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(top + 40);
      await expect(range).toHaveValue("0");
      // Let the swipe's fling run out before using the range again.
      let still = -1;
      await expect
        .poll(async () => {
          const y0 = await page.evaluate(() => window.scrollY);
          const same = y0 === still;
          still = y0;
          return same;
        })
        .toBe(true);
      // The fling may have carried the range off the screen: bring it back.
      await scrub.evaluate((el) => el.scrollIntoView({ block: "center" }));
      const now = await scrub.boundingBox();
      if (!now) throw new Error("no range");
      const ny = now.y + now.height / 2;
      await touchDrag(
        page,
        { x: now.x + 12, y: ny },
        { x: now.x + now.width * 0.5, y: ny + 2 }
      );
    } else {
      await page.mouse.click(box.x + box.width * 0.5, y);
    }
    await expect
      .poll(async () => Number(await range.inputValue()))
      .toBeGreaterThan(35);
  });

  test("a leaf mid-turn stays inside the book, clear of the heading", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse holds the leaf mid-turn");
    await gotoSettled(page, "/lab");
    const book = page.locator(".eb-pbook");
    await book.scrollIntoViewIfNeeded();
    const box = await book.boundingBox();
    if (!box) throw new Error("no book");
    const heading = await page.locator("#pattern-book-heading").boundingBox();
    const y = box.y + Math.min(box.height / 2, 200);
    await page.mouse.move(box.x + box.width * 0.9, y);
    await page.mouse.down();
    // Half the way to upright: the hand still holds it.
    await page.mouse.move(box.x + box.width * 0.72, y, { steps: 6 });
    const leaf = book.locator('.eb-pb-leaf[data-state="open"]');
    await expect
      .poll(() => leaf.evaluate((el) => el.style.getPropertyValue("--turn")))
      .not.toBe("");
    const turning = await leaf.boundingBox();
    await page.mouse.up();
    expect(turning?.y ?? 0).toBeGreaterThanOrEqual(box.y - 2);
    expect(turning?.y ?? 0).toBeGreaterThan(
      (heading?.y ?? 0) + (heading?.height ?? 0)
    );
    expect((turning?.y ?? 0) + (turning?.height ?? 0)).toBeLessThanOrEqual(
      box.y + box.height + 2
    );
  });

  test("a leaf drawn upright is let go and falls onto the turned leaves at the spine", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse holds the press after the leaf is let go");
    await gotoSettled(page, "/lab");
    const book = page.locator(".eb-pbook");
    await book.scrollIntoViewIfNeeded();
    const box = await book.boundingBox();
    if (!box) throw new Error("no book");
    const status = page.locator(".eb-pbook-controls [aria-live]");
    await expect(status).toContainText("Leaf 1 of");
    const stack = () =>
      book.evaluate((el) => getComputedStyle(el, "::after").width);
    expect(await stack()).toBe("0px");
    const y = box.y + Math.min(box.height / 2, 200);
    await page.mouse.move(box.x + box.width * 0.9, y);
    await page.mouse.down();
    // Past the reach to upright, the button still held: the leaf is gone.
    await page.mouse.move(box.x + box.width * 0.35, y, { steps: 8 });
    await expect(status).toContainText("Leaf 2 of");
    await expect(book.locator(".eb-pb-leaf").first()).toHaveAttribute(
      "data-state",
      "turned"
    );
    await expect.poll(stack).toBe("4px");
    // Let go over the next leaf's link: the drag follows nothing.
    const link = book.locator('.eb-pb-leaf[data-state="open"] a').first();
    const lb = await link.boundingBox();
    if (lb) await page.mouse.move(lb.x + 4, lb.y + lb.height / 2);
    await page.mouse.up();
    await page.waitForTimeout(300);
    await expect(page).toHaveURL(/\/lab$/);
  });

  test("the resume's sheet starts in the first screen, the rack folded on a phone", async ({
    page,
    isMobile,
  }) => {
    if (!isMobile) await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/resume");
    const sheet = page.locator(".eb-resume-top + *");
    const top = await sheet.evaluate(
      (el) => el.getBoundingClientRect().top + scrollY
    );
    const fold = await page.evaluate(() => window.innerHeight);
    expect(top).toBeLessThan(isMobile ? fold : 720);
    const open = page.getByRole("button", { name: "Take a comb down" });
    if (isMobile) {
      await expect(page.locator(".eb-rack-rail")).toBeHidden();
      // Folded, the rack is short enough for the sheet's name to show.
      const name = await sheet.getByRole("heading").first().boundingBox();
      expect((name?.y ?? fold) + (name?.height ?? 0)).toBeLessThan(fold);
      await open.click();
      await expect(page.locator(".eb-rack-rail")).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Hang the combs back up" })
      ).toHaveAttribute("aria-expanded", "true");
    } else {
      await expect(open).toBeHidden();
      await expect(page.locator(".eb-rack-rail")).toBeVisible();
    }
  });

  test("the pattern book turns a leaf at a time; only the open leaf can be reached", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/lab");
    const book = page.locator(".eb-pbook");
    const leaves = book.locator(".eb-pb-leaf");
    const count = await leaves.count();
    expect(count).toBeGreaterThan(1);
    const status = page.locator(".eb-pbook-controls [aria-live]");
    await expect(status).toContainText(`Leaf 1 of ${count}`);
    await expect(leaves.nth(1)).toHaveAttribute("inert", "");
    await page.getByRole("button", { name: /Turn over/ }).click();
    await expect(status).toContainText(`Leaf 2 of ${count}`);
    await expect(leaves.nth(0)).toHaveAttribute("data-state", "turned");
    await expect(leaves.nth(1)).not.toHaveAttribute("inert", /.*/);
    await page.getByRole("button", { name: /Turn back/ }).click();
    await expect(status).toContainText(`Leaf 1 of ${count}`);
    // A ribbon opens its pattern's leaf.
    const ribbons = page.locator(".eb-ribbon");
    await ribbons.last().click();
    await expect(status).toContainText(`Leaf ${count} of ${count}`);
    // At the last leaf, the turn button keeps the keyboard's focus.
    const over = page.getByRole("button", { name: /Turn over/ });
    await expect(over).toHaveAttribute("aria-disabled", "true");
    await over.focus();
    await page.keyboard.press("Enter");
    await expect(over).toBeFocused();
    await expect(status).toContainText(`Leaf ${count} of ${count}`);
    await ribbons.first().click();
    await book.scrollIntoViewIfNeeded();
    const box = await book.boundingBox();
    if (!box) throw new Error("no book");
    const y = box.y + Math.min(box.height / 2, 200);
    if (isMobile) {
      const top = await page.evaluate(() => window.scrollY);
      await touchDrag(
        page,
        { x: box.x + box.width / 2, y: y + 60 },
        { x: box.x + box.width / 2 + 4, y: y - 120 }
      );
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(top + 40);
      await expect(status).toContainText(`Leaf 1 of ${count}`);
      await book.evaluate((el) => el.scrollIntoView({ block: "start" }));
      const now = await book.boundingBox();
      if (!now) throw new Error("no book");
      const ny = now.y + 150;
      await touchDrag(
        page,
        { x: now.x + now.width * 0.85, y: ny },
        { x: now.x + now.width * 0.1, y: ny + 4 }
      );
    } else {
      await page.mouse.move(box.x + box.width * 0.85, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.15, y, { steps: 8 });
      await page.mouse.up();
    }
    await expect(status).toContainText(`Leaf 2 of ${count}`);
    if (isMobile) {
      // A tap after a touch turn is still a tap: it follows the link. (A
      // beat after: a tap within Chrome's fling of a quick swipe only
      // stops the fling, on any page.)
      await page.waitForTimeout(600);
      const link = book.locator('.eb-pb-leaf[data-state="open"] a').first();
      await link.scrollIntoViewIfNeeded();
      const lb = await link.boundingBox();
      if (!lb) throw new Error("no link");
      await page.touchscreen.tap(lb.x + lb.width / 2, lb.y + lb.height / 2);
      await expect(page).toHaveURL(/\/projects\/[^/]+$/);
    }
  });

  test("a project printed in its first second has the whole sheet as Fig. 1", async ({
    page,
  }) => {
    // Printed as soon as the page has loaded: the bath is still making
    // the sheet, and the recipe holds it at its first step (a clean size).
    await page.goto("/projects/lipi", { waitUntil: "load" });
    await page.waitForTimeout(300);
    await page.emulateMedia({ media: "print" });
    const plate = page.locator(".eb-recipe-bath");
    await expect(plate).toBeVisible();
    // The whole sheet, not the clean size of step one: its colours vary.
    const spread = await plate.evaluate((box) => {
      const shown = [...box.querySelectorAll("canvas")].find(
        (c) => c.getClientRects().length > 0 && c.width > 0 && c.height > 0
      );
      const probe = document.createElement("canvas");
      probe.width = 16;
      probe.height = 16;
      const ctx = probe.getContext("2d");
      if (!shown || !ctx) return 0;
      ctx.drawImage(shown, 0, 0, 16, 16);
      const data = ctx.getImageData(0, 0, 16, 16).data;
      let sum = 0;
      let sq = 0;
      for (let i = 0; i < data.length; i += 4) {
        const v = (data[i] ?? 0) + (data[i + 1] ?? 0) + (data[i + 2] ?? 0);
        sum += v;
        sq += v * v;
      }
      const n = data.length / 4;
      return Math.sqrt(sq / n - (sum / n) ** 2);
    });
    expect(spread).toBeGreaterThan(20);
  });
});
