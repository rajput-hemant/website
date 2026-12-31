import { expect, test, type Locator, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract, editionPages } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled, html } from "./support/site";

// The showcase contract, with axe over every page Nephele has.
editionContract("nephele", {
  listSelector: "[data-project-list]",
  axePaths: [
    ...editionPages("nephele"),
    `/projects/${projects[0]?.slug ?? ""}`,
    "/owner",
  ],
});

/** The first visible match: some controls render a desktop and a phone copy. */
const visible = (locator: Locator) => locator.filter({ visible: true }).first();

/** Waits for the page's binders, which load after the page is idle. */
const bound = (page: Page, selector: string) =>
  expect(page.locator(selector).first()).toHaveAttribute("data-bound", "", {
    timeout: 15_000,
  });

const firstPlate = `/projects/${projects[0]?.slug ?? ""}`;

test.describe("Nephele", () => {
  test.beforeEach(({ page: _page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "nephele", "Nephele only");
  });

  test("the ascent climbs: the altimeter rises and the band in hand is marked", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    await bound(page, "[data-ascent]");
    const reading = page.locator("[data-ascent-reading]");
    const bands = page.locator("li[data-project]");
    await expect(bands.first()).toHaveAttribute("data-current", "");
    const low = (await reading.innerText()).trim();
    expect(low).toMatch(/\d+ m$|km$/);

    const last = bands.last();
    await last.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect(last).toHaveAttribute("data-current", "");
    await expect(bands.first()).not.toHaveAttribute("data-current", "");
    await expect(reading).not.toHaveText(low);
    await expect(reading).toHaveText(/km$/);
    // The band's cloud is the one marked in the column, nothing else.
    const marked = page.locator("[data-ascent-column] .nf-mark[data-hover]");
    await expect(marked.first()).toBeAttached();
    const ids = new Set(
      await marked.evaluateAll((els) =>
        els.map((el) => el.getAttribute("data-scene-item"))
      )
    );
    expect(ids.size).toBe(1);
  });

  test("a plate's tissue lifts from its button and the leaves turn", async ({
    page,
  }) => {
    await gotoSettled(page, firstPlate);
    await bound(page, "[data-tissue]");
    const lift = page.getByRole("button", { name: "Lift the tissue" });
    await expect(lift).toHaveAttribute("aria-pressed", "false");
    // Laid on the plate it is one whole sheet, and no curl is drawn.
    const sheet = page.locator("[data-tissue]");
    const curl = page.locator("[data-curl-back]");
    await expect(sheet).toHaveAttribute("data-flat", "");
    await expect(page.locator(".nf-tissue-sheet")).toBeVisible();
    await expect(curl).toHaveAttribute("d", "");
    await lift.click();
    await expect(lift).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-tissue]")).toHaveAttribute(
      "data-lifted",
      ""
    );
    await lift.click();
    await expect(lift).toHaveAttribute("aria-pressed", "false");
    await expect(sheet).toHaveAttribute("data-flat", "");
    await expect(curl).toHaveAttribute("d", "");

    await bound(page, "[data-leaves]");
    const count = page.locator("[data-leaf-count]");
    await expect(count).toHaveText(/^Leaf 1 of \d+$/);
    await page.getByRole("button", { name: /Turn the leaf/ }).click();
    await expect(count).toHaveText(/^Leaf 2 of \d+$/);
    await page.getByRole("button", { name: /Turn back/ }).click();
    await expect(count).toHaveText(/^Leaf 1 of \d+$/);
  });

  test("the tissue answers the pointer after it is lifted and laid back", async ({
    page,
    isMobile,
  }) => {
    test.skip(
      isMobile,
      "a mouse drag; the phone's sideways swipe is the same code"
    );
    await gotoSettled(page, firstPlate);
    await bound(page, "[data-tissue]");
    const tissue = page.locator("[data-tissue]");
    const button = page.locator("[data-tissue-toggle]");
    const hit = page.locator("[data-tissue-hit]");
    // The button sits under the plate: clicking it scrolls the page, so the
    // sheet is brought back into view and measured afresh before each go.
    const inView = () =>
      hit.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const drag = async () => {
      await inView();
      const box = await hit.boundingBox();
      if (!box) throw new Error("no tissue");
      const y = box.y + box.height * 0.45;
      // Hit-testing lands on the flat surface, not on a turned strip or the page.
      const under = await page.evaluate(
        ([x, at]) =>
          document
            .elementFromPoint(x ?? 0, at ?? 0)
            ?.hasAttribute("data-tissue-hit") ?? false,
        [box.x + box.width * 0.2, y]
      );
      expect(under).toBe(true);
      await page.mouse.move(box.x + box.width * 0.15, y);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) {
        await page.mouse.move(box.x + box.width * (0.15 + i * 0.09), y);
      }
      await page.mouse.up();
      await expect(tissue).toHaveAttribute("data-lifted", "");
      await expect(button).toHaveAttribute("aria-pressed", "true");
    };
    // Lift by drag, lay back by the button, and again, twice over.
    for (let round = 0; round < 2; round++) {
      await drag();
      await button.click();
      await expect(tissue).not.toHaveAttribute("data-lifted", "");
      await expect(button).toHaveAttribute("aria-pressed", "false");
    }
    // A tap lifts it too, after all that.
    await inView();
    const box = await hit.boundingBox();
    if (!box) throw new Error("no tissue");
    await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.4);
    await expect(tissue).toHaveAttribute("data-lifted", "");
    // Lifted, the sheet has turned over past the spine: nothing of it is
    // left on the plate, and nothing stands beside it.
    await page.waitForTimeout(900);
    // The turned sheet lies past the spine, where the plate's clip hides it.
    const plate = await hit.boundingBox();
    const turned = await page
      .locator("[data-curl-back]")
      .evaluate((el) => el.getBoundingClientRect().x);
    if (!plate) throw new Error("no tissue");
    expect(turned).toBeGreaterThanOrEqual(plate.x + plate.width - 1);
    // And once it is wholly over, no hairline of the roll stands at the spine.
    await expect(tissue.locator(".nf-curl")).toBeHidden();
    // What still lay on the plate is cut back to nothing.
    const cutAt = await tissue.evaluate((el) =>
      Number.parseFloat(el.style.getPropertyValue("--fold-x"))
    );
    expect(cutAt).toBeGreaterThanOrEqual(plate.width - 1);
  });

  // Pressed on the instrument, carried off it before a move registers on it,
  // let go elsewhere, then hovered back across it with no button down: the
  // press is over, so nothing turns, lifts or winds.
  const pressLeaveHover = async (page: Page, surface: Locator) => {
    await surface.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const box = await surface.boundingBox();
    if (!box) throw new Error("no surface");
    const y = box.y + box.height * 0.5;
    await page.mouse.move(box.x + 3, y);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, y);
    await page.mouse.up();
    for (let i = 0; i <= 10; i++)
      await page.mouse.move(box.x + box.width * (0.05 + i * 0.09), y);
    await page.waitForTimeout(300);
    // And it is no text selection either.
    expect(
      await page.evaluate(() => String(window.getSelection() ?? "").length)
    ).toBe(0);
  };

  test("a press let go off the tissue, the drum or the wheel moves nothing on hover", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse press and hover");
    await gotoSettled(page, firstPlate);
    await bound(page, "[data-tissue]");
    const tissue = page.locator("[data-tissue]");
    const flat = await tissue.evaluate((el) =>
      el.style.getPropertyValue("--flat-n")
    );
    await pressLeaveHover(page, page.locator("[data-tissue-hit]"));
    await expect(tissue).not.toHaveAttribute("data-lifted", "");
    await expect(page.locator("[data-tissue-toggle]")).toHaveAttribute(
      "aria-pressed",
      "false"
    );
    expect(
      await tissue.evaluate((el) => el.style.getPropertyValue("--flat-n"))
    ).toBe(flat);

    await gotoSettled(page, "/work");
    await bound(page, "[data-barograph]");
    const range = page.getByRole("slider", { name: /Wind the drum/ });
    const month = await range.inputValue();
    await pressLeaveHover(page, page.locator("[data-drum]"));
    await expect(range).toHaveValue(month);
    await expect(page.locator("[data-barograph]")).not.toHaveAttribute(
      "data-winding",
      ""
    );

    await gotoSettled(page, "/about");
    await bound(page, "[data-wheel]");
    const wheel = page.locator("[data-wheel]");
    const turn = await wheel.evaluate((el) =>
      el.style.getPropertyValue("--turn")
    );
    await pressLeaveHover(page, page.locator("[data-wheel-dial]"));
    await expect(wheel).not.toHaveAttribute("data-turning", "");
    expect(
      await wheel.evaluate((el) => el.style.getPropertyValue("--turn"))
    ).toBe(turn);
    await expect(
      page.getByRole("slider", { name: "Turn the register wheel to a group" })
    ).toHaveValue("0");
  });

  test("without WebGL the ascent's first plate shows its cloud, above the ground", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await gotoSettled(page, "/projects");
    await bound(page, "[data-ascent]");
    await expect(page.locator("canvas")).toHaveCount(0);
    const cloud = visible(
      page.locator(".nf-ascent-stage .nf-poster-cloud[data-hover]")
    );
    await expect(cloud).toBeVisible();
    await expect(cloud).toHaveCSS("opacity", "1");
    const box = await cloud.boundingBox();
    const earth = await page.locator(".nf-earth").boundingBox();
    const column = await page.locator("[data-ascent-column]").boundingBox();
    if (!box || !earth || !column) throw new Error("no ascent");
    expect(box.height).toBeGreaterThan(10);
    // Inside the window and clear of the ground under it.
    expect(box.y).toBeGreaterThan(column.y);
    expect(box.y + box.height).toBeLessThan(earth.y);
  });

  test("on a phone the spread is one page at a time and swipes sideways", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phone layout");
    await gotoSettled(page, firstPlate);
    await bound(page, "[data-leaves]");
    const leaves = page.locator("[data-leaves]");
    const width = await leaves.evaluate((el) => el.clientWidth);
    const leaf = await leaves
      .locator("[data-leaf]")
      .first()
      .evaluate((el) => el.getBoundingClientRect().width);
    expect(Math.abs(leaf - width)).toBeLessThan(2);
    await leaves.evaluate((el) => el.scrollTo({ left: el.clientWidth }));
    await expect(page.locator("[data-leaf-count]")).toHaveText(/^Leaf 2 of/);
  });

  test("the altitude ladder marks the page it stands at", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the ladder is a wide-screen rail");
    await gotoSettled(page, "/about");
    const ladder = page.getByRole("navigation", {
      name: "Pages",
      exact: true,
    });
    await expect(ladder).toBeVisible();
    await expect(
      ladder.getByRole("link", { name: "About", exact: true })
    ).toHaveAttribute("aria-current", "page");
    await ladder.getByRole("link", { name: "Now", exact: true }).click();
    await page.waitForURL(/\/now$/);
    await expect(
      ladder.getByRole("link", { name: "Now", exact: true })
    ).toHaveAttribute("aria-current", "page");
  });

  test("the register finds the plates an entry was observed on", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    await bound(page, "[data-register]");
    const entry = page.locator("button[data-entry]").filter({
      has: page.locator(".nf-entry-seen"),
    });
    const first = entry.first();
    await first.click();
    await expect(first).toHaveAttribute("aria-pressed", "true");
    const remarks = page.locator("#register-remarks");
    await expect(
      remarks.locator("[data-remark]:not([hidden]) a").first()
    ).toBeVisible();
    await first.click();
    await expect(remarks.locator('[data-remark="none"]')).toBeVisible();
  });

  test("the register wheel turns to a group and marks its row", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    await bound(page, "[data-wheel]");
    const range = page.getByRole("slider", {
      name: "Turn the register wheel to a group",
    });
    const shown = page.locator("[data-wheel-reading]:not([hidden])");
    await expect(shown).toHaveAttribute("data-wheel-reading", "0");
    await range.focus();
    await page.keyboard.press("ArrowRight");
    await expect(shown).toHaveAttribute("data-wheel-reading", "1");
    await expect(range).toHaveAttribute("aria-valuetext", /entr/);
    await expect(page.locator('tr[data-row="1"]')).toHaveAttribute(
      "data-current",
      ""
    );
    // A tap on the wheel brings up the next group.
    await page.locator("[data-wheel-dial]").click();
    await expect(shown).toHaveAttribute("data-wheel-reading", "2");
    await expect(range).toHaveValue("2");
    // Every entry that is a button finds a plate; the rest are plain text.
    await expect(
      page.locator("button[data-entry]:not(:has(.nf-entry-seen))")
    ).toHaveCount(0);
  });

  test("the sun print exposes to a fixed sheet and washes back", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    await bound(page, "[data-cyan]");
    const print = page.locator("[data-cyan]");
    const note = page.locator("[data-cyan-note]");
    await expect(note).toHaveText("Unexposed");
    const expose = page.getByRole("button", { name: "Hold to the sky" });
    await expose.focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press("Enter");
    await expect(note).toHaveText(/^Fixed and washed/);
    await expect(print).toHaveAttribute("data-fixed", "");
    await page.getByRole("slider", { name: "Minutes" }).fill("0");
    await expect(note).toHaveText("Unexposed");
    await expect(print).not.toHaveAttribute("data-fixed", "");
  });

  test("the barograph winds to a month and lists what was held", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    await bound(page, "[data-barograph]");
    const range = page.getByRole("slider", { name: /Wind the drum/ });
    await range.focus();
    await page.keyboard.press("Home");
    await expect(range).toHaveAttribute("aria-valuetext", /one role held/);
    const when = page.locator("[data-baro-when]");
    const first = await when.innerText();
    await page.keyboard.press("End");
    await expect(when).not.toHaveText(first);
  });

  test("the field notes keep one kind of entry", async ({ page }) => {
    await gotoSettled(page, "/now");
    await bound(page, "[data-notes]");
    const all = await page.locator("li[data-category]").count();
    const toggle = page.locator("button[data-kind]").first();
    const kind = await toggle.getAttribute("data-kind");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    const shown = page.locator("li[data-category]:visible");
    await expect(shown.first()).toBeVisible();
    const kinds = await shown.evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-category"))
    );
    expect(kinds.every((k) => k === kind)).toBe(true);
    expect(kinds.length).toBeLessThanOrEqual(all);
    await toggle.click();
    await expect(page.locator("li[data-category]:visible")).toHaveCount(all);
  });

  test("a missing page is a clear sky at 404 metres", async ({ page }) => {
    const response = await page.goto("/no-such-sky");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "A clear sky" })
    ).toBeVisible();
    const every = page.getByRole("navigation", { name: "Every page" });
    await expect(every.getByRole("link")).toHaveCount(8);
  });

  test("the resume never prints a local address, on screen or on paper", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const body = page.locator("body");
    await expect(page.locator("h1").first()).toBeVisible();
    await expect(body).not.toContainText("localhost");
    await expect(body).not.toContainText("127.0.0.1");
    await page.emulateMedia({ media: "print" });
    await expect(body).not.toContainText("localhost");
  });

  test("an internal link opens no preview card", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/projects");
    const link = page.locator("main a[href^='/projects/']").first();
    await link.hover();
    await page.mouse.move(1, 1);
    await link.hover();
    await page.waitForTimeout(900);
    await expect(page.locator("[data-link-preview]")).toHaveCount(0);
  });

  test("print drops the column of air and the tissue", async ({ page }) => {
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-ascent-column]")).toBeHidden();
    await expect(page.locator("li[data-project]").first()).toBeVisible();
    await gotoSettled(page, firstPlate);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-tissue]")).toBeHidden();
    await expect(page.locator("h1")).toBeVisible();
  });

  test("with motion off the drawn sky stands in and each cloud stands at its reading", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    await expect(html(page)).toHaveAttribute("data-motion", "off");
    await expect(page.locator(".nf-live-hint").first()).toBeHidden();
    await expect(page.locator("canvas")).toHaveCount(0);
    await expect(
      visible(page.locator("[data-scene-poster] .nf-poster-cloud[data-focus]"))
    ).toBeAttached();
    await gotoSettled(page, "/projects");
    await bound(page, "[data-ascent]");
    await expect(page.locator("canvas")).toHaveCount(0);
    // The climb still reads in steps: each band's cloud stands on the
    // reading line, at the level the altimeter reads.
    const last = page.locator("li[data-project]").last();
    await last.scrollIntoViewIfNeeded();
    await expect(last).toHaveAttribute("data-current", "");
    const column = page.locator("[data-ascent-column]");
    const line = await column.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.top + r.height / 2;
    });
    const cloud = visible(column.locator(".nf-poster-cloud[data-hover]"));
    const box = await cloud.boundingBox();
    if (!box) throw new Error("no cloud");
    expect(box.y).toBeLessThan(line);
    expect(box.y + box.height).toBeGreaterThan(line);
  });
  test("a storm stands on the tape at its true base and summit, the tape zoomed out for it", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects");
    await bound(page, "[data-ascent]");
    const storm = page
      .locator("li[data-project]")
      .filter({ hasText: /Cumulonimbus/ })
      .first();
    test.skip((await storm.count()) === 0, "no storm in the register");
    const numbers = (await storm.innerText()).match(
      /Base\s+([\d.]+)\s*km\s+Top\s+([\d.]+)\s*km/
    );
    if (!numbers) throw new Error("no numbers");
    const base = Number(numbers[1]);
    const top = Number(numbers[2]);
    await storm.scrollIntoViewIfNeeded();
    await expect(storm).toHaveAttribute("data-current", "");
    const column = page.locator("[data-ascent-column]");
    // The tape's kilometre for the storm in hand, and the reading line.
    const tape = await column.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const zoom = Number(getComputedStyle(el).getPropertyValue("--nf-zoom"));
      const alt = Number(el.style.getPropertyValue("--alt-km"));
      return {
        line: r.top + r.height / 2,
        km: r.height * 0.075 * zoom,
        zoom,
        alt,
      };
    });
    expect(tape.zoom).toBeLessThan(1);
    const cloud = visible(column.locator(".nf-poster-cloud[data-hover]"));
    const box = await cloud.boundingBox();
    if (!box) throw new Error("no cloud");
    const at = (km: number) => tape.line - (km - tape.alt) * tape.km;
    // Its foot at the base reading and its summit at the top, within half
    // a kilometre (the drawn masses are softened at their rims).
    expect(Math.abs(box.y + box.height - at(base))).toBeLessThan(tape.km * 0.5);
    expect(Math.abs(box.y - at(top))).toBeLessThan(tape.km * 0.5);
  });

  test("a long unbroken string stays inside the letter field", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const field = page.locator('#start textarea[name="body"]');
    const url = `https://example.com/${"a".repeat(160)}`;
    expect(url).toHaveLength(180);
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await field.fill("");
      await field.fill(url);
      await expect
        .poll(() =>
          page.evaluate(() => {
            const root = document.documentElement;
            return root.scrollWidth - root.clientWidth;
          })
        )
        .toBeLessThanOrEqual(0);
      const box = await field.boundingBox();
      expect(box?.width).toBeLessThanOrEqual(width);
    }
  });

  test("the sunshine panel holds one height, whatever stands under the glass", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await bound(page, "[data-sunshine]");
    const range = page.getByRole("slider", {
      name: "Move the glass along the years",
    });
    const tall = () =>
      page
        .locator("[data-sunshine]")
        .evaluate((el) => el.getBoundingClientRect().height);
    const most = await tall();
    const max = Number(await range.getAttribute("max"));
    for (let step = 0; step <= 8; step++) {
      await range.fill(String(Math.round((max * step) / 8)));
      expect(await tall()).toBe(most);
    }
  });

  test("the sunshine card moves its glass along the years and marks the sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await bound(page, "[data-sunshine]");
    const range = page.getByRole("slider", {
      name: "Move the glass along the years",
    });
    const when = page.locator("[data-sun-when]");
    const sheet = page.locator(".nf-cv [data-cv][data-current]");
    const now = await when.innerText();
    await expect(sheet.first()).toBeVisible();
    await range.focus();
    await page.keyboard.press("Home");
    await expect(when).toHaveText(/^January \d{4}$/);
    await expect(range).toHaveAttribute("aria-valuetext", /^January \d{4}: /);
    // Before any role, nothing of the work on the sheet is marked.
    await expect(
      page.locator(".nf-cv li[data-cv][data-current] h3")
    ).toHaveCount(0);
    // What had not begun by then fades back on the sheet.
    expect(
      await page.locator(".nf-cv [data-cv][data-future]").count()
    ).toBeGreaterThan(0);
    await page.keyboard.press("End");
    await expect(when).toHaveText(now);
    await expect(page.locator(".nf-cv [data-cv][data-future]")).toHaveCount(0);
    // A tap on the card sets the glass where it lands.
    const card = visible(page.locator("[data-sun-card]"));
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    if (!box) throw new Error("no card");
    await page.mouse.click(box.x + box.width * 0.45, box.y + box.height * 0.6);
    await expect(when).not.toHaveText(now);
    // On paper only the sheet prints, on one page.
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-sunshine]")).toBeHidden();
  });

  test("the cloud chamber relaxes on its piston and its tracks form again", async ({
    page,
  }) => {
    await gotoSettled(page, "/lab");
    await bound(page, "[data-chamber]");
    const chamber = page.locator("[data-chamber]");
    await expect(chamber).toHaveAttribute("data-exp", "127");
    await expect(page.locator("[data-track]")).toHaveCount(
      await page.locator("li[data-track-for]").count()
    );
    // The register's works cross a few to an expansion; relaxing it and
    // expanding again catches the next few.
    const caught = page.locator("[data-ch-caught]:not([hidden]) a");
    const first = await caught.allInnerTexts();
    expect(first.length).toBeGreaterThan(0);
    const range = page.getByRole("slider", { name: /Draw the piston/ });
    await range.focus();
    await page.keyboard.press("Home");
    await expect(chamber).toHaveAttribute("data-exp", "100");
    await expect(page.locator("[data-ch-state]")).toHaveText(
      /holds its vapour/
    );
    await expect(range).toHaveAttribute("aria-valuetext", /^1\.00, /);
    await page.getByRole("button", { name: "Expand again" }).click();
    await expect(chamber).toHaveAttribute("data-exp", "127");
    await expect(page.locator("[data-ch-ratio]")).toHaveText("1.27");
    await expect(page.locator("[data-ch-round]")).toHaveText("2");
    await expect(caught.first()).not.toHaveText(first[0] ?? "");
    await expect(page.locator("[data-round][data-on]")).toHaveCount(
      await caught.count()
    );
    // On paper the jar prints in ink on white, without its controls.
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".nf-ch-jar")).toBeVisible();
    await expect(range).toBeHidden();
  });

  test("the hour note claims no sun the clock cannot have", async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date("2026-06-01T02:31:00"));
    await page.emulateMedia({ colorScheme: "light" });
    await gotoSettled(page, "/lab");
    await expect(
      page.locator("[data-hour-note] [data-hour-screen]").first()
    ).toHaveText("Read at 02:31 local time, by the day lamp");
  });

  for (const clock of ["22:46", "18:17", "06:17"])
    test(`at ${clock} by day no drawing shows a sun`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(`2026-06-01T${clock}:00`));
      await page.emulateMedia({ colorScheme: "light" });
      await gotoSettled(page, "/ask");
      await expect(page.locator("html")).toHaveAttribute(
        "data-nf-hour",
        "lamp"
      );
      await expect(page.locator("[data-pb-sun]")).toBeHidden();
      await gotoSettled(page, "/resume");
      await expect(page.locator(".nf-sun-today-ember").first()).toBeHidden();
    });

  test("the board's ring numerals keep off the soundings", async ({ page }) => {
    await gotoSettled(page, "/ask");
    const hits = await page.locator(".nf-pb-svg").evaluate((svg) => {
      const boxes = (selector: string) =>
        [...svg.querySelectorAll(selector)].map((el) =>
          el.getBoundingClientRect()
        );
      const marks = boxes(".nf-pb-reading, .nf-pb-no, .nf-pb-point");
      return boxes(".nf-pb-min").filter((n) =>
        marks.some(
          (m) =>
            n.left < m.right &&
            m.left < n.right &&
            n.top < m.bottom &&
            m.top < n.bottom
        )
      ).length;
    });
    expect(hits).toBe(0);
  });

  test("on a phone the barograph holds one height and its links are a finger tall", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the phone layout");
    await gotoSettled(page, "/work");
    await bound(page, "[data-barograph]");
    const range = page.getByRole("slider", { name: /Wind the drum/ });
    const tall = () =>
      page
        .locator("[data-baro-panel]")
        .evaluate((el) => el.getBoundingClientRect().height);
    const most = await tall();
    const max = Number(await range.getAttribute("max"));
    for (let month = 0; month <= max; month++) {
      await range.fill(String(month));
      expect(await tall()).toBe(most);
    }
    const links: [string, string][] = [
      ["/ask", ".nf-pb-letters a"],
      ["/resume", ".nf-sun-list a"],
    ];
    for (const [path, link] of links) {
      await gotoSettled(page, path);
      const box = await visible(page.locator(link)).boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
    }
  });

  test("the drawings come with the page, drawn once, and hydrate in place", async ({
    page,
  }) => {
    const source = await (await page.request.get("/")).text();
    const shell = source.slice(0, source.indexOf("</main>"));
    expect(shell.match(/class="nf-poster/g)?.length ?? 0).toBeGreaterThan(0);
    // Nothing is streamed after the shell for a script to reveal later.
    expect(source).not.toMatch(/<div hidden id="S:\d+">[^]*?nf-poster/);
    // The page's RSC payload carries the clouds' numbers, not their drops.
    const flight = [
      ...source.matchAll(/self\.__next_f\.push\(\[1,"([^]*?)"\]\)<\/script>/g),
    ]
      .map((m) => m[1] ?? "")
      .join("");
    expect(flight).not.toContain('\\"ellipse\\"');

    // The drops the server drew are the ones on screen after hydration.
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        for (const el of document.querySelectorAll("main ellipse")) {
          el.setAttribute("data-from-server", "");
        }
      });
    });
    await gotoSettled(page, "/");
    await page.waitForTimeout(1500);
    expect(await page.locator("main ellipse").count()).toBeGreaterThan(0);
    await expect(
      page.locator("main ellipse:not([data-from-server])")
    ).toHaveCount(0);
  });

  test("Ask's two columns end together beside an empty book", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one column on a phone");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/ask");
    const bottom = (selector: string) =>
      page
        .locator(selector)
        .evaluate((el) => el.getBoundingClientRect().bottom + window.scrollY);
    const left = await bottom(".nf-post-letters");
    const right = await bottom(".nf-post-side");
    expect(Math.abs(left - right)).toBeLessThan(160);
  });

  test("on paper the empty composer and empty book are left off", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".nf-post-card")).toBeHidden();
    await expect(page.locator(".nf-pb-board")).toBeVisible();
  });

  test("the instruments carry the hour on their faces", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-06-01T16:40:00"));
    await page.emulateMedia({ colorScheme: "light" });
    await gotoSettled(page, "/lab");
    await expect(visible(page.locator(".nf-ch-clock"))).toHaveText("16:40");
    // The lamp is swung to the evening sun, in the west-south-west.
    await expect
      .poll(() =>
        page
          .locator(".nf-ch-lamp")
          .first()
          .evaluate((el) => getComputedStyle(el).transform)
      )
      .not.toBe("none");
    await gotoSettled(page, "/ask");
    await expect(page.locator(".nf-pb-clock")).toHaveText("16:40");
    await expect(page.locator("[data-pb-sun]")).toHaveCSS("opacity", "1");
    // With no letter kept, the board carries the station's own soundings.
    const pibal = page.locator("[data-pibal]");
    const fromLog = await pibal.getAttribute("data-from-log");
    if (fromLog !== null) {
      expect(await page.locator(".nf-pb-log").count()).toBeGreaterThan(0);
      await expect(page.locator("[data-pb-range]")).toBeVisible();
    }
  });

  test("the pilot balloon fills with the letter and goes up when it is sent", async ({
    page,
  }) => {
    await page.route("**/api/owner/session", (route) =>
      route.request().method() === "GET"
        ? route.fulfill({ json: { owner: false } })
        : route.fallback()
    );
    await page.route("**/api/ask", (route) =>
      route.request().method() === "POST"
        ? route.fulfill({
            json: { ok: true, slug: "abcd1234", status: "pending" },
          })
        : route.fallback()
    );
    await gotoSettled(page, "/ask");
    await bound(page, "[data-pibal]");
    const pibal = page.locator("[data-pibal]");
    const balloon = page.locator("[data-pb-balloon]");
    const r = () =>
      balloon.evaluate((el) => parseFloat(getComputedStyle(el).r));
    const empty = await r();
    const field = page.locator('#start textarea[name="body"]');
    await field.fill(
      "How were the clouds chosen for each project, and what would a storm mean?"
    );
    await expect(pibal).toHaveAttribute("data-ready", "");
    // The balloon swells by a short transition.
    await expect.poll(r).toBeGreaterThan(empty);
    await expect(page.locator("[data-pb-gauge]")).toHaveText(
      /^Filled to \d+ of/
    );
    // Plotted as it is written: a reading for its one sentence so far.
    await expect(page.locator("[data-pb-draft] circle")).toHaveCount(1);
    await field.pressSequentially(" Thank you.");
    await expect(page.locator("[data-pb-draft] circle")).toHaveCount(2);
    await page.getByRole("button", { name: /^Send/ }).click();
    await expect(page.locator("[data-pb-mine] g")).toHaveCount(1, {
      timeout: 10_000,
    });
    // It goes up along the ascent drawn while it was written.
    await expect(
      page.locator("[data-pb-mine] circle.nf-pb-reading")
    ).toHaveCount(2);
    await expect(page.locator("[data-pb-status]")).toHaveText(/away/);
    await expect(pibal).not.toHaveAttribute("data-ready", "");
  });

  test("a press let go off the chamber or the card moves nothing on hover", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse press and hover");
    await gotoSettled(page, "/lab");
    await bound(page, "[data-chamber]");
    await pressLeaveHover(page, page.locator("[data-ch-surface]"));
    await expect(page.locator("[data-chamber]")).toHaveAttribute(
      "data-exp",
      "127"
    );
    await gotoSettled(page, "/resume");
    await bound(page, "[data-sunshine]");
    const range = page.getByRole("slider", {
      name: "Move the glass along the years",
    });
    const value = await range.inputValue();
    await pressLeaveHover(page, page.locator("[data-sun-surface]"));
    await expect(range).toHaveValue(value);
  });

  test("on a phone a vertical swipe over an instrument scrolls the page", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "touch");
    await gotoSettled(page, "/lab");
    await bound(page, "[data-chamber]");
    const jar = page.locator("[data-ch-surface]");
    await jar.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const box = await jar.boundingBox();
    if (!box) throw new Error("no jar");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const cdp = await page.context().newCDPSession(page);
    const before = await page.evaluate(() => window.scrollY);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y: y + 60 }],
    });
    for (let i = 1; i <= 8; i++)
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + 2, y: y + 60 - i * 15 }],
      });
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(before + 40);
    await expect(page.locator("[data-chamber]")).toHaveAttribute(
      "data-exp",
      "127"
    );
  });

  test("on a phone a vertical swipe that starts on a slider leaves it, a tap sets it", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "touch");
    await gotoSettled(page, "/lab");
    await bound(page, "[data-chamber]");
    const range = page.getByRole("slider", { name: /Draw the piston/ });
    await range.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const box = await range.boundingBox();
    if (!box) throw new Error("no range");
    const cdp = await page.context().newCDPSession(page);
    const touch = async (
      type: "touchStart" | "touchMove" | "touchEnd",
      x: number,
      y: number
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x, y }],
      });
    const x = box.x + box.width * 0.1;
    const y = box.y + box.height / 2;
    const before = await page.evaluate(() => window.scrollY);
    await touch("touchStart", x, y);
    for (let i = 1; i <= 8; i++) await touch("touchMove", x + 1, y - i * 15);
    await touch("touchEnd", x, y);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(before + 40);
    await expect(range).toHaveValue("127");
    // A tap near the start of the track relaxes the piston there.
    await range.evaluate((el) => el.scrollIntoView({ block: "center" }));
    const at = await range.boundingBox();
    if (!at) throw new Error("no range");
    await touch("touchStart", at.x + at.width * 0.1, at.y + at.height / 2);
    await touch("touchEnd", 0, 0);
    await expect
      .poll(async () => Number(await range.inputValue()))
      .toBeLessThan(110);
  });
});

test.describe("Nephele before the clock is read", () => {
  test.use({ javaScriptEnabled: false });
  test.beforeEach(({ page: _page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "nephele", "Nephele only");
  });

  test("the notes name no hour the visitor has not got", async ({ page }) => {
    await page.goto("/lab");
    await expect(
      page.locator("[data-hour-note] [data-hour-screen]").first()
    ).toHaveText("Read at --:-- local time, the clock not yet taken");
    await expect(page.locator(".nf-ch-clock").first()).toHaveText("--:--");
    await page.goto("/projects");
    await expect(page.locator("main")).not.toContainText("10:30");
    await expect(page.locator("main")).toContainText("the light not yet read");
  });
});
