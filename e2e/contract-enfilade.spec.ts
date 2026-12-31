import { expect, test, type Page } from "@playwright/test";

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
    // The arrow keys bind once the walk is seen to be on screen, which is
    // also when its bar shows.
    await expect(walk.locator("..")).not.toHaveClass(/opacity-0/);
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
      // The page is still scrolling to where the hand landed: let it arrive.
      await page.waitForFunction(async () => {
        const at = scrollY;
        await new Promise((done) => setTimeout(done, 400));
        return at > 0 && scrollY === at;
      });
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
    // The range never jumps to a finger: an upright swipe that starts on it
    // leaves the walk where it was, a tap walks to where it lands.
    const held = await walkRound.inputValue();
    await touchSwipe(page, "[data-walk-scrub] >> visible=true", 0, 70);
    await expect(walkRound).toHaveValue(held);
    await touchTap(page, "[data-walk-scrub] >> visible=true", 0.05);
    await expect
      .poll(async () => Number(await walkRound.inputValue()))
      .toBeLessThan(Number(held));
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
                // A finger in contact holds its button; let go, none.
                buttons: type === "pointerup" ? 0 : 1,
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

  test("the resume's picture rail rehangs by drag, keys and buttons", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/resume");
    const frames = page.getByRole("toolbar", { name: "Frames on the rail" });
    const names = () =>
      frames
        .getByRole("button")
        .evaluateAll((all) =>
          all.map((b) => (b.getAttribute("aria-label") ?? "").split(",")[0])
        );
    const before = await names();
    expect(before.length).toBeGreaterThan(1);
    // Each frame holds its work: the project's image or the work drawn.
    await expect(frames.locator(".rail-picture")).toHaveCount(before.length);
    for (const picture of await frames.locator(".rail-picture").all())
      expect(await picture.locator("svg, img").count()).toBe(1);
    const label = page.locator(".rail-label");
    const second = frames.getByRole("button").nth(1);
    if (isMobile) await second.tap();
    else await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await expect(label).toContainText(before[1] ?? "");
    await page.getByRole("button", { name: "Move right" }).click();
    expect((await names())[2]).toBe(before[1]);
    await page.getByRole("button", { name: "As on the sheet" }).click();
    expect(await names()).toEqual(before);

    // A sideways drag carries the first frame to the far end.
    const first = frames.getByRole("button").first();
    const box = await first.boundingBox();
    const wall = await page.locator(".rail-wall").boundingBox();
    if (box && wall && !isMobile) {
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      await page.mouse.move(wall.x + wall.width - 4, box.y + box.height / 2, {
        steps: 12,
      });
      // Carried, it leans on its cords and the frame it passes steps aside
      // into the place it left, before it is let go.
      const slot = page.locator(".rail-slot").nth(1);
      await expect
        .poll(async () => (await slot.boundingBox())?.x ?? 0)
        .toBeLessThan(box.x + 4);
      await page.mouse.up();
      // Let go, it swings and settles: the swing ends by itself.
      await expect(page.locator(".rail-slot[data-settle]")).toHaveCount(0, {
        timeout: 5_000,
      });
      await expect.poll(async () => (await names()).at(-1)).toBe(before[0]);
      await expect(page).toHaveURL(/\/resume$/);
      // The keys: Alt and an arrow moves the picked frame back one place.
      await page.keyboard.press("Alt+ArrowLeft");
      await expect.poll(async () => (await names()).at(-2)).toBe(before[0]);
    }
    await page.waitForTimeout(800);
    const frames0 = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let n = 0;
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            n++;
            return raf(cb);
          };
          setTimeout(() => resolve(n), 1000);
        })
    );
    expect(frames0).toBe(0);
  });

  test("a frame dropped with motion off is left without a swing to run", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse carry");
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/resume");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    const frame = page
      .getByRole("toolbar", { name: "Frames on the rail" })
      .getByRole("button")
      .first();
    await frame.scrollIntoViewIfNeeded();
    const box = await frame.boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width / 2, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width + 120, y, { steps: 8 });
    await page.mouse.up();
    await expect(page.locator(".rail-slot[data-settle]")).toHaveCount(0);
  });

  test("the resume prints on one A4 sheet without the rail, nothing under 8pt", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print does not depend on the device");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".rail")).toBeHidden();
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    const min = await page.locator("main").evaluate((main) => {
      const sizes: number[] = [];
      const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        sizes.push(parseFloat(getComputedStyle(el).fontSize));
      }
      return Math.min(...sizes);
    });
    expect(min).toBeGreaterThanOrEqual(10.66);
  });

  test("the lab's light table reads the study under four lights", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/lab");
    const lamps = page.getByRole("radiogroup", { name: "Light on the table" });
    await expect(lamps.getByRole("radio")).toHaveCount(4);
    const note = page.locator(".table-note [aria-live]");
    await expect(note).toContainText("as it hangs");
    const uv = lamps.getByRole("radio", { name: /Ultraviolet/ });
    if (isMobile) await uv.tap();
    else await uv.click();
    await expect(uv).toHaveAttribute("aria-checked", "true");
    await expect(note).toContainText("fluoresce");
    await expect(page.locator(".table-bench")).toHaveAttribute(
      "data-light",
      "ultraviolet"
    );
    if (!isMobile) {
      await page.keyboard.press("2");
      await expect(lamps.getByRole("radio", { name: /Raking/ })).toBeFocused();
      await expect(note).toContainText("how it is handled");
      await page.keyboard.press("ArrowRight");
      await expect(note).toContainText("what it shows");
    }
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".table-bench")).toBeHidden();
  });
  test("the biography wall's revolving case turns by drag, dial and keys", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/about");
    const dial = page.getByRole("slider", { name: "Turn the case" });
    const front = page.locator(".case-face[data-front]");
    const n = await page.locator(".case-face").count();
    expect(n).toBeGreaterThan(2);
    await expect(dial).toHaveAttribute("aria-valuenow", "1");
    await expect(front).toHaveAttribute("data-face", "0");
    // Only the face in front is read; the others are behind the glass.
    await expect(page.locator(".case-face[aria-hidden]")).toHaveCount(n - 1);

    if (isMobile) {
      await page.locator(".case-notch").nth(2).tap();
      await expect(dial).toHaveAttribute("aria-valuenow", "3");
    } else {
      // A sideways drag of more than half a face brings the next one round.
      await page.locator(".case-stage").scrollIntoViewIfNeeded();
      const drum = await page.locator(".case-drum").boundingBox();
      expect(drum).not.toBeNull();
      // One face a face width: the column's own width, not its projected box.
      const face = await page
        .locator(".case-drum")
        .evaluate((el) => (el instanceof HTMLElement ? el.offsetWidth : 0));
      if (drum) {
        const y = drum.y + 60;
        const x = drum.x + drum.width / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x - face * 0.6, y, { steps: 10 });
        await page.mouse.up();
        await expect(dial).toHaveAttribute("aria-valuenow", "2");
        await expect(front).toHaveAttribute("data-face", "1");
      }
      await dial.focus();
      await page.keyboard.press("End");
      await expect(dial).toHaveAttribute("aria-valuenow", String(n));
      await page.keyboard.press("ArrowLeft");
      await expect(dial).toHaveAttribute("aria-valuenow", String(n - 1));
      await page.keyboard.press("Home");
      await expect(dial).toHaveAttribute("aria-valuenow", "1");
      await expect(page).toHaveURL(/\/about$/);
    }

    // A vertical swipe that starts on the glass leaves the case alone.
    const before = await dial.getAttribute("aria-valuenow");
    await touchSwipe(page, ".case-stage", 0, 60);
    await expect(dial).toHaveAttribute("aria-valuenow", before ?? "");

    await page.waitForTimeout(1000);
    expect(await countFrames(page)).toBe(0);

    // In print every case is listed flat, its labels inked, on a sheet's width.
    await page.setViewportSize({ width: 794, height: 1100 });
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".case-face").last()).toBeVisible();
    await expect(page.locator(".case-face").last().locator("ul")).toHaveCSS(
      "opacity",
      "1"
    );
    await expect(page.locator(".case-dial")).toBeHidden();
  });

  test("a short drag stays on its face, whichever face is in front", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const dial = page.getByRole("slider", { name: "Turn the case" });
    const drum = page.locator(".case-drum");
    await dial.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(dial).toHaveAttribute("aria-valuenow", "3");
    await page.locator(".case-stage").scrollIntoViewIfNeeded();
    // Wait out the turn, so the drag starts from the settled face.
    await page.waitForTimeout(1500);
    const turn = () =>
      drum.evaluate((el) =>
        Number.parseFloat(el.style.getPropertyValue("--turn"))
      );
    const rest = await turn();
    const box = await page.locator(".case-stage").boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    const x = box.x + box.width / 2;
    const y = box.y + 80;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x - 60, y, { steps: 6 });
    // Sixty pixels is a fraction of a face width: well under one face.
    expect(Math.abs((await turn()) - rest)).toBeLessThan(22.5);
    await page.mouse.up();
    await expect(dial).toHaveAttribute("aria-valuenow", "3");
  });

  test("the drawn rooms come with the page, drawn once, and hydrate in place", async ({
    page,
  }) => {
    const html = await (await page.request.get("/projects")).text();
    const shell = html.slice(0, html.indexOf("</main>"));
    expect(shell.match(/class="room-plate/g)?.length ?? 0).toBeGreaterThan(0);
    // Nothing is streamed after the shell for a script to reveal later.
    expect(html).not.toMatch(/<div hidden id="S:\d+">[^]*?room-plate/);
    // The page's RSC payload carries the plates' props, not their polygons.
    const flight = [
      ...html.matchAll(/self\.__next_f\.push\(\[1,"([^]*?)"\]\)<\/script>/g),
    ]
      .map((m) => m[1] ?? "")
      .join("");
    expect(flight).not.toContain('\\"polygon\\"');

    // The plates the server drew are the ones on screen after hydration.
    await page.addInitScript(() => {
      document.addEventListener("DOMContentLoaded", () => {
        for (const svg of document.querySelectorAll("svg.room-plate")) {
          svg.setAttribute("data-from-server", "");
        }
      });
    });
    await gotoSettled(page, "/projects");
    await page.waitForTimeout(1500);
    const plates = page.locator("svg.room-plate");
    expect(await plates.count()).toBeGreaterThan(0);
    await expect(
      page.locator("svg.room-plate:not([data-from-server])")
    ).toHaveCount(0);
  });

  test("the case turns full circle: a pull past either end comes round the back", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const dial = page.getByRole("slider", { name: "Turn the case" });
    const n = await page.locator(".case-face").count();
    await page.locator(".case-stage").scrollIntoViewIfNeeded();
    // Beside the first case stands the case's own label, not a blank bay.
    await expect(page.locator(".case-bay[data-label]").first()).toContainText(
      "The case"
    );
    const box = await page.locator(".case-stage").boundingBox();
    expect(box).not.toBeNull();
    if (!box) return;
    const face = await page
      .locator(".case-drum")
      .evaluate((el) => (el instanceof HTMLElement ? el.offsetWidth : 0));
    const y = box.y + 80;
    const pull = async (dx: number) => {
      const x = box.x + box.width / 2 - dx / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + dx, y, { steps: 10 });
      await page.mouse.up();
    };
    // From the first case a pull to the right (toward the back) brings the last.
    await pull(face * 0.5);
    await expect(dial).toHaveAttribute("aria-valuenow", String(n));
    await page.waitForTimeout(1000);
    // And from the last a pull to the left carries on round to the first.
    await pull(-face * 0.5);
    await expect(dial).toHaveAttribute("aria-valuenow", "1");
    await page.waitForTimeout(1000);
    expect(await countFrames(page)).toBe(0);
  });

  test("the revolving case stands still with motion off, one face at a time", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/about");
    await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
    await expect(page.locator(".case-face[data-front]")).toBeVisible();
    await expect(page.locator(".case-face").nth(1)).toBeHidden();
    const dial = page.getByRole("slider", { name: "Turn the case" });
    await dial.focus();
    await page.keyboard.press("ArrowRight");
    await expect(page.locator(".case-face").nth(1)).toBeVisible();
    const transform = await page
      .locator(".case-drum")
      .evaluate((el) => getComputedStyle(el).transform);
    expect(transform).toBe("none");
  });

  test("the docent's marker lights the roles open in the month it stands at", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/work");
    const range = page.getByRole("slider", { name: /docent/ });
    const marker = page.locator(".marker");
    const max = (await range.getAttribute("max")) ?? "";
    const min = (await range.getAttribute("min")) ?? "";
    await expect(range).toHaveValue(max);
    // Each row's bar colour, and whether the marker stands inside its span.
    const lit = () =>
      page.locator(".chrono-row").evaluateAll((rows) => {
        const wall = rows[0]?.closest<HTMLElement>("[data-chronology]");
        const at = parseFloat(wall?.style.getPropertyValue("--at") ?? "");
        return rows.map((row) => {
          const from = parseFloat(row.style.getPropertyValue("--from"));
          const to = parseFloat(row.style.getPropertyValue("--to"));
          const bar = row.querySelector(".chrono-bar");
          return {
            inside: from <= at && at < to,
            colour: bar ? getComputedStyle(bar).backgroundColor : "",
          };
        });
      });

    await range.focus();
    await page.keyboard.press("Home");
    await expect(range).toHaveValue(min);
    await expect(marker).toContainText("1 of");
    // The first month lights only the roles open then, and their reading names them.
    const first = await lit();
    const on = first.filter((r) => r.inside);
    const off = first.filter((r) => !r.inside);
    expect(on.length).toBeGreaterThan(0);
    expect(on.length).toBe(await marker.locator(".marker-open li").count());
    expect(new Set(on.map((r) => r.colour)).size).toBe(1);
    for (const r of off) expect(r.colour).not.toBe(on[0]?.colour);
    await page.keyboard.press("PageUp");
    await expect(range).toHaveValue(String(Number(min) + 12));

    // A vertical swipe that starts on the rail scrolls, and the marker stays.
    const held = await range.inputValue();
    await touchSwipe(page, ".marker-host", 0, 60);
    await expect(range).toHaveValue(held);
    // A tap at the right end takes it there.
    await touchTap(page, ".marker-host", 0.995);
    await expect(range).toHaveValue(max);

    if (!isMobile) {
      await page.locator(".marker-host").scrollIntoViewIfNeeded();
      const host = await page.locator(".marker-host").boundingBox();
      if (host) {
        await page.mouse.move(
          host.x + host.width - 2,
          host.y + host.height / 2
        );
        await page.mouse.down();
        await page.mouse.move(host.x + 2, host.y + host.height / 2, {
          steps: 8,
        });
        await page.mouse.up();
        await expect(range).toHaveValue(min);
      }
    }
    await page.waitForTimeout(800);
    expect(await countFrames(page)).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(marker).toBeHidden();
  });

  test("the registrar's card index riffles by drag, tab and keys", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/now");
    const group = page.getByRole("radiogroup", { name: "Cards in the index" });
    const cards = group.getByRole("radio");
    const n = await cards.count();
    expect(n).toBeGreaterThan(3);
    await expect(cards.first()).toHaveAttribute("aria-checked", "true");
    const hand = page.locator(".ci-hand");
    await expect(hand).toContainText(`card 1 of ${n}`);

    if (isMobile) {
      await cards.nth(1).tap();
      await expect(cards.nth(1)).toHaveAttribute("aria-checked", "true");
    } else {
      await cards.first().focus();
      await page.keyboard.press("ArrowRight");
      await expect(cards.nth(1)).toBeFocused();
      await expect(cards.nth(1)).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("End");
      await expect(cards.nth(n - 1)).toHaveAttribute("aria-checked", "true");
      await page.keyboard.press("Home");
      await page.keyboard.press("PageDown");
      const next = await group
        .locator("[aria-checked=true]")
        .getAttribute("aria-label");
      const firstLabel = (await cards.first().getAttribute("aria-label")) ?? "";
      expect(next?.slice(4, 8)).not.toBe(firstLabel.slice(4, 8));

      // A leftward drag across the drawer riffles on, a card a step.
      await page.keyboard.press("Home");
      await page.locator(".ci-drawer").scrollIntoViewIfNeeded();
      const drawer = await page.locator(".ci-drawer").boundingBox();
      if (drawer) {
        const y = drawer.y + drawer.height - 120;
        const x = drawer.x + drawer.width / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x - 28 * 3 - 4, y, { steps: 10 });
        await page.mouse.up();
        await expect(cards.nth(3)).toHaveAttribute("aria-checked", "true");
        await expect(hand).toContainText(`card 4 of ${n}`);
        await expect(page).toHaveURL(/\/now$/);
      }
    }

    const checked = await group
      .locator("[aria-checked=true]")
      .getAttribute("aria-label");
    await touchSwipe(page, ".ci-drawer", 0, 60);
    await expect(group.locator("[aria-checked=true]")).toHaveAttribute(
      "aria-label",
      checked ?? ""
    );

    await page.waitForTimeout(800);
    expect(await countFrames(page)).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".ci-drawer")).toBeHidden();
    await expect(page.locator("#log table").first()).toBeVisible();
  });

  test("paper keeps each drop cap with its word and gives the register its line", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print does not depend on the device");
    await gotoSettled(page, "/projects/lipi");
    await page.emulateMedia({ media: "print" });
    const floats = await page
      .locator("main p")
      .evaluateAll((ps) =>
        ps.map((p) => getComputedStyle(p, "::first-letter").float)
      );
    expect(floats).not.toContain("left");

    await page.emulateMedia({ media: "screen" });
    await gotoSettled(page, "/now");
    await page.emulateMedia({ media: "print" });
    const share = await page
      .locator("#log tbody tr")
      .first()
      .evaluate((tr) => {
        const entry = tr.children[1];
        return (
          (entry?.getBoundingClientRect().width ?? 0) /
          tr.getBoundingClientRect().width
        );
      });
    expect(share).toBeGreaterThan(0.6);
  });

  test("About and Now print on two sheets", async ({ page, isMobile }) => {
    test.skip(isMobile, "print does not depend on the device");
    for (const path of ["/about", "/now"]) {
      await gotoSettled(page, path);
      await page.emulateMedia({ media: "print" });
      const pdf = await page.pdf({ preferCSSPageSize: true });
      expect(pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g)?.length).toBe(
        2
      );
      await page.emulateMedia({ media: "screen" });
    }
  });

  test("on a phone the small parts stay usable", async ({ page, isMobile }) => {
    test.skip(!isMobile, "the phone layout");
    await gotoSettled(page, "/resume");
    await expect(page.locator(".rail-name").first()).toBeHidden();
    await gotoSettled(page, "/now");
    const tab = page.locator('.ci-tab[aria-checked="true"]');
    await tab.evaluate((el) => el.scrollIntoView({ block: "center" }));
    // The tab answers a finger past its drawn edge, above and below.
    expect(
      await tab.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [r.top - 6, r.bottom + 6].every(
          (y) => document.elementFromPoint(r.x + r.width / 2, y) === el
        );
      })
    ).toBe(true);
    await gotoSettled(page, "/lab");
    await page.getByRole("radio", { name: /Ultraviolet/ }).click();
    await expect(page.locator(".table-stamps li").first()).toHaveCSS(
      "background-color",
      "rgb(23, 18, 42)"
    );
    await gotoSettled(page, "/work");
    const range = page.locator(".marker-range");
    const tall = () =>
      page
        .locator(".marker")
        .evaluate((el) => el.getBoundingClientRect().height);
    await range.fill((await range.getAttribute("min")) ?? "");
    const first = await tall();
    await range.fill((await range.getAttribute("max")) ?? "");
    expect(await tall()).toBe(first);
  });
});

/** requestAnimationFrame calls in one second. */
async function countFrames(page: Page) {
  return page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let n = 0;
        const raf = window.requestAnimationFrame.bind(window);
        window.requestAnimationFrame = (cb) => {
          n++;
          return raf(cb);
        };
        setTimeout(() => resolve(n), 1000);
      })
  );
}

/** A finger's press, move and release on an element, as pointer events. */
async function touchSwipe(
  page: Page,
  selector: string,
  dx: number,
  dy: number
) {
  await page
    .locator(selector)
    .first()
    .evaluate(
      (el, { mx, my }) => {
        const box = el.getBoundingClientRect();
        const x = box.left + box.width / 2;
        const y = box.top + box.height / 2;
        const at = (type: string, cx: number, cy: number, buttons: number) =>
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 41,
            pointerType: "touch",
            isPrimary: true,
            clientX: cx,
            clientY: cy,
            buttons,
          });
        el.dispatchEvent(at("pointerdown", x, y, 1));
        for (let i = 1; i <= 6; i++)
          el.dispatchEvent(
            at("pointermove", x + (mx * i) / 6, y + (my * i) / 6, 1)
          );
        el.dispatchEvent(at("pointerup", x + mx, y + my, 0));
      },
      { mx: dx, my: dy }
    );
}

/** A finger's tap at a share of an element's width, as pointer events. */
async function touchTap(page: Page, selector: string, share: number) {
  await page
    .locator(selector)
    .first()
    .evaluate((el, t) => {
      const box = el.getBoundingClientRect();
      const init = {
        bubbles: true,
        cancelable: true,
        pointerId: 42,
        pointerType: "touch",
        isPrimary: true,
        clientX: box.left + box.width * t,
        clientY: box.top + box.height / 2,
      };
      el.dispatchEvent(
        new PointerEvent("pointerdown", { ...init, buttons: 1 })
      );
      el.dispatchEvent(new PointerEvent("pointerup", { ...init, buttons: 0 }));
    }, share);
}
