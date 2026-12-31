import { bandsOf, cutsOf, notesOf } from "@/flavors/runout/lib/needle";
import { cleanStack, tracksOf } from "@/flavors/runout/lib/release";
import { expect, test, type Page } from "@playwright/test";

import { projects as fallbackProjects } from "@/content/fallback";
import { projectSections } from "@/lib/data/sections";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The showcase contract, held to the shared ProjectList the crate is built on.
editionContract("runout", { listSelector: "[data-project-list]" });

test.describe("runout: the shelf", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("a spine for every page, the current one marked", async ({ page }) => {
    await gotoSettled(page, "/about");
    const shelf = page.getByRole("navigation", { name: "Primary" });
    for (const label of [
      "Home",
      "Projects",
      "Experience",
      "Lab",
      "About",
      "Now",
      "Ask",
      "Resume",
    ]) {
      await expect(shelf.getByRole("link", { name: label })).toBeAttached();
    }
    await expect(shelf.locator("[aria-current='page']")).toHaveAttribute(
      "href",
      "/about"
    );
  });
});

test.describe("runout: the crate", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("arrow keys flip from sleeve to sleeve", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const links = page.locator("#crate [data-project-link]");
    await links.first().focus();
    await page.keyboard.press("ArrowDown");
    await expect(links.nth(1)).toBeFocused();
    await expect
      .poll(() =>
        page
          .locator("#crate")
          .evaluate((el) =>
            el instanceof HTMLElement
              ? el.style.getPropertyValue("--current")
              : ""
          )
      )
      .toBe("1");
    await page.keyboard.press("ArrowUp");
    await expect(links.first()).toBeFocused();
  });

  test("the range and step buttons dig, the list toggle shows the plain list", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the controls are the same on touch");
    await gotoSettled(page, "/projects");
    await page.locator("#crate[data-dug]").waitFor({ state: "attached" });
    await page.getByRole("button", { name: "Forward a sleeve" }).click();
    const range = page.getByRole("slider", { name: "Dig through the crate" });
    await expect(range).toHaveValue("2");
    await page.getByRole("button", { name: "List" }).click();
    await expect(page.locator("#crate")).toHaveAttribute("data-view", "list");
    const last = fallbackProjects.at(-1);
    if (last) {
      await expect(
        page.getByRole("link", { name: new RegExp(last.name) }).first()
      ).toBeVisible();
    }
  });

  test("a pointer click on the front sleeve opens it; one behind comes forward", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "touch has its own tap test");
    await gotoSettled(page, "/projects");
    await page.locator("#crate[data-dug]").waitFor({ state: "attached" });
    const crate = page.locator("#crate");
    // The third sleeve shows its top edge above the front one: clicking it digs to it.
    const third = page.locator("#crate .crate-slot").nth(2);
    const thirdBox = await third.locator(".crate-sleeve").boundingBox();
    const frontBox = await page
      .locator("#crate .crate-slot[data-front] .crate-sleeve")
      .boundingBox();
    if (!thirdBox || !frontBox) throw new Error("no sleeves");
    await page.mouse.click(thirdBox.x + thirdBox.width * 0.3, thirdBox.y + 5);
    await expect
      .poll(() =>
        crate.evaluate((el) =>
          el instanceof HTMLElement
            ? el.style.getPropertyValue("--current")
            : ""
        )
      )
      .toBe("2");
    // Now the third is the front one: a plain click in its middle opens it.
    const href = await third.locator("a").getAttribute("href");
    await page.waitForTimeout(600);
    const box = await third.locator(".crate-sleeve").boundingBox();
    if (!box || !href) throw new Error("no front sleeve");
    await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.4);
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test("a tap on the front sleeve opens it, even right after a swipe", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a touch screen");
    await gotoSettled(page, "/projects");
    await page.locator("#crate[data-dug]").waitFor({ state: "attached" });
    const sleeve = page.locator("#crate .crate-slot[data-front] .crate-sleeve");
    await sleeve.scrollIntoViewIfNeeded();
    const box = await sleeve.boundingBox();
    if (!box) throw new Error("no front sleeve");
    const x = box.x + box.width / 2;
    const y = box.y + box.height * 0.4;
    // A sideways swipe flips one sleeve forward...
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", px: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: type === "touchEnd" ? [] : [{ x: px, y }],
      });
    await touch("touchStart", x + 30);
    for (const dx of [15, 0, -15, -30]) await touch("touchMove", x + dx);
    await touch("touchEnd", x - 30);
    await expect
      .poll(() =>
        page
          .locator("#crate")
          .evaluate((el) =>
            el instanceof HTMLElement
              ? el.style.getPropertyValue("--current")
              : ""
          )
      )
      .toBe("1");
    // ...and the next tap opens the new front sleeve.
    const href = await page
      .locator("#crate .crate-slot[data-front] a")
      .getAttribute("href");
    await page.waitForTimeout(600);
    const front = await page
      .locator("#crate .crate-slot[data-front] .crate-sleeve")
      .boundingBox();
    if (!front || !href) throw new Error("no front sleeve");
    await page.touchscreen.tap(
      front.x + front.width / 2,
      front.y + front.height * 0.4
    );
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test("the front card counts the tracks its release page lists", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const card = page.locator(".crate-card[data-front]");
    const text = (await card.locator(".crate-facts").textContent()) ?? "";
    const count = Number(/(\d+) tracks?/.exec(text)?.[1] ?? "-1");
    const href = await card.locator("a").getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    await expect(
      page.getByRole("navigation", { name: "Tracks" }).getByRole("link")
    ).toHaveCount(count);
  });

  test("a press released off the crate ends there: hovering back flips nothing", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse");
    await gotoSettled(page, "/projects");
    await page.locator("#crate[data-dug]").waitFor({ state: "attached" });
    const current = () =>
      page
        .locator("#crate")
        .evaluate((el) =>
          el instanceof HTMLElement
            ? el.style.getPropertyValue("--current")
            : ""
        );
    const box = await page.locator("#crate [data-crate]").boundingBox();
    if (!box) throw new Error("no crate");
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 3;
    const before = await current();
    // Press, leave sideways, release outside, then hover back and move down.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(box.x - 60, y, { steps: 6 });
    await page.mouse.up();
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.move(x, y + 160, { steps: 8 });
    await page.mouse.move(x, y - 80, { steps: 6 });
    expect(await current()).toBe(before);
    // The next click on the front sleeve opens it.
    const front = page.locator("#crate .crate-slot[data-front]");
    const href = await front.locator("a").getAttribute("href");
    const sleeve = await front.locator(".crate-sleeve").boundingBox();
    if (!sleeve || !href) throw new Error("no front sleeve");
    await page.mouse.click(
      sleeve.x + sleeve.width / 2,
      sleeve.y + sleeve.height * 0.4
    );
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test("on paper the crate is the whole catalogue", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    for (const project of fallbackProjects) {
      await expect(
        page.locator("#crate .crate-name", { hasText: project.name }).first()
      ).toBeVisible();
    }
  });
});

test.describe("runout: the platter", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("the tracks are the notes' own sentences; the stack is the personnel", async ({
    page,
  }) => {
    const first = fallbackProjects[0];
    test.skip(!first, "no projects");
    if (!first) return;
    await gotoSettled(page, `/projects/${first.slug}`);
    const notes = notesOf(projectSections(first));
    const stack = cleanStack(first.stack);
    const cuts = cutsOf(notes, bandsOf(tracksOf(stack)));
    const rows = page
      .getByRole("navigation", { name: "Tracks" })
      .getByRole("link");
    await expect(rows).toHaveCount(cuts.length);
    await expect(rows.locator(".track-title")).toHaveText(
      cuts.map((cut) => cut.title)
    );
    await expect(page.locator(".personnel li")).toHaveCount(stack.length);
    // Every row reaches the notes without script.
    for (const href of await rows.evaluateAll((els) =>
      els.map((el) => el.getAttribute("href") ?? "")
    )) {
      await expect(page.locator(href)).toHaveCount(1);
    }
  });

  test("the needle plays through the notes without moving the page", async ({
    page,
  }) => {
    const many = fallbackProjects.find((p) => p.stack.length > 1);
    test.skip(!many, "no release with two bands");
    await gotoSettled(page, `/projects/${many?.slug ?? ""}`);
    const needle = page.getByRole("slider", { name: "Needle" });
    await expect(needle).toBeAttached();
    await expect(page.locator("[data-needle-surface][data-armed]")).toHaveCount(
      1
    );
    const readout = page.locator(".needle-readout");
    const band = readout.locator(".mono").first();
    await expect(band).toContainText("A1");
    // A track row drops the needle on its band, and the page stays put.
    await page.evaluate(() => scrollTo(0, 0));
    const rows = page
      .getByRole("navigation", { name: "Tracks" })
      .getByRole("link");
    const last = rows.last();
    const code = (await last.locator(".mono").textContent()) ?? "";
    await last.scrollIntoViewIfNeeded();
    const y = await page.evaluate(() => scrollY);
    await last.click();
    await expect(band).toContainText(code);
    await expect(last).toHaveAttribute("aria-current", "true");
    expect(await page.evaluate(() => scrollY)).toBe(y);
    // The keys step the needle back a sentence or a band at a time.
    const before = Number(await needle.inputValue());
    await needle.press("ArrowLeft");
    await expect
      .poll(async () => Number(await needle.inputValue()))
      .toBeLessThan(before);
    await expect(needle).toHaveAttribute("aria-valuetext", /reading /);
  });

  test("past the last note the needle holds the run-out, and the top the lead-in", async ({
    page,
  }) => {
    const many = fallbackProjects.find((p) => p.stack.length > 1);
    test.skip(!many, "no release with two bands");
    await gotoSettled(page, `/projects/${many?.slug ?? ""}`);
    const needle = page.getByRole("slider", { name: "Needle" });
    await expect(needle).toBeAttached();
    // Down to the footer: the notes are read, so the needle is at the end.
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    await expect.poll(async () => Number(await needle.inputValue())).toBe(1000);
    // Page Down at the end never moves it back.
    await needle.evaluate((el) => el.focus({ preventScroll: true }));
    await page.keyboard.press("PageDown");
    expect(Number(await needle.inputValue())).toBe(1000);
    // Straight back to the top: the lead-in, not the middle of side A.
    await page.evaluate(() => scrollTo(0, 0));
    await expect.poll(async () => Number(await needle.inputValue())).toBe(0);
    // A track plays its own sentence, and a tool is named only where the
    // sentence names it.
    const head = page.locator(".needle-readout-head");
    const line = page.locator(".needle-readout-line[data-shown]");
    for (const row of await page.locator(".tracklist [data-cut]").all()) {
      await row.click();
      const title = (await row.locator(".track-title").textContent()) ?? "";
      await expect(line).toHaveText(title);
      const text = (await head.textContent()) ?? "";
      const named = /names (.+)$/.exec(text)?.[1]?.split(", ") ?? [];
      for (const name of named) expect(title).toContain(name);
    }
  });

  test("taking the tonearm keeps the deck where it is", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse drag; touch is in the manual pass");
    const many = fallbackProjects.find((p) => p.stack.length > 1);
    test.skip(!many, "no release with two bands");
    await gotoSettled(page, `/projects/${many?.slug ?? ""}`);
    await page
      .locator("[data-needle-surface][data-armed]")
      .waitFor({ state: "attached" });
    await page.evaluate(() => scrollTo(0, 0));
    const point = await page.evaluate(() => {
      const el = document.querySelector("[data-needle-surface]");
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const hits: number[][] = [];
      for (
        let y = Math.max(0, r.top);
        y < Math.min(innerHeight, r.bottom);
        y += 4
      )
        for (let x = r.left; x < r.right; x += 4)
          if (document.elementFromPoint(x, y) === el) hits.push([x, y]);
      return hits[Math.floor(hits.length / 2)] ?? null;
    });
    const [x = 0, y = 0] = point ?? [];
    test.skip(!point, "the grip is covered");
    const slot = page.locator("[data-scene-slot]");
    const top = (await slot.boundingBox())?.y;
    const needle = page.getByRole("slider", { name: "Needle" });
    const line = page.locator(".needle-readout-line[data-shown]");
    const first = await line.textContent();
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (const dx of [-60, -140, -260]) {
      await page.mouse.move(x + dx, y, { steps: 5 });
      expect(await page.evaluate(() => scrollY)).toBe(0);
      expect((await slot.boundingBox())?.y).toBe(top);
    }
    await page.mouse.up();
    expect(Number(await needle.inputValue())).toBeGreaterThan(0);
    await expect.poll(() => line.textContent()).not.toBe(first);
  });

  test("credits are facts, notes are text", async ({ page }) => {
    const first = fallbackProjects[0];
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    await expect(page.getByRole("heading", { name: "Credits" })).toBeVisible();
    await expect(page.locator(".credits dl")).toBeVisible();
  });
});

test.describe("runout: the still is a deck too", () => {
  test.use({ reducedMotion: "reduce" });
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("Play and Turn over work on the drawn still", async ({ page }) => {
    await gotoSettled(page, "/");
    const play = page.getByRole("button", { name: "Play" });
    const turn = page.getByRole("button", { name: /^Turn over to Side B$/ });
    await expect(play).toBeVisible();
    await expect(turn).toBeVisible();
    await play.click();
    await expect(play).toHaveAttribute("aria-pressed", "true");
    // Reduced motion: the stylus is set down, nothing turns.
    expect(
      await page.evaluate(
        () =>
          document
            .getAnimations()
            .filter(
              (a) => a instanceof CSSAnimation && a.animationName === "ro-spin"
            ).length
      )
    ).toBe(0);
    await play.click();
    await turn.click();
    await expect(
      page.getByRole("button", { name: /^Turn over to Side A$/ })
    ).toBeVisible();
    await expect(page.locator("[data-scene-poster] .poster-swap")).toHaveCount(
      1
    );
  });

  test("a still play says so, and ends", async ({ page }) => {
    await page.clock.install();
    await gotoSettled(page, "/");
    const play = page.getByRole("button", { name: "Play" });
    await play.click();
    await expect(play).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-still-play]")).toBeVisible();
    await page.clock.fastForward(91_000);
    await expect(play).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator("[data-still-play]")).toHaveCount(0);
  });

  test("the lathe cuts at once with motion off", async ({ page }) => {
    await gotoSettled(page, "/lab");
    await page.locator(".lathe[data-ready]").waitFor({ state: "attached" });
    await page.getByRole("button", { name: /^Cut take 01$/ }).click();
    await expect(page.locator("[data-lathe-status]")).toContainText("cut in");
    await expect(page.locator(".lathe-log li:not([data-cut])")).toHaveCount(0);
    await expect(page.locator(".lathe")).not.toHaveAttribute(
      "data-cutting",
      /.*/
    );
  });
});

test.describe("runout: the gatefold and the one-sheet", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("the liner notes are readable once the fold is scrolled open", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    await page
      .getByRole("heading", { name: "Repertoire" })
      .scrollIntoViewIfNeeded();
    await expect(page.locator(".gatefold-bio")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Repertoire" })
    ).toBeVisible();
  });

  test("wide, the sleeve opens in place, by button as well as by scroll", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "narrow screens lay it open");
    await gotoSettled(page, "/about");
    const flap = page.locator(".gatefold-flap");
    const turned = () =>
      flap.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m11);
    // Closed: the title and the open control in view, the cover over the right panel.
    await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();
    expect(await turned()).toBeLessThan(-0.9);
    await page.getByRole("button", { name: "Open the sleeve" }).click();
    await expect.poll(turned, { timeout: 5000 }).toBeGreaterThan(0.99);
    // Open and still pinned: the notes and the repertoire side by side, in view.
    await expect(page.locator(".gatefold-bio")).toBeInViewport();
    await expect(
      page.getByRole("heading", { name: "Repertoire" })
    ).toBeInViewport();
  });

  test("the one-sheet prints on one sheet of A4", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    // Readable on paper: nothing under 8pt, the body at 9pt or more.
    const sizes = await page.locator(".one-sheet").evaluate((sheet) => {
      const px: number[] = [];
      const body: number[] = [];
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        px.push(size);
        if (!el.closest(".font-mono") && el.closest("li, dd, p"))
          body.push(size);
      }
      return { min: Math.min(...px), body: Math.min(...body) };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.66);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
  });

  test("a release prints as one column", async ({ page, isMobile }) => {
    test.skip(isMobile, "one print check is enough");
    const first = fallbackProjects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    await page.emulateMedia({ media: "print" });
    const deck = await page.locator(".platter").boundingBox();
    const notes = await page.locator(".notes").boundingBox();
    expect(deck && notes ? notes.y >= deck.y + deck.height - 1 : false).toBe(
      true
    );
  });

  test("an internal link opens no preview card", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/lab");
    const link = page.locator("main a[href^='/']").first();
    await link.hover();
    await page.waitForTimeout(900);
    await expect(page.locator("[data-link-preview]")).toHaveCount(0);
  });

  test("the one-sheet never prints a local host", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("main")).not.toContainText("localhost");
  });
});

test.describe("runout: the empty crate", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("a missing page is an empty crate listing every page", async ({
    page,
  }) => {
    const response = await page.goto("/no-such-release");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "An empty crate" })
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "Every page", exact: true })
        .getByRole("link")
    ).toHaveCount(8);
  });
});

test.describe("runout: singles and the jukebox", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("every single can be turned over", async ({ page }) => {
    await gotoSettled(page, "/work");
    const singles = page.locator(".single");
    await expect(singles.locator("[data-turn]")).toHaveCount(
      await singles.count()
    );
    await expect(singles.locator(".seven-disc-b")).toHaveCount(
      await singles.count()
    );
  });

  test("a single turns over to its B-side and back", async ({ page }) => {
    await gotoSettled(page, "/work");
    const single = page
      .locator(".single")
      .filter({ has: page.locator("[data-turn]") })
      .first();
    const turn = single.getByRole("button", { name: "Turn over" });
    await expect(turn).toBeVisible();
    for (const [pressed, side] of [
      ["true", "B"],
      ["false", "A"],
    ]) {
      await turn.click();
      await expect(turn).toHaveAttribute("aria-pressed", pressed ?? "");
      await expect(single).toHaveAttribute("data-side", side ?? "");
    }
  });

  test("a code plays its strip, and pressing it again stops", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const code = page.getByRole("button", { name: /^Play A1$/ });
    const display = page.locator("[data-display]");
    await code.click();
    await expect(code).toHaveAttribute("aria-pressed", "true");
    await expect(display).toContainText("Playing A1");
    await code.click();
    await expect(code).toHaveAttribute("aria-pressed", "false");
    await expect(display).not.toContainText("Playing");
  });

  test("the deck is empty at rest, and a record's code on the machine plays it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the strips are the touch way in");
    await gotoSettled(page, "/now");
    const mech = page.locator(".jukebox-mech");
    // More slots than selections, so the magazine reads as a magazine.
    const records = mech.locator(".mech-slot[data-slot]");
    const empty = mech.locator(".mech-slot[data-empty]");
    expect(await empty.count()).toBeGreaterThan(0);
    // At rest no record is on the deck.
    expect(
      await mech
        .locator(".jukebox-45")
        .evaluate((el) => getComputedStyle(el).opacity)
    ).toBe("0");
    await page.locator(".jukebox[data-selectable]").waitFor();
    const label = records.first().locator(".mech-code");
    const colour = () => label.evaluate((el) => getComputedStyle(el).color);
    const resting = await colour();
    await records.first().hover();
    await expect.poll(colour).not.toBe(resting);
    await records.first().click();
    await expect(
      page.getByRole("button", { name: /^Play A1$/ })
    ).toHaveAttribute("aria-pressed", "true");
    await expect(records.first()).toHaveAttribute("data-out", "");
  });

  test("on a phone the machine takes no taps; the strips do", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a narrow screen");
    await gotoSettled(page, "/now");
    await page.locator(".jukebox[data-selectable]").waitFor();
    await expect(
      page.locator(".jukebox-mech .mech-slot[data-slot]").first()
    ).toHaveCSS("pointer-events", "none");
  });

  test("on paper no name is printed over a small sleeve", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/work");
    await page.emulateMedia({ media: "print" });
    await expect(
      page.locator(".single-sleeve .seven-print:visible")
    ).toHaveCount(0);
    await expect(page.locator(".single h2").first()).toBeVisible();
  });

  test("with motion off the 45 is simply on the deck", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/now");
    const code = page.getByRole("button", { name: /^Play A1$/ });
    await code.click();
    await expect(code).toHaveAttribute("aria-pressed", "true");
    const running = await page.evaluate(
      () =>
        document
          .getAnimations()
          .filter(
            (a) =>
              a.effect instanceof KeyframeEffect &&
              a.effect.target?.closest(".jukebox-mech") &&
              a.playState === "running"
          ).length
    );
    expect(running).toBe(0);
  });
});

test.describe("runout: the cutting room and the inner sleeve", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("the lathe starts blank and cuts a take, band by band, then rests", async ({
    page,
  }) => {
    await gotoSettled(page, "/lab");
    const lathe = page.locator(".lathe");
    const line = lathe.locator(".lathe-line[data-shown]");
    await page.locator(".lathe[data-ready]").waitFor({ state: "attached" });
    // The poster: a blank lacquer, every band still to cut.
    await expect(line).toContainText("a blank lacquer");
    await expect(lathe.locator(".lathe-log li[data-cut]")).toHaveCount(0);
    // On paper the resting page prints one line, not the shown one over it.
    await page.emulateMedia({ media: "print" });
    await expect(lathe.locator(".lathe-line:visible")).toHaveCount(1);
    await page.emulateMedia({ media: "screen" });
    // The head by keys: in a step it cuts the first band.
    const head = page.getByRole("slider", { name: "Cutting head" });
    await head.focus();
    await page.keyboard.press("ArrowRight");
    await expect(line).toContainText("Cutting band 1 of");
    await expect(head).toHaveAttribute("aria-valuetext", /Cutting band 1 of/);
    // Back out, the head rides lifted over what it cut: part cut.
    await page.keyboard.press("Home");
    await expect(line).toContainText("part cut");
    await page.keyboard.press("End");
    await page.keyboard.press("Home");
    await expect(line).toContainText("cut in");
    await expect(lathe.locator(".lathe-log li:not([data-cut])")).toHaveCount(0);
    // A new lacquer, then the lathe runs the whole cut and lifts to rest.
    await page.getByRole("button", { name: "New lacquer" }).click();
    await expect(line).toContainText("a blank lacquer");
    await page.getByRole("button", { name: /^Cut take 01$/ }).click();
    await expect(page.locator("[data-lathe-status]")).toContainText("Cutting");
    await expect(page.locator("[data-lathe-status]")).toContainText("cut in", {
      timeout: 15_000,
    });
    await expect(head).toHaveValue("0");
    await expect(lathe).not.toHaveAttribute("data-cutting", /.*/);
    // A run stopped by hand takes its "Cutting" with it.
    await page.getByRole("button", { name: "New lacquer" }).click();
    await page.getByRole("button", { name: /^Cut take 01$/ }).click();
    const status = page.locator("[data-lathe-status]");
    await expect(status).toContainText("Cutting");
    await head.focus();
    await page.keyboard.press("ArrowRight");
    await expect(status).toHaveText("");
    // At rest nothing runs.
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              document.getAnimations().filter((a) => a.playState === "running")
                .length
          ),
        { timeout: 5000 }
      )
      .toBe(0);
  });

  test("a drag on the carriage cuts in, and a release off the page ends it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse drag; the finger is in the swipe test");
    await gotoSettled(page, "/lab");
    await page.locator(".lathe[data-ready]").waitFor({ state: "attached" });
    const stage = page.locator(".lathe-stage");
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    if (!box) throw new Error("no stage");
    const head = page.getByRole("slider", { name: "Cutting head" });
    const y = box.y + box.height / 2;
    // The press does not jump the head; the pull leftwards cuts.
    await page.mouse.move(box.x + box.width * 0.8, y);
    await page.mouse.down();
    await expect(head).toHaveValue("0");
    await page.mouse.move(box.x + box.width * 0.7, y, { steps: 8 });
    const cut = Number(await head.inputValue());
    expect(cut).toBeGreaterThan(10);
    await expect(page.locator(".lathe")).toHaveAttribute("data-cutting", "");
    await page.mouse.up();
    await expect(page.locator(".lathe")).not.toHaveAttribute(
      "data-moving",
      /.*/
    );
    // Moving over it with no button held drags nothing.
    await page.mouse.move(box.x + box.width * 0.3, y, { steps: 6 });
    expect(Number(await head.inputValue())).toBe(cut);
  });

  test("a finger cuts by a sideways pull on the carriage, and a tap cuts nothing", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a finger");
    await gotoSettled(page, "/lab");
    await page.locator(".lathe[data-ready]").waitFor({ state: "attached" });
    const stage = page.locator(".lathe-stage");
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    if (!box) throw new Error("no stage");
    const head = page.getByRole("slider", { name: "Cutting head" });
    const y = box.y + box.height / 2;
    await page.touchscreen.tap(box.x + box.width * 0.3, y);
    await expect(head).toHaveValue("0");
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + box.width * 0.8;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 8; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x - i * 12, y: y + 1 }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await cdp.detach();
    await expect
      .poll(async () => Number(await head.inputValue()))
      .toBeGreaterThan(20);
  });

  test("the record slides out of its inner sleeve by range and by tap", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const range = page.getByRole("slider", { name: "Slide it out" });
    const line = page.locator(".inner-line[data-shown]");
    await range.focus();
    await page.keyboard.press("End");
    await expect(line).toContainText("Out of its sleeve");
    await page.keyboard.press("Home");
    await expect(line).toContainText("In its sleeve");
    // Halfway out the label is at the mouth; the bands pass on the way.
    await range.fill("48");
    await expect(line).toContainText("The label");
    await range.fill("20");
    await expect(line).toContainText("Band");
    // A tap on the sleeve pulls it out, another pushes it back.
    const stage = page.locator(".inner-stage[data-ready]");
    await stage.click();
    await expect(range).toHaveValue("100");
    await stage.click();
    await expect(range).toHaveValue("0");
  });

  test("a drag slides the record, and a release off the page ends it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse drag; touch is in the manual pass");
    await gotoSettled(page, "/about");
    const stage = page.locator(".inner-stage[data-ready]");
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    if (!box) throw new Error("no stage");
    const range = page.getByRole("slider", { name: "Slide it out" });
    const before = Number(await range.inputValue());
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.25, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.45, y, { steps: 8 });
    await page.mouse.up();
    const after = Number(await range.inputValue());
    expect(after).toBeGreaterThan(before);
    // The click that ends a drag is not a tap: the record stays put.
    expect(Number(await range.inputValue())).toBe(after);
    // Moving back over it with no button held drags nothing.
    await page.mouse.move(box.x + box.width * 0.1, y, { steps: 6 });
    expect(Number(await range.inputValue())).toBe(after);
  });

  test("Home and Work print on few sheets", async ({ page, isMobile }) => {
    test.skip(isMobile, "one print check is enough");
    const sheets: { path: string; most: number }[] = [
      { path: "/", most: 3 },
      { path: "/work", most: 4 },
      { path: "/lab", most: 1 },
      { path: "/ask", most: 1 },
    ];
    for (const { path, most } of sheets) {
      await gotoSettled(page, path);
      await page.emulateMedia({ media: "print" });
      const pdf = await page.pdf({ preferCSSPageSize: true });
      const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
      expect(pages.length).toBeLessThanOrEqual(most);
      await page.emulateMedia({ media: "screen" });
    }
  });
});

test.describe("runout: the pigeonholes", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "runout",
      `Run-out only (mobile: ${isMobile})`
    );
  });

  test("the pigeonholes open by key, by click, by tap and by a sweep, and never take a scroll", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/ask");
    const body = page.locator(".rack-body");
    await expect(body).toHaveAttribute("data-bound", "");
    const group = page.getByRole("group", { name: "Look in a pigeonhole" });
    const coupons = group.getByRole("radio", { name: /^Coupons/ });
    const unread = group.getByRole("radio", { name: /^To be read/ });
    const awaiting = group.getByRole("radio", { name: /^Awaiting a reply/ });
    const answered = group.getByRole("radio", { name: /^Answered/ });
    const note = (key: string) =>
      page.locator(`.rack-note[data-hole="${key}"]`);
    await expect(coupons).toBeChecked();
    await expect(note("coupons")).toBeVisible();
    await expect(note("answered")).toBeHidden();
    // Every hole's note is in the page whichever is open.
    await expect(page.locator(".rack-note")).toHaveCount(4);
    // A hole's name carries its count: from the data, or "empty".
    await expect(awaiting).toHaveAccessibleName(
      /^Awaiting a reply \((empty|\d+ letters?)\)$/
    );
    const holes = page.locator(".rack-hole");
    const cabinet = page.locator(".rack-cabinet");
    await cabinet.scrollIntoViewIfNeeded();
    if (!isMobile) {
      await coupons.focus();
      await page.keyboard.press("ArrowRight");
      await expect(unread).toBeChecked();
      await page.keyboard.press("End");
      await expect(answered).toBeChecked();
      await expect(answered).toBeFocused();
      await page.keyboard.press("Home");
      await expect(coupons).toBeChecked();
      // A sweep across the rack opens each hole it passes; released off it, it ends.
      const a = await holes.nth(0).boundingBox();
      const d = await holes.nth(3).boundingBox();
      if (!a || !d) throw new Error("the holes have no box");
      const y = a.y + a.height * 0.4;
      await page.mouse.move(a.x + 16, y);
      await page.mouse.down();
      await page.mouse.move(d.x + 16, y, { steps: 10 });
      await expect(body).toHaveAttribute("data-sweeping", "");
      await expect(answered).toBeChecked();
      await page.mouse.move(d.x + 16, y + 400, { steps: 2 });
      await page.mouse.up();
      await expect(body).not.toHaveAttribute("data-sweeping", "");
      await holes.nth(2).click();
      await expect(awaiting).toBeChecked();
    } else {
      // A finger moving up the rack scrolls the page and opens nothing.
      const box = await cabinet.boundingBox();
      if (!box) throw new Error("the rack has no box");
      const cdp = await page.context().newCDPSession(page);
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      const before = await page.evaluate(() => window.scrollY);
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: y - i * 20 }],
        });
      }
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(before + 40);
      await expect(coupons).toBeChecked();
      await cabinet.scrollIntoViewIfNeeded();
      const c = await holes.nth(2).boundingBox();
      if (!c) throw new Error("the hole has no box");
      await page.touchscreen.tap(c.x + c.width / 2, c.y + c.height / 3);
      await expect(awaiting).toBeChecked();
    }
    await expect(note("awaiting")).toBeVisible();
    await expect(note("awaiting")).toContainText(
      /No letter is waiting for a reply|Letter \d{3}/
    );
    // On paper the rack goes and all four notes print.
    await page.emulateMedia({ media: "print" });
    await expect(cabinet).toBeHidden();
    await expect(note("coupons")).toBeVisible();
    await expect(note("answered")).toBeVisible();
    await page.emulateMedia({ media: "screen" });
  });
});

test.describe("runout: a swipe that starts on a range scrolls", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  /** A finger drawn up the screen from the middle of `box`, then lifted. */
  const swipeUp = async (
    page: Page,
    box: { x: number; y: number; width: number; height: number }
  ) => {
    const cdp = await page.context().newCDPSession(page);
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let i = 1; i <= 8; i++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + i, y: y - i * 20 }],
      });
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await cdp.detach();
  };

  for (const { path, name, ready } of [
    { path: "/lab", name: "Cutting head", ready: ".lathe[data-ready]" },
    { path: "/about", name: "Slide it out", ready: ".inner-stage[data-ready]" },
    {
      path: "/projects",
      name: "Dig through the crate",
      ready: "#crate[data-dug]",
    },
    { path: "/projects/lipi", name: "Needle", ready: "[data-armed]" },
  ]) {
    test(`on ${path}, the ${name} range keeps its value under an upright swipe`, async ({
      page,
      isMobile,
    }) => {
      test.skip(!isMobile, "a finger");
      await gotoSettled(page, path);
      await page.locator(ready).first().waitFor({ state: "attached" });
      const range = page.getByRole("slider", { name });
      await range.scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, -120));
      const before = await range.inputValue();
      const box = await range.boundingBox();
      if (!box) throw new Error("the range has no box");
      // Press near the far end, where a native range would jump to.
      const start = await page.evaluate(() => window.scrollY);
      await swipeUp(page, { ...box, x: box.x + box.width * 0.4 });
      await expect
        .poll(() => page.evaluate(() => window.scrollY))
        .toBeGreaterThan(start + 40);
      expect(await range.inputValue()).toBe(before);
    });
  }
});

test.describe("runout: the sleeve carried to the platter", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "runout", "Run-out only");
  });

  test("pulling a release morphs its sleeve into the turntable", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one viewport is enough");
    await gotoSettled(page, "/projects");
    await page.locator("[data-dug]").waitFor({ state: "attached" });
    // Read the animations as the transition reports ready: polling frames
    // can miss the whole carry on a loaded machine.
    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = (update) => {
        const transition = start(update);
        void transition.ready.then(() => {
          document.documentElement.dataset.carried = document
            .getAnimations()
            .map((a) =>
              a.effect instanceof KeyframeEffect
                ? (a.effect.pseudoElement ?? "")
                : ""
            )
            .filter((n) => n.includes("(ro-stage)"))
            .join(" ");
        });
        return transition;
      };
    });
    await page.locator("[data-card][data-front] a.crate-pull").click();
    await expect(page).toHaveURL(/\/projects\/[^/]+$/);
    // The sleeve is the old image, the turntable the new.
    const root = page.locator("html");
    await expect(root).toHaveAttribute(
      "data-carried",
      /::view-transition-old\(ro-stage\)/
    );
    await expect(root).toHaveAttribute(
      "data-carried",
      /::view-transition-new\(ro-stage\)/
    );
  });

  test("the sleeve lands on the stage's own sleeve, square on square", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one viewport is enough");
    await gotoSettled(page, "/projects");
    await page.locator("[data-dug]").waitFor({ state: "attached" });
    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = (update) => {
        const transition = start(update);
        void transition.ready.then(() => {
          const group = document
            .getAnimations()
            .find(
              (a) =>
                a.effect instanceof KeyframeEffect &&
                a.effect.pseudoElement === "::view-transition-group(ro-stage)"
            );
          const frames =
            group?.effect instanceof KeyframeEffect
              ? group.effect.getKeyframes()
              : [];
          const box = (i: number) => {
            const frame = frames.at(i);
            return [
              parseFloat(String(frame?.width)),
              parseFloat(String(frame?.height)),
            ];
          };
          document.documentElement.dataset.boxes = JSON.stringify([
            box(0),
            box(-1),
          ]);
        });
        return transition;
      };
    });
    await page.locator("[data-card][data-front] a.crate-pull").click();
    await expect(page).toHaveURL(/\/projects\/[^/]+$/);
    await expect(page.locator("html")).toHaveAttribute("data-boxes", /\d/);
    const boxes: unknown = JSON.parse(
      (await page.locator("html").getAttribute("data-boxes")) ?? "[]"
    );
    // From the crate's square face to the stage's square sleeve, not to the
    // stage's wide box.
    expect(boxes).toEqual([
      [expect.any(Number), expect.any(Number)],
      [expect.any(Number), expect.any(Number)],
    ]);
    if (!Array.isArray(boxes)) return;
    for (const pair of boxes) {
      if (!Array.isArray(pair)) continue;
      const [w, h] = pair.map(Number);
      expect(Math.abs((w ?? 0) - (h ?? 1))).toBeLessThan(3);
    }
    // The stage's sleeve carries the name; the stage's box does not.
    expect(
      await page
        .locator("[data-stage-sleeve]")
        .evaluate((el) => getComputedStyle(el).viewTransitionName)
    ).toBe("ro-stage");
    expect(
      await page
        .locator("[data-scene-slot]")
        .evaluate((el) => getComputedStyle(el).viewTransitionName)
    ).toBe("none");
  });

  test("the back link carries the sleeve home to the front of the crate", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one viewport is enough");
    await gotoSettled(page, "/projects/lipi");
    await page.evaluate(() => {
      const start = document.startViewTransition.bind(document);
      document.startViewTransition = (update) => {
        const transition = start(update);
        void transition.ready.then(() => {
          document.documentElement.dataset.carried = document
            .getAnimations()
            .map((a) =>
              a.effect instanceof KeyframeEffect
                ? (a.effect.pseudoElement ?? "")
                : ""
            )
            .filter((n) => n.includes("(ro-stage)"))
            .join(" ");
        });
        return transition;
      };
    });
    const back = page.getByRole("link", { name: "Back to the crate" });
    await back.scrollIntoViewIfNeeded();
    await back.click();
    await expect(page).toHaveURL(/\/projects$/);
    const root = page.locator("html");
    await expect(root).toHaveAttribute(
      "data-carried",
      /::view-transition-old\(ro-stage\)/
    );
    await expect(root).toHaveAttribute(
      "data-carried",
      /::view-transition-new\(ro-stage\)/
    );
    // Home, it stands at the front, and keeps no name.
    const front = page.locator("li[data-project][data-front]");
    await expect(front).toHaveCount(1);
    await expect(front.locator("a[data-project-link]")).toHaveAttribute(
      "href",
      /\/projects\/lipi$/
    );
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            [...document.querySelectorAll<HTMLElement>(".crate-face")].filter(
              (el) => el.style.viewTransitionName !== ""
            ).length
        )
      )
      .toBe(0);
  });

  test("on a phone a sleeve scrolled off screen is not carried", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a phone");
    await gotoSettled(page, "/projects");
    await page.locator("[data-dug]").waitFor({ state: "attached" });
    const pull = page.locator("[data-card][data-front] a.crate-pull");
    await pull.evaluate((el) => el.scrollIntoView({ block: "end" }));
    await page.evaluate(() => {
      window.addEventListener(
        "click",
        () => {
          const faces = [
            ...document.querySelectorAll<HTMLElement>(".crate-face"),
          ];
          const front = document.querySelector<HTMLElement>(
            "li[data-project][data-front] .crate-face"
          );
          const r = front?.getBoundingClientRect();
          const seen = r
            ? (Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / r.height
            : 0;
          document.documentElement.dataset.named = String(
            faces.filter((el) => el.style.viewTransitionName !== "").length
          );
          document.documentElement.dataset.seen = seen >= 0.5 ? "1" : "0";
        },
        { once: true }
      );
    });
    await pull.tap();
    const root = page.locator("html");
    await expect(root).toHaveAttribute("data-seen", /[01]/);
    // Named only when it is mostly on screen.
    expect(await root.getAttribute("data-named")).toBe(
      await root.getAttribute("data-seen")
    );
  });

  test("with reduced motion nothing is carried", async ({ page, isMobile }) => {
    test.skip(isMobile, "one viewport is enough");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects");
    await page.locator("[data-dug]").waitFor({ state: "attached" });
    // Read the sleeves as the click reaches the window, after the crate's
    // own listener has run and before the page changes.
    await page.evaluate(() => {
      window.addEventListener(
        "click",
        () => {
          document.documentElement.dataset.named = String(
            [...document.querySelectorAll<HTMLElement>(".crate-face")].filter(
              (el) => el.style.viewTransitionName !== ""
            ).length
          );
        },
        { once: true }
      );
    });
    await page.locator("[data-card][data-front] a.crate-pull").click();
    await expect(page.locator("html")).toHaveAttribute("data-named", "0");
  });
});
