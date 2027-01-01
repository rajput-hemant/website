import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import {
  changelog,
  education,
  experience,
  projects,
  skills,
} from "@/content/fallback";
import { labExperiments } from "@/content/lab";

import { editionContract } from "./support/edition-contract";
import {
  editionFromTestInfo,
  gotoSettled,
  waitForAnimationsSettled,
} from "./support/site";

// The shared showcase contract: the bed on /projects is the shared list.
editionContract("herbarium", { listSelector: "[data-project-list]" });

test.describe("herbarium: the key, the sheet and the cabinet", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "herbarium",
      "runs on the herbarium projects"
    );
  });

  test("the key narrows the bed to one specimen and opens its sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const bed = page.locator("[data-project-list]");
    await expect(bed.locator("[data-wilted]")).toHaveCount(0);
    // Always take lead a until a specimen is determined.
    for (let i = 0; i < projects.length; i++) {
      const lead = page.locator(".key-lead").first();
      if ((await lead.count()) === 0) break;
      await lead.click();
    }
    await expect(page.getByText("Determined")).toBeVisible();
    await expect(bed.locator("[data-wilted]")).toHaveCount(projects.length - 1);
    const open = page.getByRole("link", { name: /^Open the full sheet for / });
    await expect(open).toBeVisible();
    // Going back to the start brings the whole bed back.
    await page
      .getByRole("button", { name: "Start again from couplet 1" })
      .click();
    await expect(bed.locator("[data-wilted]")).toHaveCount(0);
    await expect(page.getByText(/^Couplet 1 of /)).toBeVisible();
  });

  test("the printed key ends every lead at a couplet or a sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const ends = page.locator(".printed-key .key-line__end");
    await expect(ends).toHaveCount(projects.length);
    for (const project of projects) {
      await expect(
        page.locator(`.printed-key a[href="/projects/${project.slug}"]`)
      ).toHaveCount(1);
    }
  });

  test("the sheet zooms under the hand lens and its pins go to the slips", async ({
    page,
  }) => {
    const first = projects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    await expect(mount).toBeVisible();
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(page.getByText("×1.5")).toBeVisible();
    await mount.focus();
    await page.keyboard.press("0");
    await expect(page.getByText("×1.0")).toBeVisible();
    const pin = page.locator(".det-pin").first();
    const target = await pin.getAttribute("href");
    await pin.click();
    await expect(page).toHaveURL(new RegExp(`${target ?? ""}$`));
    // The fragment packet opens to the habitat.
    await page.getByText("Fragment packet").click();
    await expect(page.getByText("Habitat · the stack")).toBeVisible();
  });

  test("the first zoom lands on the leaf that carries the collector's mark", async ({
    page,
  }) => {
    const lipi = projects.find((p) => p.slug === "lipi") ?? projects[0];
    test.skip(!lipi, "no projects");
    await gotoSettled(page, `/projects/${lipi?.slug ?? ""}`);
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    const mark = page.locator(".leaf-mark");
    // The mark is the project's own year and the first of its stack.
    await expect(mark).toContainText(String(lipi?.year ?? "s.d."));
    const first = lipi?.stack[0];
    if (first) await expect(mark).toContainText(first);
    await page.getByRole("button", { name: "Zoom in" }).click();
    await expect(page.getByText("×1.5")).toBeVisible();
    // The marked leaf stands at the middle of the lens.
    const [box, leaf] = await Promise.all([
      mount.boundingBox(),
      mark.boundingBox(),
    ]);
    const cx = (box?.x ?? 0) + (box?.width ?? 0) / 2;
    const cy = (box?.y ?? 0) + (box?.height ?? 0) / 2;
    expect(Math.abs((leaf?.x ?? 0) + (leaf?.width ?? 0) / 2 - cx)).toBeLessThan(
      24
    );
    expect(
      Math.abs((leaf?.y ?? 0) + (leaf?.height ?? 0) / 2 - cy)
    ).toBeLessThan(24);
  });

  test("the first Ctrl and wheel from the whole sheet aims at the marked leaf", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "a wheel and a fine pointer");
    const lipi = projects.find((p) => p.slug === "lipi") ?? projects[0];
    test.skip(!lipi, "no projects");
    await gotoSettled(page, `/projects/${lipi?.slug ?? ""}`);
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    await mount.scrollIntoViewIfNeeded();
    const box = await mount.boundingBox();
    if (!box) throw new Error("the mount has no box");
    // From the paper's corner, not the leaf: the leaf still comes to the middle.
    await page.mouse.move(box.x + 30, box.y + 30);
    await page.keyboard.down("Control");
    for (let i = 0; i < 3; i++) await page.mouse.wheel(0, -80);
    await page.keyboard.up("Control");
    await expect(page.getByText("×1.5")).toBeVisible();
    const leaf = await page.locator(".leaf-mark").boundingBox();
    expect(
      Math.abs((leaf?.x ?? 0) + (leaf?.width ?? 0) / 2 - box.x - box.width / 2)
    ).toBeLessThan(24);
    expect(
      Math.abs(
        (leaf?.y ?? 0) + (leaf?.height ?? 0) / 2 - box.y - box.height / 2
      )
    ).toBeLessThan(24);
    // Past x1.5 the wheel zooms round the pointer again.
    await page.keyboard.down("Control");
    await page.mouse.wheel(0, -200);
    await page.keyboard.up("Control");
    await expect(page.getByText("×1.5")).toBeHidden();
  });

  test("the mark rides its leaf while the live plant turns", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "the plant turns to a hovering pointer");
    const lipi = projects.find((p) => p.slug === "lipi") ?? projects[0];
    test.skip(!lipi, "no projects");
    await gotoSettled(page, `/projects/${lipi?.slug ?? ""}`);
    const live = await page
      .locator("html")
      .evaluate((el) => "sceneLive" in el.dataset);
    test.skip(!live, "no live scene here (software GL stepped down)");
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    await mount.scrollIntoViewIfNeeded();
    const box = await mount.boundingBox();
    if (!box) throw new Error("the mount has no box");
    const mark = page.locator(".leaf-mark");
    const shift = () =>
      mark.evaluate((el) =>
        Math.hypot(
          Number.parseFloat(el.style.getPropertyValue("--mx") || "0"),
          Number.parseFloat(el.style.getPropertyValue("--my") || "0")
        )
      );
    await page.mouse.move(box.x + box.width - 20, box.y + 20, { steps: 6 });
    await expect.poll(shift, { timeout: 8000 }).toBeGreaterThan(0.5);
    // Off the sheet the plant turns back to its plate, and so does the mark.
    await page.mouse.move(2, 2, { steps: 4 });
    await expect.poll(shift, { timeout: 12000 }).toBeLessThan(0.5);
  });

  test("the seed tray turns the season back, a cell per ledger entry", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const cells = page.locator(".tray-cell[data-sown]");
    await expect(cells).toHaveCount(changelog.length);
    const range = page.getByRole("slider", { name: "Turn the season back" });
    const said = page.locator(".tray-scrub output");
    const all = changelog.length;
    await expect(said).toContainText(`${all} of ${all} sown`);
    await range.focus();
    await page.keyboard.press("Home");
    const firsts = changelog.filter(
      (e) =>
        e.date.slice(0, 7) ===
        [...changelog]
          .map((c) => c.date)
          .sort()[0]
          ?.slice(0, 7)
    ).length;
    await expect(said).toContainText(`${firsts} of ${all} sown`);
    await expect(page.locator('.tray-cell[data-stage="0"]')).toHaveCount(
      all - firsts
    );
    // The ledger answers: the entries not yet sown by then go pale.
    await expect(page.locator(".ledger__table tr[data-unsown]")).toHaveCount(
      all - firsts
    );
    // Faded ink, not a disabled control: a paled row's link drops its rule.
    for (const link of await page
      .locator(".ledger__table tr[data-unsown] a")
      .all()) {
      await expect(link).toHaveCSS("text-decoration-color", "rgba(0, 0, 0, 0)");
    }
    await page.keyboard.press("End");
    await expect(said).toContainText(`${all} of ${all} sown`);
    await expect(page.locator('.tray-cell[data-stage="0"]')).toHaveCount(0);
    await expect(page.locator(".ledger__table tr[data-unsown]")).toHaveCount(0);
    // Each cell is the way to its line in the ledger.
    const first = cells.first().locator("a");
    const href = await first.getAttribute("href");
    await first.click();
    await expect(page).toHaveURL(new RegExp(`${href ?? ""}$`));
    await expect(page.locator(`tr${href ?? ""}`)).toBeInViewport();
  });

  test("the seed tray prints as it stands this season, without its scrubber", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    await page.getByRole("slider", { name: "Turn the season back" }).focus();
    await page.keyboard.press("Home");
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".tray-scrub")).toBeHidden();
    await expect(page.locator('.tray-cell[data-stage="0"]')).toHaveCount(0);
    await expect(page.locator(".seed-tray")).toBeVisible();
  });

  test("the vasculum opens on its bolt and shuts on Escape", async ({
    page,
  }) => {
    await gotoSettled(page, "/lab");
    const bolt = page.getByRole("button", { name: /the vasculum$/ });
    const tag = page.locator(".cutting__tag").first();
    await expect(page.locator(".cutting")).toHaveCount(labExperiments.length);
    await expect(bolt).toHaveAttribute("aria-expanded", "false");
    await expect(tag).toBeHidden();
    await expect(page.locator(".vasculum__plate")).toContainText(
      `${labExperiments.length} cutting`
    );
    await bolt.click();
    await expect(bolt).toHaveAttribute("aria-expanded", "true");
    await expect(tag).toBeVisible();
    const first = labExperiments[0];
    if (first) {
      await expect(tag).toContainText(first.title);
      await expect(tag).toContainText(first.tags.join(", "));
      await expect(tag).toHaveAttribute("href", `/lab/${first.slug}`);
    }
    await tag.focus();
    await page.keyboard.press("Escape");
    await expect(bolt).toHaveAttribute("aria-expanded", "false");
    await expect(bolt).toBeFocused();
    // Paper shows what the tin holds, open or shut.
    await page.emulateMedia({ media: "print" });
    await expect(tag).toBeVisible();
  });

  test("on a phone the vasculum's bolt slides open and a vertical swipe scrolls", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "touch layout");
    await gotoSettled(page, "/lab");
    const bolt = page.getByRole("button", { name: /the vasculum$/ });
    await bolt.evaluate((el) => {
      scrollTo(0, el.getBoundingClientRect().top + scrollY - 300);
    });
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((p, id) => ({ ...p, id })),
      });
    const centre = async () => {
      const b = await bolt.boundingBox();
      if (!b) throw new Error("the bolt has no box");
      return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    };
    // A vertical swipe that starts on the bolt scrolls the page, and opens nothing.
    const before = await page.evaluate(() => scrollY);
    let at = await centre();
    await touch("touchStart", [at]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x: at.x, y: at.y - i * 20 }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeGreaterThan(before + 40);
    await expect(bolt).toHaveAttribute("aria-expanded", "false");
    // A sideways slide opens it, and the next tap shuts it.
    at = await centre();
    await touch("touchStart", [at]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x: at.x + i * 9, y: at.y }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect(bolt).toHaveAttribute("aria-expanded", "true");
    await page.waitForTimeout(400);
    at = await centre();
    await touch("touchStart", [at]);
    await page.waitForTimeout(40);
    await touch("touchEnd", []);
    await expect(bolt).toHaveAttribute("aria-expanded", "false");
  });

  test("the tray and the vasculum leave no frame running at rest", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      // A frame count on the window, kept without widening its type.
      let frames = 0;
      Reflect.set(window, "__raf", frames);
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        raf((t) => {
          frames += 1;
          Reflect.set(window, "__raf", frames);
          cb(t);
        });
    });
    const count = () =>
      page.evaluate(() => {
        const frames: unknown = Reflect.get(window, "__raf");
        return typeof frames === "number" ? frames : 0;
      });
    await gotoSettled(page, "/now");
    await page.getByRole("slider", { name: "Turn the season back" }).focus();
    await page.keyboard.press("Home");
    await page.keyboard.press("End");
    await page.waitForTimeout(2500);
    let a = await count();
    await page.waitForTimeout(2000);
    expect((await count()) - a).toBe(0);
    await gotoSettled(page, "/lab");
    await page.getByRole("button", { name: /the vasculum$/ }).click();
    await page.waitForTimeout(2500);
    a = await count();
    await page.waitForTimeout(2000);
    expect((await count()) - a).toBe(0);
  });

  test("a first drag on the whole sheet brings the lens in, and moves it", async ({
    page,
  }) => {
    const first = projects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    await mount.scrollIntoViewIfNeeded();
    await expect(page.getByText("×1.0")).toBeVisible();
    const plate = page.locator(".deep-sheet__plate");
    const box = await mount.boundingBox();
    if (!box) throw new Error("the mount has no box");
    const x = box.x + box.width * 0.5;
    const y = box.y + box.height * 0.45;
    // A sideways drag at x1.0, the first thing anyone does with the sheet.
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 12; i++) await page.mouse.move(x - i * 14, y);
    await page.mouse.up();
    await expect(page.getByText("×1.6")).toBeVisible();
    const moved = await plate.evaluate((el) => el.style.transform);
    expect(moved).not.toBe("translate3d(0px, 0px, 0px) scale(1)");
    // The same drag goes on to move the magnified sheet: a second one pans.
    await page.mouse.move(x, y);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(x + i * 10, y);
    await page.mouse.up();
    await expect
      .poll(() => plate.evaluate((el) => el.style.transform))
      .not.toBe(moved);
    await expect(page.getByText("×1.6")).toBeVisible();
    // And the whole sheet comes back with one press.
    await page.getByRole("button", { name: "Whole sheet" }).click();
    await expect(page.getByText("×1.0")).toBeVisible();
  });

  test("on a phone a pin answers the first tap after a touch drag", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "touch layout");
    const first = projects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const mount = page.getByRole("group", { name: /under the hand lens/ });
    await mount.evaluate((el) => {
      scrollTo(0, el.getBoundingClientRect().top + scrollY - 120);
    });
    const box = await mount.boundingBox();
    if (!box) throw new Error("the mount has no box");
    const cdp = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((p, id) => ({ ...p, id })),
      });
    const tap = async (x: number, y: number) => {
      await touch("touchStart", [{ x, y }]);
      await page.waitForTimeout(40);
      await touch("touchEnd", []);
    };
    // A sideways finger drag: the lens comes in and the sheet moves.
    const y = box.y + box.height * 0.5;
    await touch("touchStart", [{ x: box.x + 100, y }]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x: box.x + 100 + i * 15, y }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect(page.getByText("×1.0")).toBeHidden();
    // Back to the whole sheet, then one tap on a pin.
    const whole = await page
      .getByRole("button", { name: "Whole sheet" })
      .boundingBox();
    if (!whole) throw new Error("no Whole sheet button");
    await tap(whole.x + whole.width / 2, whole.y + whole.height / 2);
    await expect(page.getByText("×1.0")).toBeVisible();
    const pin = page.locator(".det-pin").first();
    const target = await pin.getAttribute("href");
    const at = await pin.boundingBox();
    if (!at) throw new Error("the pin has no box");
    await tap(at.x + at.width / 2, at.y + at.height / 2);
    await expect(page).toHaveURL(new RegExp(`${target ?? ""}$`));
  });

  test("the fragment packet puts its slip back on Escape or a press off it", async ({
    page,
  }) => {
    const first = projects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const packet = page.locator("details.packet");
    const front = packet.locator("summary");
    await front.click();
    await expect(packet).toHaveAttribute("open", "");
    await page.keyboard.press("Escape");
    await expect(packet).not.toHaveAttribute("open", "");
    await expect(front).toBeFocused();
    await front.click();
    await expect(packet).toHaveAttribute("open", "");
    await page.getByRole("heading", { level: 1 }).click();
    await expect(packet).not.toHaveAttribute("open", "");
  });

  test("with motion off the bed's poster follows the key too", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects");
    const poster = page.locator(".bed-stage [data-scene-poster]");
    await expect(poster).toBeVisible();
    await expect(poster.locator("[data-wilted]")).toHaveCount(0);
    await page.locator(".key-lead").first().click();
    await expect(poster.locator("[data-wilted]").first()).toBeAttached();
    const wilted = await poster.locator("[data-wilted]").count();
    const bed = page.locator("[data-project-list] [data-wilted]");
    await expect(bed).toHaveCount(wilted);
  });

  test("on a phone the bed stands just above the key, in view", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "phone layout");
    await gotoSettled(page, "/projects");
    const stage = page.locator(".bed-stage");
    const lead = page.locator(".key-lead").first();
    await expect(stage).toBeInViewport();
    await expect(lead).toBeInViewport();
    const s = await stage.boundingBox();
    const l = await lead.boundingBox();
    expect((s?.y ?? 0) + (s?.height ?? 0)).toBeLessThan(l?.y ?? 0);
  });

  test("every cabinet tab can be reached on a short laptop window", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("desktop"), "wide layout");
    await page.setViewportSize({ width: 1280, height: 800 });
    await gotoSettled(page, "/work");
    const tabs = page.getByRole("navigation", { name: "Cabinet" });
    const last = tabs.getByRole("link").last();
    await expect(last).toBeInViewport({ ratio: 1 });
  });

  test("on a phone the open tab is in view before any script chunk runs", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "a strip that scrolls");
    await page.route("**/*.js", (route) => route.abort());
    await page.goto("/resume");
    const current = page.locator(".cabinet-tab[aria-current=page]");
    // The open tab sits 1px down onto the folder, which the strip clips.
    await expect(current).toBeInViewport({ ratio: 0.95 });
  });

  test("the cabinet tabs name every page and mark the open one", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const tabs = page.getByRole("navigation", { name: "Cabinet" });
    await expect(tabs.getByRole("link")).toHaveCount(8);
    await expect(
      tabs.getByRole("link", { name: /Experience/ })
    ).toHaveAttribute("aria-current", "page");
  });

  test("the notebook turns its pages", async ({ page }) => {
    await gotoSettled(page, "/about");
    const book = page.getByRole("region", {
      name: "The collector's field notebook",
    });
    await expect(book).toBeVisible();
    const start = await book.evaluate((el) => el.scrollLeft);
    await page.getByRole("button", { name: /Turn over/ }).click();
    await expect
      .poll(() => book.evaluate((el) => el.scrollLeft))
      .toBeGreaterThan(start);
  });

  test("on a phone each leaf is its own height, the turner in reach", async ({
    page,
  }, testInfo) => {
    test.skip(!testInfo.project.name.startsWith("mobile"), "phone layout");
    await gotoSettled(page, "/about");
    const book = page.getByRole("region", {
      name: "The collector's field notebook",
    });
    const over = page.getByRole("button", { name: /Turn over/ });
    // The turner rides the foot of the screen while the book is read.
    await expect(over).toBeInViewport({ ratio: 1 });
    const leafHeight = (i: number) =>
      book
        .locator("[data-leaf]")
        .nth(i)
        .evaluate((el) => el.getBoundingClientRect().height);
    const bookHeight = () =>
      book.evaluate((el) => el.getBoundingClientRect().height);
    // The book is as tall as the leaf open, not as the tallest leaf.
    const heights = await book
      .locator("[data-leaf]")
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height));
    expect(new Set(heights.map(Math.round)).size).toBeGreaterThan(1);
    await expect
      .poll(async () => Math.abs((await bookHeight()) - (await leafHeight(0))))
      .toBeLessThan(40);
    // Read down the first leaf, then turn: the new leaf is read from its top.
    await page.evaluate(() => scrollBy(0, 500));
    await over.click();
    await expect
      .poll(() =>
        book.evaluate((el) => Math.round(el.getBoundingClientRect().top))
      )
      .toBeGreaterThanOrEqual(0);
    await expect(book).toBeInViewport();
    await expect
      .poll(async () => Math.abs((await bookHeight()) - (await leafHeight(1))))
      .toBeLessThan(40);
  });

  test("the bed lets the determined plant go to its sheet", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects");
    for (let i = 0; i < projects.length; i++) {
      const lead = page.locator(".key-lead").first();
      if ((await lead.count()) === 0) break;
      await lead.click();
    }
    await expect(page.getByText("Determined")).toBeVisible();
    const poster = page.locator(".bed-stage [data-scene-poster]");
    await expect(poster.locator("[data-lifted]")).toHaveCount(1);
    await page
      .getByRole("button", { name: "Start again from couplet 1" })
      .click();
    await expect(poster.locator("[data-lifted]")).toHaveCount(0);
  });
});

test.describe("herbarium: print, previews and the header on touch", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "herbarium", "herbarium only");
  });

  test("no title moves when the italic arrives", async ({ page }) => {
    // The italic is preloaded; swapping it in late moved the titles by ~0.001.
    await page.addInitScript(() => {
      const shifts: number[] = [];
      Object.assign(window, { __shifts: shifts });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if ("value" in entry && typeof entry.value === "number") {
            shifts.push(entry.value);
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    for (const path of ["/now", "/about", "/ask"]) {
      await gotoSettled(page, path);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const total = await page.evaluate(() => {
        const shifts: unknown = Reflect.get(window, "__shifts");
        return Array.isArray(shifts)
          ? shifts.reduce((sum: number, v: unknown) => sum + Number(v), 0)
          : -1;
      });
      expect(total, path).toBeGreaterThanOrEqual(0);
      expect(total, path).toBeLessThanOrEqual(0.0005);
    }
  });

  test("the resume never shows a local host, on screen or on paper", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("body")).not.toContainText("localhost");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("body")).not.toContainText("localhost");
  });

  test("Home and Experience print without stranded heads or half sheets", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    const limits = { "/": 4, "/work": 6 };
    for (const [path, sheets] of Object.entries(limits)) {
      await gotoSettled(page, path);
      await page.emulateMedia({ media: "print" });
      const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
      const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
      expect(pages.length, path).toBeLessThanOrEqual(sheets);
      await page.emulateMedia({ media: "screen" });
    }
  });

  test("the resume prints on one readable A4 page", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    // Nothing under 8pt (10.66px), the body at 9pt (12px) or more.
    const sizes = await page.locator(".vitae").evaluate((sheet) => {
      const all: number[] = [];
      const body: number[] = [];
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        all.push(size);
        if (!el.closest(".font-mono") && el.closest("li, dd, p"))
          body.push(size);
      }
      return { min: Math.min(...all), body: Math.min(...body) };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.6);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
  });

  test("printing from the dark theme keeps the paper light", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoSettled(page, "/resume");
    await page.evaluate(() => {
      document.documentElement.dataset.theme = "dark";
    });
    await page.emulateMedia({ media: "print", colorScheme: "dark" });
    const scheme = await page.evaluate(
      () => getComputedStyle(document.documentElement).colorScheme
    );
    expect(scheme).toBe("light");
  });

  test("an internal link opens no preview card", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/lab");
    const link = page.locator("main .glasshouse a[href^='/']").first();
    await link.hover();
    await page.waitForTimeout(900);
    await expect(page.locator("[data-link-preview]")).toHaveCount(0);
  });

  test("a touch screen shows the search key but no key hints", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "coarse pointer only");
    await gotoSettled(page, "/");
    const header = page.locator("header").first();
    await expect(header.getByRole("button", { name: "Search" })).toBeVisible();
    await expect(
      header.getByText(/(⌘|Ctrl)\s?K/).filter({ visible: true })
    ).toHaveCount(0);
  });

  test("the skip link never prints", async ({ page }) => {
    await gotoSettled(page, "/");
    await page.emulateMedia({ media: "print" });
    await expect(
      page.getByRole("link", { name: "Skip to content" })
    ).toBeHidden();
  });
});

test.describe("herbarium: the xylarium disc and the card index", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "herbarium", "herbarium only");
  });

  const byStart = [...experience].sort(
    (a, b) => a.startDate.localeCompare(b.startDate) || 0
  );
  const oldest = byStart[0];
  const newest = byStart.at(-1);

  async function touchOf(page: Page) {
    const cdp = await page.context().newCDPSession(page);
    return (
      type: "touchStart" | "touchMove" | "touchEnd",
      points: { x: number; y: number }[]
    ) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map((p, id) => ({ ...p, id })),
      });
  }

  async function centre(locator: Locator) {
    const box = await locator.boundingBox();
    if (!box) throw new Error("no box");
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }

  test("the slice lies back, its sawn edge below its face, and the drawing with it", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/work");
    // The drawn wood, the numbers and the needle lie back under one eye.
    const tilt = await page.evaluate(() =>
      [".xylem__poster", ".xylem__disc", ".xylem__scale"].map((sel) => {
        const el = document.querySelector(sel);
        return el ? getComputedStyle(el).transform : "";
      })
    );
    expect(tilt[0]).toMatch(/^matrix3d/);
    expect(new Set(tilt).size).toBe(1);
    // The slab's edge is the face's round set back through its thickness,
    // so its underside shows below it (the face turns, so its own box is a
    // turned square's; the edge's frame does not turn).
    const frame = await page.locator(".xylem__edge").boundingBox();
    const edge = await page
      .locator(".xylem__edge svg:last-child circle")
      .boundingBox();
    if (!frame || !edge) throw new Error("no box");
    const drop = edge.y + edge.height / 2 - (frame.y + frame.height / 2);
    expect(drop).toBeGreaterThan(3);
    expect(drop).toBeLessThan(frame.height * 0.05);
  });

  test("at the drawer's last card the cards flicked past stand proud of its front", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/resume");
    await page.getByRole("slider", { name: /Card index/ }).focus();
    await page.keyboard.press("End");
    const front = await page.locator(".cards__front").boundingBox();
    if (!front) throw new Error("no front");
    const past = page.locator('.icard[data-pose="past"]');
    await expect(past).toHaveCount(3);
    for (const card of await past.all()) {
      const box = await card.boundingBox();
      if (!box) throw new Error("no card");
      expect(box.y).toBeLessThan(front.y - 6);
    }
  });

  test("the disc turns a station under its needle by key, drag and tap", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "fine pointer; touch has its own check");
    await gotoSettled(page, "/work");
    const disc = page.getByRole("slider", { name: /Xylarium slide/ });
    const read = page.locator(".xylem__read");
    await expect(disc).toHaveAttribute(
      "aria-valuemax",
      String(experience.length)
    );
    // The newest station faces the needle first.
    await expect(disc).toHaveAttribute(
      "aria-valuenow",
      String(experience.length)
    );
    await expect(read).toContainText(newest?.company ?? "");
    await disc.focus();
    await page.keyboard.press("Home");
    await expect(disc).toHaveAttribute("aria-valuenow", "1");
    await expect(disc).toHaveAttribute(
      "aria-valuetext",
      new RegExp(oldest?.company ?? "")
    );
    await expect(read.getByRole("link")).toHaveAttribute(
      "href",
      `#${oldest?.id ?? ""}`
    );
    await page.keyboard.press("ArrowRight");
    await expect(disc).toHaveAttribute("aria-valuenow", "2");
    await page.keyboard.press("End");
    await expect(disc).toHaveAttribute(
      "aria-valuenow",
      String(experience.length)
    );
    // A drag sideways turns it to another station and settles there.
    const at = await centre(disc);
    await page.mouse.move(at.x, at.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) {
      await page.mouse.move(at.x - i * 14, at.y + 2);
    }
    await page.mouse.up();
    await expect(disc).not.toHaveAttribute(
      "aria-valuenow",
      String(experience.length)
    );
    await expect(page.locator(".xylem__disc[data-dragging]")).toHaveCount(0);
    // A press on a wedge brings it round.
    await page.keyboard.press("End");
    const wedge = page.locator('.xylem__band[data-wedge="0"]');
    await wedge.click({ force: true });
    await expect(disc).toHaveAttribute("aria-valuenow", "1");
    await expect(wedge).toHaveAttribute("data-current", "");
    // The link reads its entry.
    await read.getByRole("link").click();
    await expect(page).toHaveURL(new RegExp(`#${oldest?.id ?? ""}$`));
  });

  test("on a phone the disc turns on a sideways swipe and a vertical one scrolls", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "touch only");
    await gotoSettled(page, "/work");
    const disc = page.getByRole("slider", { name: /Xylarium slide/ });
    await disc.evaluate((el) => {
      scrollTo(0, el.getBoundingClientRect().top + scrollY - 200);
    });
    const touch = await touchOf(page);
    const before = await page.evaluate(() => scrollY);
    let at = await centre(disc);
    await touch("touchStart", [at]);
    for (let i = 1; i <= 12; i++) {
      await touch("touchMove", [{ x: at.x + 2, y: at.y - i * 25 }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect
      .poll(() => page.evaluate(() => scrollY))
      .toBeGreaterThan(before + 20);
    await expect(disc).toHaveAttribute(
      "aria-valuenow",
      String(experience.length)
    );
    at = await centre(disc);
    await touch("touchStart", [at]);
    for (let i = 1; i <= 8; i++) {
      await touch("touchMove", [{ x: at.x - i * 16, y: at.y }]);
      await page.waitForTimeout(30);
    }
    await touch("touchEnd", []);
    await expect(disc).not.toHaveAttribute(
      "aria-valuenow",
      String(experience.length)
    );
    // A tap on the read-out's link still follows it.
    await page.locator(".xylem__read").getByRole("link").tap();
    await expect(page).toHaveURL(/#\w+/);
  });

  test("with WebGL the disc is a lit slice under the drawn numbers, turned by the same hand", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/work");
    const disc = page.getByRole("slider", { name: /Xylarium slide/ });
    await disc.scrollIntoViewIfNeeded();
    const slot = page.locator(".xylem__slot");
    await expect(slot).toHaveAttribute("data-scene-board", /^xylem\|/);
    const live = await expect
      .poll(() => slot.locator("[data-scene-live]").count(), {
        timeout: 15_000,
      })
      .toBe(1)
      .then(
        () => true,
        () => false
      );
    test.skip(!live, "no live scene here (software GL stepped down)");
    // The drawing hands over; its numbers and needle stay drawn over the slice.
    await expect(page.locator(".xylem__poster")).toHaveAttribute(
      "data-scene-poster",
      "hidden"
    );
    for (const sel of [".xylem__disc", ".xylem__scale"]) {
      expect(
        await page
          .locator(sel)
          .evaluate((el) => Number(getComputedStyle(el).zIndex))
      ).toBeGreaterThan(10);
    }
    // A wedge pressed through the live slice still comes round.
    const wedge = page.locator('.xylem__hit[data-pick="0"]');
    const box = await wedge.boundingBox();
    if (!box) throw new Error("the wedge has no box");
    const at = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    if (hasTouch) await page.touchscreen.tap(at.x, at.y);
    else await page.mouse.click(at.x, at.y);
    await expect(disc).toHaveAttribute("aria-valuenow", "1");
  });

  test("the card index flicks through the vitae by key, drag and tab", async ({
    page,
    hasTouch,
  }) => {
    await gotoSettled(page, "/resume");
    const drawer = page.getByRole("slider", { name: /Card index/ });
    const total =
      experience.length +
      projects.filter((p) => p.featured).length +
      skills.length +
      education.length;
    await expect(drawer).toHaveAttribute("aria-valuemax", String(total));
    await expect(drawer).toHaveAttribute("aria-valuenow", "1");
    await expect(page.locator('.icard[data-pose="front"]')).toContainText(
      experience[0]?.company ?? ""
    );
    await drawer.focus();
    await page.keyboard.press("End");
    await expect(drawer).toHaveAttribute("aria-valuenow", String(total));
    await expect(drawer).toHaveAttribute(
      "aria-valuetext",
      new RegExp(education.at(-1)?.degree ?? "")
    );
    await page.keyboard.press("Home");
    await page.keyboard.press("PageDown");
    await expect(drawer).toHaveAttribute("aria-valuenow", "4");
    // The card's link goes to its line in the vitae, and that line, and
    // only it, is marked as the one the drawer has up.
    const link = page.locator(".cards__read").getByRole("link");
    const href = (await link.getAttribute("href")) ?? "";
    await expect(page.locator(`.vitae ${href}`)).toHaveCount(1);
    await expect(page.locator(`.vitae ${href}`)).toHaveAttribute(
      "data-filed",
      ""
    );
    await expect(page.locator("[data-filed]")).toHaveCount(1);
    // Every tab's label fits its tab.
    expect(
      await page
        .locator(".icard-guide__tab")
        .evaluateAll(
          (tabs) => tabs.filter((t) => t.scrollWidth > t.clientWidth).length
        )
    ).toBe(0);
    // Followed, the line it lands on is marked.
    await link.click();
    await expect(page.locator(`.vitae ${href}`)).not.toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)"
    );
    // A guide's tab pulls up its section's first card, from behind or
    // from ahead: the guides never lean away with the cards flicked past.
    await drawer.focus();
    await page.keyboard.press("End");
    const press = async (name: string) => {
      const tab = page.locator(".icard-guide__tab", { hasText: name });
      await expect(tab).toBeVisible();
      if (hasTouch) await tab.tap();
      else await tab.click();
    };
    await press("Stations");
    await expect(drawer).toHaveAttribute("aria-valuenow", "1");
    await press("Specimens");
    await expect(drawer).toHaveAttribute(
      "aria-valuenow",
      String(experience.length + 1)
    );
    if (hasTouch) {
      // A vertical swipe scrolls and flicks nothing; a sideways one flicks.
      const touch = await touchOf(page);
      await drawer.evaluate((el) => {
        scrollTo(0, el.getBoundingClientRect().top + scrollY - 200);
      });
      const before = await page.evaluate(() => scrollY);
      let at = await centre(drawer);
      await touch("touchStart", [at]);
      for (let i = 1; i <= 12; i++) {
        await touch("touchMove", [{ x: at.x, y: at.y - i * 25 }]);
        await page.waitForTimeout(30);
      }
      await touch("touchEnd", []);
      await expect
        .poll(() => page.evaluate(() => scrollY))
        .toBeGreaterThan(before + 20);
      await expect(drawer).toHaveAttribute(
        "aria-valuenow",
        String(experience.length + 1)
      );
      at = await centre(drawer);
      await touch("touchStart", [at]);
      for (let i = 1; i <= 8; i++) {
        await touch("touchMove", [{ x: at.x - i * 12, y: at.y }]);
        await page.waitForTimeout(30);
      }
      await touch("touchEnd", []);
    } else {
      const at = await centre(drawer);
      await page.mouse.move(at.x, at.y);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) {
        await page.mouse.move(at.x - i * 12, at.y + 1);
      }
      await page.mouse.up();
    }
    await expect
      .poll(async () => Number(await drawer.getAttribute("aria-valuenow")))
      .toBeGreaterThan(experience.length + 1);
    // However quick, a flick carries on three cards at most past the drag.
    await drawer.focus();
    await page.keyboard.press("Home");
    const from = await centre(drawer);
    if (hasTouch) {
      const touch = await touchOf(page);
      await touch("touchStart", [from]);
      for (let i = 1; i <= 4; i++) {
        await touch("touchMove", [{ x: from.x - i * 30, y: from.y }]);
      }
      await touch("touchEnd", []);
    } else {
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(from.x - 120, from.y, { steps: 4 });
      await page.mouse.up();
    }
    await expect
      .poll(async () => Number(await drawer.getAttribute("aria-valuenow")))
      .toBeGreaterThan(1);
    expect(
      Number(await drawer.getAttribute("aria-valuenow"))
    ).toBeLessThanOrEqual(8);
    // The drawer's section is one height on every card, so nothing below
    // it moves.
    await drawer.focus();
    await page.keyboard.press("Home");
    const heights = new Set<number>();
    for (let i = 0; i < total; i++) {
      heights.add(
        await page
          .locator(".cards")
          .evaluate((el) => Math.round(el.getBoundingClientRect().height))
      );
      await page.keyboard.press("ArrowRight");
    }
    expect(heights.size).toBe(1);
  });

  test("the disc and the drawer leave no frame running at rest", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const tally = { frames: 0 };
      Object.assign(window, { __tally: tally });
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        raf((t) => {
          tally.frames += 1;
          cb(t);
        });
    });
    const count = () =>
      page.evaluate(() => {
        const tally: unknown = Reflect.get(window, "__tally");
        return typeof tally === "object" && tally !== null
          ? Number(Reflect.get(tally, "frames"))
          : -1;
      });
    const objects: { path: string; name: RegExp }[] = [
      { path: "/work", name: /Xylarium slide/ },
      { path: "/resume", name: /Card index/ },
    ];
    for (const { path, name } of objects) {
      await gotoSettled(page, path);
      const slider = page.getByRole("slider", { name });
      await slider.focus();
      await page.keyboard.press("Home");
      await page.keyboard.press("ArrowRight");
      await page.waitForTimeout(2500);
      const a = await count();
      await page.waitForTimeout(2000);
      expect((await count()) - a, path).toBe(0);
    }
  });

  test("with motion off both stand still and still answer keys", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/work");
    const disc = page.getByRole("slider", { name: /Xylarium slide/ });
    await expect(page.locator(".xylem__band")).toHaveCount(experience.length);
    expect(
      await page
        .locator(".xylem__disc")
        .evaluate((el) => getComputedStyle(el).transitionDuration)
    ).toBe("0s");
    await disc.focus();
    await page.keyboard.press("Home");
    await expect(disc).toHaveAttribute("aria-valuenow", "1");
    await gotoSettled(page, "/resume");
    const drawer = page.getByRole("slider", { name: /Card index/ });
    expect(
      await page
        .locator(".icard")
        .first()
        .evaluate((el) => getComputedStyle(el).transitionDuration)
    ).toBe("0s");
    await drawer.focus();
    await page.keyboard.press("End");
    await expect(page.locator('.icard[data-pose="front"]')).toContainText(
      education.at(-1)?.degree ?? ""
    );
  });

  test("axe finds nothing serious on the disc and the drawer, light and dark", async ({
    page,
  }) => {
    test.slow();
    const failures: unknown[] = [];
    const schemes: ("light" | "dark")[] = ["light", "dark"];
    for (const scheme of schemes) {
      await page.emulateMedia({ colorScheme: scheme });
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        for (const path of ["/work", "/resume"]) {
          await gotoSettled(page, path);
          await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            scheme
          );
          await waitForAnimationsSettled(page);
          const results = await new AxeBuilder({ page })
            .include(path === "/work" ? ".xylem" : ".cards")
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
          for (const v of results.violations) {
            failures.push({ path, width, scheme, id: v.id });
          }
        }
      }
    }
    expect(failures).toEqual([]);
  });

  test("nothing moves as the disc and the drawer arrive, and neither prints", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const shifts: number[] = [];
      Object.assign(window, { __shifts: shifts });
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if ("value" in entry && typeof entry.value === "number") {
            shifts.push(entry.value);
          }
        }
      }).observe({ type: "layout-shift", buffered: true });
    });
    const objects: { path: string; object: string }[] = [
      { path: "/work", object: ".xylem" },
      { path: "/resume", object: ".cards" },
    ];
    for (const { path, object } of objects) {
      await page.emulateMedia({ media: "screen" });
      await gotoSettled(page, path);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      const total = await page.evaluate(() => {
        const shifts: unknown = Reflect.get(window, "__shifts");
        return Array.isArray(shifts)
          ? shifts.reduce((sum: number, v: unknown) => sum + Number(v), 0)
          : -1;
      });
      expect(total, path).toBeGreaterThanOrEqual(0);
      expect(total, path).toBeLessThanOrEqual(0.001);
      await page.emulateMedia({ media: "print" });
      await expect(page.locator(object)).toBeHidden();
    }
  });
});

test.describe("herbarium: the plates come drawn, the grower apart", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "herbarium",
      "runs on the herbarium projects"
    );
  });

  test("each page's plates are in its HTML in place, not streamed after it", async ({
    page,
  }) => {
    const pages: { path: string; slot: string }[] = [
      { path: "/", slot: "data-scene-poster" },
      { path: "/projects", slot: "bed-stage__poster" },
      { path: "/projects/infinitunes", slot: "deep-sheet__plate" },
    ];
    for (const { path, slot } of pages) {
      const html = await (await page.request.get(path)).text();
      // A boundary still pending when the page was written (`<!--$?-->`)
      // would leave the plate to a script at the foot of the page.
      expect(html, path).not.toContain("<!--$?-->");
      const at = html.indexOf(slot);
      expect(at, path).toBeGreaterThan(0);
      expect(html.slice(at, at + 4000), path).toMatch(/<path d="M-?\d/);
    }
  });

  test("a sheet the key determines after load still draws its plate", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const plates = page.locator("svg.plate");
    const before = await plates.count();
    for (let i = 0; i < projects.length; i++) {
      const lead = page.locator(".key-lead").first();
      if ((await lead.count()) === 0) break;
      await lead.click();
    }
    await expect(page.getByText("Determined")).toBeVisible();
    // The determined sheet's own plate, drawn here once the grower is in.
    await expect(plates).toHaveCount(before + 1);
    await expect(plates.last().locator("path").first()).toBeAttached();
  });

  test("the slab's drawn edge stands back through its thickness, as the lit one", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const steps = page.locator(".xylem__edge svg");
    await expect(steps).toHaveCount(4);
    const deepest = await steps
      .last()
      .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m43);
    const width = await page
      .locator(".xylem__host")
      .evaluate((el) => el.getBoundingClientRect().width);
    // 0.2 of the wood's radius (7.46cqw), as the lit slab's thickness.
    expect(deepest).toBeCloseTo(-0.0746 * width, 0);
  });
});
