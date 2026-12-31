import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

editionContract("fiducial", { listSelector: "[data-project-list]" });

const first = projects[0];
const featured = projects.find((p) => p.featured) ?? first;
const firstSlug = first?.slug ?? "";
const firstName = first?.name ?? "";

test.describe("fiducial: the film gate", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("the four crosses hold the links and mark the current page", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const nav = page.getByRole("navigation", { name: "Primary" });
    for (const name of ["Projects", "Experience", "Lab", "About"])
      await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
    await expect(
      nav.getByRole("link", { name: "Projects", exact: true })
    ).toHaveAttribute("aria-current", "page");
    await expect(page.getByText(/^Roll \d+, frame \d+$/)).toBeAttached();
  });

  test("the lever advances the film to the next page", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const lever = page.getByRole("link", { name: /Advance the film to/ });
    await expect(lever).toHaveAttribute("href", "/work");
    await lever.click();
    await expect(page).toHaveURL(/\/work$/);
    await expect(
      page.getByRole("heading", { level: 1, name: "Experience" })
    ).toBeVisible();
  });
});

test.describe("fiducial: the scanning table", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("focusing a log row flies the stage and the reticle reads it", async ({
    page,
  }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, "/projects");
    const plate = page.locator(".fd-table-plate");
    const before = await plate.evaluate((el) => getComputedStyle(el).transform);
    const row = page.locator(`[data-fd-log] a[href="/projects/${firstSlug}"]`);
    await row.focus();
    await expect
      .poll(() => plate.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(before);
    await expect(
      page.locator(".fd-table-found").getByRole("link", { name: firstName })
    ).toBeVisible();
  });

  test("the table pans and resets from the keyboard", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const viewport = page.getByRole("group", { name: /Scanning table/ });
    const plate = page.locator(".fd-table-plate");
    await viewport.focus();
    await page.keyboard.press("+");
    const zoomed = await plate.evaluate((el) => getComputedStyle(el).transform);
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() => plate.evaluate((el) => getComputedStyle(el).transform))
      .not.toBe(zoomed);
    await page.getByRole("button", { name: "Whole plate" }).click();
    await expect(page.getByText(/Proj\./)).toBeVisible();
  });

  test("a camera view tilts the chamber to part near and far", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    await page.getByText("View 1", { exact: true }).click();
    await expect(page.locator(".fd-table-viewport")).toHaveAttribute(
      "data-view",
      "1"
    );
  });

  test("the table opens magnified, so the first drag moves the plate", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse drag");
    await gotoSettled(page, "/projects");
    const readout = page.locator(".fd-table-readout");
    await expect
      .poll(async () =>
        Number(/×([\d.]+)/.exec(await readout.innerText())?.[1] ?? 0)
      )
      .toBeGreaterThanOrEqual(1.6);
    const plate = page.locator(".fd-table-plate");
    // The plate's body covers the table top to bottom: no band shows.
    const covered = () =>
      page.evaluate(() => {
        const v = document.querySelector(".fd-table-viewport");
        const p = document.querySelector(".fd-table-plate");
        if (!v || !p) return false;
        const a = v.getBoundingClientRect();
        const b = p.getBoundingClientRect();
        return b.top <= a.top + 0.5 && b.bottom >= a.bottom - 0.5;
      });
    await expect.poll(covered).toBe(true);
    const before = await plate.evaluate((el) => el.style.transform);
    const box = await page.locator(".fd-table-viewport").boundingBox();
    if (!box) throw new Error("no table");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 - 120, box.y + box.height / 2, {
      steps: 6,
    });
    await page.mouse.up();
    await expect
      .poll(() => plate.evaluate((el) => el.style.transform))
      .not.toBe(before);
  });

  test("clicking a circled event flies the stage to it", async ({ page }) => {
    test.skip(projects.length < 2, "needs two projects");
    await gotoSettled(page, "/projects");
    // The second event on the plate is the log's second line.
    const name =
      (await page.locator("[data-fd-log] .fd-log-name").nth(1).textContent()) ??
      "";
    const plate = page.locator(".fd-table-plate");
    // From the whole plate, where every circled event is in view (the
    // opening magnification can leave one under the table's head).
    await page.getByRole("button", { name: "Whole plate" }).click();
    await expect(page.locator(".fd-table-readout")).toContainText("×1.0");
    const before = await plate.evaluate((el) => el.style.transform);
    await page.locator('.fd-table-mark[data-event="1"]').click();
    await expect
      .poll(() => plate.evaluate((el) => el.style.transform))
      .not.toBe(before);
    await expect(
      page.locator(".fd-table-found").getByRole("link", { name: name.trim() })
    ).toBeVisible();
    await expect(page.locator(".fd-table-readout")).toContainText("×2.4");
  });

  test("a click or tap on the circled event in the reticle opens it", async ({
    page,
    isMobile,
  }) => {
    test.skip(projects.length < 2, "needs two projects");
    await gotoSettled(page, "/projects");
    const mark = page.locator('.fd-table-mark[data-event="1"]');
    const whole = page.getByRole("button", { name: "Whole plate" });
    if (isMobile) await whole.tap();
    else await whole.click();
    await expect(page.locator(".fd-table-readout")).toContainText("×1.0");
    // The first press flies it under the reticle.
    if (isMobile) await mark.tap();
    else await mark.click();
    await expect(page.locator(".fd-table-readout")).toContainText("×2.4");
    await page.waitForTimeout(900);
    const href =
      (await page
        .locator(".fd-table-found")
        .getByRole("link")
        .getAttribute("href")) ?? "";
    expect(href).toMatch(/\/projects\//);
    // The second, on the figure now in the reticle, opens it.
    if (isMobile) await mark.tap();
    else await mark.click();
    await page.waitForURL((url) =>
      url.pathname.endsWith(href.split("/").pop() ?? "")
    );
  });

  test("turned, the tracks part through the chamber's depth", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const slices = page.locator('.fd-table-viewport [data-band="slice"]');
    expect(await slices.count()).toBeGreaterThan(2);
    const depths = await slices.evaluateAll((els) =>
      els.map((el) => getComputedStyle(el).getPropertyValue("--z").trim())
    );
    expect(new Set(depths).size).toBe(depths.length);
  });

  test("turned, the chamber stays inside its film: nothing hangs past the plate", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    await page.locator(".fd-view", { hasText: "View 1" }).click();
    // The depth is cut at the plate, and the body runs on past it on every
    // side, so a far plane can only be seen through the window.
    const depth = page.locator(".fd-table-viewport .fd-depth");
    expect(await depth.evaluate((el) => getComputedStyle(el).overflow)).toBe(
      "clip"
    );
    const reach = await page
      .locator('.fd-table-viewport [data-band="body"]')
      .evaluate((svg) => {
        const path = svg.querySelector("path");
        if (!(svg instanceof SVGSVGElement) || !path) return null;
        const box = path.getBBox();
        const view = svg.viewBox.baseVal;
        return {
          left: box.x <= -view.width * 0.5,
          right: box.x + box.width >= view.width * 1.5,
          top: box.y <= -view.height * 0.5,
          bottom: box.y + box.height >= view.height * 1.5,
        };
      });
    expect(reach).toEqual({ left: true, right: true, top: true, bottom: true });
  });
});

test.describe("fiducial: leans that only re-composite", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("a mouse leans the table and the light box by the turning element alone", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse lean");
    await gotoSettled(page, "/projects");
    const table = page.locator(".fd-table-viewport");
    await table.scrollIntoViewIfNeeded();
    const box = await table.boundingBox();
    if (!box) throw new Error("no table");
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height * 0.3);
    const stage = page.locator(".fd-depth-stage");
    await expect
      .poll(() => stage.evaluate((el) => el.style.getPropertyValue("--tilt-y")))
      .not.toBe("");
    // Written on the turning stage, never on the table round it.
    expect(
      await table.evaluate((el) => el.style.getPropertyValue("--tilt-y"))
    ).toBe("");
    await page.mouse.move(box.x - 40, box.y - 40);
    await expect
      .poll(() => stage.evaluate((el) => el.style.getPropertyValue("--tilt-y")))
      .toBe("0.0deg");

    await gotoSettled(page, "/now");
    const lightbox = page.locator(".fd-lightbox");
    const lb = await lightbox.boundingBox();
    if (!lb) throw new Error("no light box");
    const glint = page.locator(".fd-lightbox-glint > [data-glint]");
    const before = await glint.evaluate((el) => getComputedStyle(el).translate);
    await page.mouse.move(lb.x + 40, lb.y + 40);
    await page.mouse.move(lb.x + lb.width - 40, lb.y + 60, { steps: 4 });
    const frame = page.locator(".fd-lightbox-frame");
    await expect
      .poll(() => frame.evaluate((el) => el.style.getPropertyValue("--tilt-y")))
      .not.toBe("");
    // The glint moves by translate; the frame's own background never moves.
    await expect
      .poll(() => glint.evaluate((el) => getComputedStyle(el).translate))
      .not.toBe(before);
    const layers = await frame.evaluate(
      (el) =>
        getComputedStyle(el).backgroundImage.split("radial-gradient").length - 1
    );
    expect(layers).toBe(1);
  });
});

test.describe("fiducial: an event reconstructed", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("every part is read from the project itself, with nothing invented", async ({
    page,
  }) => {
    test.skip(!featured, "no projects");
    await gotoSettled(page, `/projects/${featured?.slug}`);
    await expect(
      page.getByRole("heading", { level: 1, name: featured?.name ?? "" })
    ).toBeVisible();
    const main = page.locator("main");
    await expect(main).not.toContainText("MeV");
    await expect(main).not.toContainText("Momentum");
    await expect(main.getByText("How this picture is drawn.")).toHaveCount(2);
    const tools = page.locator("section#tools");
    for (const tool of featured?.stack ?? [])
      await expect(tools.getByText(tool, { exact: true })).toBeAttached();
    await expect(page.locator("section#beam")).toBeAttached();
    expect(
      await page.locator("section.fd-readout[id^='track-']").count()
    ).toBeGreaterThan(0);
  });

  test("picking a part reads it and lights its tracks", async ({ page }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${firstSlug}`);
    const pick = page.getByRole("button", { name: "Read the beam" });
    await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#beam")).toHaveAttribute("data-reading", "");
    await expect(
      page.locator(".fd-recon-poster [data-track='beam']")
    ).toHaveAttribute("data-on", "");
  });

  test("a picked part lets go when the reader scrolls by keyboard", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "keyboard scrolling");
    test.skip(!featured, "no projects");
    await gotoSettled(page, `/projects/${featured?.slug}`);
    const buttons = page.locator(".fd-recon-pick");
    const last = buttons.last();
    await last.click();
    await expect(last).toHaveAttribute("aria-pressed", "true");
    // Let the jump land, then page back up by keyboard.
    await page.waitForTimeout(1300);
    for (let i = 0; i < 4; i++) await page.keyboard.press("PageUp");
    await expect(last).toHaveAttribute("aria-pressed", "false");
  });

  test("the camera turns the event, the stereo pair lays both views over each other", async ({
    page,
  }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${firstSlug}`);
    const picture = () =>
      page.evaluate(() =>
        [
          document
            .querySelector(".fd-recon-poster [data-path='track-1']")
            ?.getAttribute("d"),
          ...[
            ...document.querySelectorAll<HTMLElement>("[data-recon-tip]"),
          ].map((el) => el.style.transform),
        ].join("|")
      );
    const before = await picture();
    const camera = page.getByRole("slider", { name: "Camera" });
    await camera.focus();
    for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowRight");
    await expect.poll(picture).not.toBe(before);
    await page.getByRole("button", { name: "Red/cyan stereo" }).click();
    await expect(page.locator(".fd-recon-pair svg")).toHaveCount(2);
    await expect(camera).toBeDisabled();
  });

  test("with WebGL the event is live in 3D and turns with the camera", async ({
    page,
  }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${firstSlug}`);
    const live = page.locator(".fd-recon-slot [data-scene-live]");
    const ready = await live
      .waitFor({ state: "attached", timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!ready, "no WebGL here: the drawing stands in");
    const tip = page.locator("[data-recon-tip]").first();
    await expect(tip).toBeVisible();
    const before = await tip.evaluate((el) => el.style.transform);
    const camera = page.getByRole("slider", { name: "Camera" });
    await camera.focus();
    for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowLeft");
    await expect
      .poll(() => tip.evaluate((el) => el.style.transform))
      .not.toBe(before);
  });

  test("the live picture says it bends, in the hand's own words", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${firstSlug}`);
    const cue = page.locator(".fd-recon-cue");
    const live = page.locator(".fd-recon-slot [data-scene-live]");
    const ready = await live
      .waitFor({ state: "attached", timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    if (!ready) {
      // The still does not bend, so it promises nothing.
      await expect(cue).toBeHidden();
      return;
    }
    await expect(cue).toBeVisible();
    // Both wordings are in the page; the hand's own is the one shown.
    const fine = cue.locator(".fd-recon-cue-fine");
    const touch = cue.locator(".fd-recon-cue-touch");
    await expect(hasTouch ? touch : fine).toBeVisible();
    await expect(hasTouch ? fine : touch).toBeHidden();
    await expect(hasTouch ? touch : fine).toHaveText(
      hasTouch
        ? "Rest a finger on it to bend the field"
        : "Move over it to bend the field. Hold the mouse button to loosen it."
    );
  });

  test("a featured project's V says where it went", async ({ page }) => {
    test.skip(!featured?.featured, "no featured project");
    await gotoSettled(page, `/projects/${featured?.slug}`);
    const vee = page.locator("section#vee");
    await expect(
      vee.getByRole("heading", { name: "Where it went" })
    ).toBeVisible();
    await expect(vee.locator(".fd-vee-leg")).toHaveCount(2);
  });
});

test.describe("fiducial: the inner pages", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("about is the scanner's logbook", async ({ page }) => {
    await gotoSettled(page, "/about");
    for (const name of ["Kept by", "Shifts worked", "Correspondence"])
      await expect(
        page.getByRole("heading", { level: 2, name, exact: true })
      ).toBeVisible();
    await expect(page.locator(".fd-ledger-row").first()).toBeVisible();
  });

  test("no inner page opens on the shared film band", async ({ page }) => {
    for (const path of [
      "/about",
      "/work",
      "/now",
      "/resume",
      "/ask",
      "/lab",
      "/lab/signature-field",
    ]) {
      await gotoSettled(page, path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator(".fd-band")).toHaveCount(0);
    }
  });

  test("the logbook's cover closes over its contents and opens again", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the cover turns from 56rem");
    await gotoSettled(page, "/about");
    const contents = page.getByRole("navigation", {
      name: "Contents of the logbook",
    });
    await expect(contents.getByRole("link", { name: /Kept by/ })).toBeVisible();
    await page.getByRole("button", { name: "Close the logbook" }).click();
    await expect(page.locator(".fd-book")).toHaveAttribute("data-closed", "");
    await expect(page.locator(".fd-book-leaf")).toHaveAttribute("inert", "");
    await page.getByRole("button", { name: "Open the logbook" }).click();
    await expect(page.locator(".fd-book")).not.toHaveAttribute(
      "data-closed",
      ""
    );
  });

  test("the logbook opens on its title, then its contents", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const order = await page.evaluate(() => {
      const h1 = document.querySelector("h1");
      const leaf = document.querySelector(".fd-book-leaf");
      if (!h1 || !leaf) return null;
      return {
        before: Boolean(
          h1.compareDocumentPosition(leaf) & Node.DOCUMENT_POSITION_FOLLOWING
        ),
        stacked: leaf.getBoundingClientRect().left < 200,
        h1Top: h1.getBoundingClientRect().top,
        leafTop: leaf.getBoundingClientRect().top,
      };
    });
    expect(order?.before).toBe(true);
    // Stacked on a phone, the title is above the contents.
    if (order?.stacked) expect(order.h1Top).toBeLessThan(order.leafTop);
  });

  test("a reel pressed and released off it does not wind", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse press");
    await gotoSettled(page, "/work");
    const reel = page.getByRole("group", { name: /runs on the reel/ });
    const count = reel.locator(".fd-reel-count");
    await expect(count).toContainText("01 /");
    const box = await reel
      .locator(".fd-reel-frame[data-current]")
      .boundingBox();
    if (!box) throw new Error("no reel frame");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y - 400, { steps: 6 });
    await page.mouse.up();
    // Hovering back with no button held moves nothing.
    await page.mouse.move(box.x + box.width / 2 - 120, box.y + box.height / 2, {
      steps: 6,
    });
    await page.waitForTimeout(400);
    await expect(count).toContainText("01 /");
  });

  test("experience winds its runs on a reel", async ({ page }) => {
    await gotoSettled(page, "/work");
    const reel = page.getByRole("group", { name: /runs on the reel/ });
    await expect(reel.locator(".fd-reel-count")).toContainText("01 /");
    await page.getByRole("button", { name: "Wind on a run" }).click();
    await expect(reel.locator(".fd-reel-count")).toContainText("02 /");
    await expect(
      reel.locator(".fd-reel-frame[data-current] a")
    ).toHaveAttribute("aria-current", "true");
  });

  test("now is the current frame on the light table", async ({ page }) => {
    await gotoSettled(page, "/now");
    await expect(
      page.getByRole("heading", { level: 1, name: "Now" })
    ).toBeVisible();
    await expect(
      page.locator(".fd-lightbox .fd-notes-note").first()
    ).toBeVisible();
  });

  test("now counts each year of the film on a scintillator paddle", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/now");
    const bank = page.getByRole("toolbar", { name: /Scintillator paddles/ });
    const paddles = bank.getByRole("button");
    const years = page.locator(".fd-roll-year");
    await expect(paddles).toHaveCount(await years.count());
    // The still scope already draws every pulse.
    await expect(page.locator(".fd-scint-pulse")).toHaveCount(
      await years.count()
    );
    const read = page.locator(".fd-scint-read");
    const second = (await years.nth(1).innerText()).trim();
    const counted = await page
      .locator(".fd-roll")
      .nth(1)
      .locator(".fd-roll-entry")
      .count();
    if (isMobile) await paddles.nth(1).tap();
    else await paddles.nth(1).click();
    await expect(paddles.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(read).toContainText(
      new RegExp(`${second} · ${counted} entr(y|ies) counted`)
    );
    // The way down to that year of the film.
    const go = page.locator(".fd-scint-go");
    await expect(go).toHaveAttribute("href", `#log-${second}`);
    if (!isMobile) {
      await page.keyboard.press("ArrowUp");
      await expect(paddles.first()).toBeFocused();
      await expect(read).toContainText(
        (await years.first().innerText()).trim()
      );
      await page.keyboard.press("End");
      await expect(paddles.last()).toBeFocused();
    }
    // The flash ends: nothing runs once it has.
    await page.waitForTimeout(1200);
    const frames = await page.evaluate(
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
    expect(frames).toBe(0);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".fd-scint")).toBeHidden();
  });

  test("the resume's calorimeter lifts a layer per skill group", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/resume");
    const bank = page.getByRole("toolbar", { name: /Calorimeter layers/ });
    const layers = bank.getByRole("button");
    await expect(layers).toHaveCount(
      await page.locator(".fd-calo-layer").count()
    );
    const read = page.locator(".fd-calo-read");
    await expect(read).toContainText("the whole tower is shown");
    const second = layers.nth(1);
    const name =
      (await second.locator(".fd-calo-pick-name").textContent()) ?? "";
    if (isMobile) await second.tap();
    else await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await expect(read).toContainText(`Layer 02 · ${name}`);
    await expect(page.locator(".fd-calo-layer[data-lit]")).toHaveCount(1);
    if (!isMobile) {
      await page.keyboard.press("Home");
      await expect(layers.first()).toBeFocused();
      await expect(read).toContainText("Layer 01");
      // Escape, or a second click on the picked layer, puts it back.
      await page.keyboard.press("Escape");
      await expect(read).toContainText("the whole tower is shown");
      await expect(layers.first()).toBeFocused();
    } else {
      await second.tap();
      await expect(read).toContainText("the whole tower is shown");
    }
    await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true");
    await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "false");
    await expect(read).toContainText("the whole tower is shown");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".fd-calo")).toBeHidden();
  });

  test("each calorimeter layer is a slab, with edges that stay in 3D when one is picked", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const layers = page.locator(".fd-calo-layer");
    const n = await layers.count();
    expect(n).toBeGreaterThan(0);
    await expect(page.locator(".fd-calo-layer > .fd-calo-edge")).toHaveCount(
      n * 4
    );
    await page.locator(".fd-calo-pick").nth(0).click();
    // Dimming the others must not flatten their edges onto them.
    const kept = await layers.evaluateAll((els) =>
      els.map((el) => {
        const s = getComputedStyle(el);
        return s.transformStyle === "preserve-3d" && s.opacity === "1";
      })
    );
    expect(kept.every(Boolean)).toBe(true);
  });

  test("the calorimeter turns in the hand and squares up again", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse drag; a finger turns it by the buttons");
    await gotoSettled(page, "/resume");
    const view = page.locator(".fd-calo-view");
    await view.scrollIntoViewIfNeeded();
    const stack = page.locator(".fd-calo-stack");
    const turn = () =>
      stack.evaluate((el) => el.style.getPropertyValue("--yaw"));
    const before = await turn();
    const box = await view.boundingBox();
    if (!box) throw new Error("no calorimeter");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 140, box.y + box.height / 2, {
      steps: 6,
    });
    await page.mouse.up();
    expect(await turn()).not.toBe(before);
    // The drag picked nothing and selected nothing.
    await expect(page.locator(".fd-calo-layer[data-lit]")).toHaveCount(0);
    expect(await page.evaluate(() => String(window.getSelection()))).toBe("");
    await page.getByRole("button", { name: "Square it up" }).click();
    expect(await turn()).toBe(before);
    await page.getByRole("button", { name: "Turn right" }).click();
    expect(await turn()).not.toBe(before);
  });

  test("the calorimeter's buttons keep focus at their limits", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const press = async (name: string, times: number) => {
      const button = page.getByRole("button", { name });
      await button.focus();
      for (let i = 0; i < times; i++) await page.keyboard.press("Enter");
      await expect(button).toBeFocused();
    };
    await press("Tilt toward you", 6);
    await press("Tilt away", 8);
    await press("Turn right", 14);
    await press("Square it up", 1);
    // Fourteen turns of 30 degrees squared up by the short way: home,
    // easing from within half a turn of it.
    const span = await page.locator(".fd-calo-stack").evaluate((el) =>
      el
        .getAnimations()
        .flatMap((animation) =>
          animation.effect instanceof KeyframeEffect
            ? animation.effect.getKeyframes()
            : []
        )
        .map((frame) =>
          Number(/rotateZ\((-?[\d.]+)deg/.exec(String(frame.transform))?.[1])
        )
    );
    for (const yaw of span) expect(Math.abs(yaw + 38)).toBeLessThanOrEqual(180);
    expect(
      await page
        .locator(".fd-calo-stack")
        .evaluate((el) => el.style.getPropertyValue("--yaw"))
    ).toBe("-38deg");
  });

  test("a paddle's first press moves nothing below the bank", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const figure = page.locator(".fd-scint");
    // Layout height, which no transform of the page's can blur.
    const height = () =>
      figure.evaluate((el) =>
        el instanceof HTMLElement ? el.offsetHeight : 0
      );
    const before = await height();
    const paddles = page
      .getByRole("toolbar", { name: /Scintillator paddles/ })
      .getByRole("button");
    for (let i = 0; i < (await paddles.count()); i++) {
      await paddles.nth(i).click();
      expect(await height()).toBe(before);
    }
  });

  test("on paper Lab drops its blank frames", async ({ page }) => {
    await gotoSettled(page, "/lab");
    await page.emulateMedia({ media: "print" });
    for (const blank of await page.locator(".fd-contact-frame.is-blank").all())
      await expect(blank).toBeHidden();
  });

  test("the lab's contact sheet carries a loupe", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/lab");
    await expect(
      page.getByRole("heading", { level: 1, name: "Lab" })
    ).toBeVisible();
    // The lens is a copy: hidden from assistive tech and out of the tab order.
    await expect(page.locator(".fd-loupe-lens")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    await expect(page.locator(".fd-loupe-lens a")).toHaveCount(0);
    if (!isMobile) await expect(page.locator(".fd-loupe-ring")).toBeVisible();
  });

  test("a lost address is a blank frame on the table", async ({ page }) => {
    const response = await page.goto("/no-such-frame");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: /No event/ })
    ).toBeVisible();
    // A blank plate offers no figure to click.
    await expect(page.getByText(/Click a figure|Tap a figure/)).toHaveCount(0);
    const pagesNav = page.getByRole("navigation", { name: "Every page" });
    await expect(
      pagesNav.getByRole("link", { name: /Projects/ })
    ).toBeVisible();
  });
});

test.describe("fiducial: the home plate's reticle", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("the reticle reads the event under it and opens it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse reticle");
    await gotoSettled(page, "/");
    const slot = page.locator(".fd-figure [data-scene-slot]").first();
    await slot.scrollIntoViewIfNeeded();
    const box = await slot.boundingBox();
    if (!box) throw new Error("no plate");
    const tag = page.locator(".fd-tag").first();
    const vertex = await page.evaluate(() => {
      const el = document.querySelector<HTMLElement>(".fd-tag");
      const s = el?.closest<HTMLElement>("[data-scene-slot]");
      if (!el || !s) return null;
      const st = getComputedStyle(el);
      return [
        Number.parseFloat(st.getPropertyValue("--wx")) / 100,
        Number.parseFloat(st.getPropertyValue("--wy")) / 100,
      ];
    });
    expect(vertex).not.toBeNull();
    await expect(tag).toBeAttached();
    const [u = 0, v = 0] = vertex ?? [];
    await page.mouse.move(box.x + box.width * u, box.y + box.height * v, {
      steps: 4,
    });
    const link = page.locator("[data-reticle-link]");
    await expect(link).toBeVisible();
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^\/projects\//);
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href ?? ""}$`));
  });
});

test.describe("fiducial: the home plate in the first screen", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("at 1440 by 900 the whole plate stands above the fold", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a wide screen");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/");
    const box = await page.locator("[data-scene-slot]").first().boundingBox();
    if (!box) throw new Error("no plate");
    expect(box.y + box.height).toBeLessThanOrEqual(900);
    expect(box.width).toBeGreaterThan(900);
  });
});

test.describe("fiducial: the home plate without WebGL", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
    await page.addInitScript(() => {
      const proto = HTMLCanvasElement.prototype;
      const get: unknown = Reflect.get(proto, "getContext");
      Object.defineProperty(proto, "getContext", {
        configurable: true,
        value: function (
          this: HTMLCanvasElement,
          type: string,
          ...rest: unknown[]
        ): unknown {
          if (type.includes("webgl") || typeof get !== "function") return null;
          const context: unknown = Reflect.apply(get, this, [type, ...rest]);
          return context;
        },
      });
    });
  });

  test("a press dragged off the still plate selects no text", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse press");
    await gotoSettled(page, "/");
    const slot = page.locator(".fd-figure [data-scene-slot]").first();
    await slot.scrollIntoViewIfNeeded();
    const box = await slot.boundingBox();
    if (!box) throw new Error("no plate");
    for (const to of [box.y - 80, box.y + box.height + 60]) {
      await page.evaluate(() => getSelection()?.removeAllRanges());
      await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.4);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width / 2, to, { steps: 6 });
      await page.mouse.up();
      expect(await page.evaluate(() => String(getSelection()).length)).toBe(0);
    }
  });

  test("the reticle steps through the events from the keyboard", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/");
    const slot = page.locator(".fd-figure [data-scene-slot]").first();
    await slot.focus();
    await expect(slot).toBeFocused();
    // The keys are shown while the plate has keyboard focus, not to a finger.
    const keys = slot.locator(".fd-plate-keys");
    if (isMobile) await expect(keys).toBeHidden();
    else await expect(keys).toBeVisible();
    await page.keyboard.press("ArrowRight");
    const link = page.locator("[data-reticle-link]");
    await expect(link).toBeAttached();
    const first = await link.getAttribute("href");
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => link.getAttribute("href")).not.toBe(first);
    const second = await link.getAttribute("href");
    expect(second).toMatch(/^\/projects\//);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${second ?? ""}$`));
    // Focus arrives on the sheet's title, not the body.
    await expect(page.locator("[data-sheet-title]")).toBeFocused();
  });

  test("on a phone the reading shows its call to open", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the phone's reading line");
    await gotoSettled(page, "/");
    const slot = page.locator(".fd-figure [data-scene-slot]").first();
    await slot.focus();
    await page.keyboard.press("ArrowRight");
    const cta = page.locator(".fd-plate-reading-cta");
    await expect(cta).toBeVisible();
    const clipped = await cta.evaluate(
      (el) => el.scrollWidth > el.clientWidth + 1
    );
    expect(clipped).toBe(false);
    const link = await page.locator("[data-reticle-link]").boundingBox();
    expect(link?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});

test.describe("fiducial: the live plate leaves its drawing alone", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "fiducial only");
  });

  test("bending the live field never rewrites the hidden drawing", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse bend");
    await gotoSettled(page, "/");
    const slot = page.locator(".fd-figure [data-scene-slot]").first();
    await slot.scrollIntoViewIfNeeded();
    const ready = await slot
      .locator("[data-scene-live]")
      .waitFor({ state: "attached", timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!ready, "no WebGL here: the still bends instead");
    await page.evaluate(() => {
      const w = window as Window & { __fdWrites?: number };
      w.__fdWrites = 0;
      const seen = new MutationObserver((list) => {
        w.__fdWrites = (w.__fdWrites ?? 0) + list.length;
      });
      for (const svg of document.querySelectorAll(
        ".fd-figure [data-scene-poster] [data-plate-drawing]"
      ))
        seen.observe(svg, {
          subtree: true,
          attributes: true,
          attributeFilter: ["d"],
        });
    });
    const box = await slot.boundingBox();
    if (!box) throw new Error("no plate");
    for (let i = 0; i <= 20; i++) {
      await page.mouse.move(
        box.x + box.width * (0.2 + (0.6 * i) / 20),
        box.y + box.height * 0.5
      );
    }
    await page.mouse.move(2, 2);
    await page.waitForTimeout(1500);
    const writes = await page.evaluate(
      () => (window as Window & { __fdWrites?: number }).__fdWrites ?? -1
    );
    expect(writes).toBe(0);
  });
});

test.describe("fiducial: paper, hosts and keys", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "fiducial", "Fiducial only");
  });

  test("0 shows the whole plate, as the button does", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const viewport = page.getByRole("group", { name: /Scanning table/ });
    const zoom = page.locator(".fd-table-readout");
    await viewport.focus();
    await page.keyboard.press("+");
    await expect(zoom).not.toContainText("×1.0");
    await page.keyboard.press("0");
    await expect(zoom).toContainText("×1.0");
  });

  test("the resume never shows a local host", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("main")).not.toContainText("localhost");
  });

  test("the resume prints on one A4 sheet, nothing under 8pt", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    const sizes = await page.locator(".fd-sheet").evaluate((sheet) => {
      const all: number[] = [];
      const body: number[] = [];
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        all.push(size);
        if (el.closest("dd, ul.list-disc > li")) body.push(size);
      }
      return { min: Math.min(...all), body: Math.min(...body) };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.66);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
  });

  test("a project prints its labels once, on two pages", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, `/projects/${featured?.slug ?? ""}`);
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".fd-recon-tips")).toBeHidden();
    const pdf = await page.pdf({ preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages.length).toBeLessThanOrEqual(2);
  });

  test("an internal link opens no preview card", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/lab");
    await page.locator("main a[href^='/']").first().hover();
    await page.waitForTimeout(900);
    await expect(page.locator("[data-link-preview]")).toHaveCount(0);
  });
});
