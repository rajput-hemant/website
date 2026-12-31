import { expect, test, type Locator, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import { gotoSettled } from "./support/site";

// The shared showcase contract: the imposed sheet is the shared ProjectList,
// placed page by page, with every page's link in the tab order.
editionContract("press", { listSelector: "[data-project-list]" });

const first = projects[0];

/**
 * Presses a plate key until its radio is checked. The keys bind after
 * hydration, and a settled network does not mean a hydrated page: on a busy
 * machine the key can land before the listener exists and is lost (the
 * radios themselves work before then, being native). Pressing the same
 * plate again is harmless.
 */
async function pressUntilChecked(page: Page, key: string, radio: Locator) {
  await expect(async () => {
    if (!(await radio.isChecked())) await page.locator("body").press(key);
    await expect(radio).toBeChecked({ timeout: 1_000 });
  }).toPass({ timeout: 15_000 });
}

// The Press's own behaviours, on its two projects only.
test.describe("press edition", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      !testInfo.project.name.endsWith("-press"),
      "Press behaviours run on the Press projects only"
    );
  });

  test("the imposed sheet lists every project in data order and folds", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const items = page.locator("#imposed > li[data-slug]");
    await expect(items).toHaveCount(projects.length);
    await expect(items.first()).toHaveAttribute("data-slug", first?.slug ?? "");

    const fold = page.getByRole("button", { name: "Fold the sheet" });
    await expect(fold).toHaveAttribute("aria-pressed", "false");
    await fold.click();
    await expect(fold).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-imposition]")).toHaveAttribute(
      "data-folded",
      ""
    );
    // Folded, every project is still a link in the tab order.
    await expect(page.locator("#imposed a[data-project-link]")).toHaveCount(
      projects.length
    );
    await fold.click();
    await expect(fold).toHaveAttribute("aria-pressed", "false");
  });

  test("a project's signature matches its place on the sheet", async ({
    page,
  }) => {
    const slug = projects[1]?.slug ?? "";
    await gotoSettled(page, `/projects/${slug}`);
    await expect(page.getByText(/Sig\. 02 of/).first()).toBeVisible();
  });

  test("the plates separate by radio and by key", async ({ page }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const proof = page.locator("[data-separations]");
    await expect(
      proof.getByRole("radio", { name: /In register/ })
    ).toBeChecked();

    await proof.getByText("P1", { exact: true }).click();
    await expect(proof.getByRole("radio", { name: /Interface/ })).toBeChecked();

    // The keys come with the proof's tools, an island loaded after the
    // proof paints; its Loupe button says it is in.
    await expect(page.getByRole("button", { name: "Loupe" })).toBeVisible();
    await pressUntilChecked(
      page,
      "2",
      proof.getByRole("radio", { name: /Systems/ })
    );
    await pressUntilChecked(
      page,
      "4",
      proof.getByRole("radio", { name: /OK to print/ })
    );
  });

  test("the proof prints the job's own plate, and each key pulls its words", async ({
    page,
  }) => {
    test.skip(!first || first.stack.length === 0, "A project with a stack");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const words = page.locator("[data-proof-type] > span");
    await expect(words).toHaveCount(first?.stack.length ?? 0);
    const proof = page.locator("[data-separations]");
    await proof.getByText("P1", { exact: true }).click();
    const p2 = page.locator('[data-proof-type] > [data-ink="p2"]').first();
    if ((await p2.count()) > 0) {
      await expect
        .poll(() => p2.evaluate((el) => Number(getComputedStyle(el).opacity)))
        .toBeLessThan(0.2);
    }
  });

  test("an inner sheet leads with its own objects, not the press", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/now");
    // No press on the sheet: its only host is the head's bare one.
    await expect(page.locator("figure [data-scene-slot]")).toHaveCount(0);
    await expect(
      page.getByRole("navigation", { name: "Previous and next sheet" })
    ).toBeVisible();
    const here = page.locator("[data-folio-imposition] [data-here]");
    if (isMobile) await expect(here).toBeHidden();
    else await expect(here).toHaveText("06");
    // The page's own object is the first view on it.
    await expect(page.locator("[data-scene-view]").first()).toHaveAttribute(
      "data-scene-view",
      /fountain/
    );
  });

  test("the lab's field settles into the word and then rests", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      const count = { frames: 0 };
      Object.assign(window, { __frames: count });
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = (cb) =>
        raf((t) => {
          count.frames++;
          cb(t);
        });
    });
    await gotoSettled(page, "/lab/signature-field");
    const stage = page.locator("[data-stage]");
    await expect(stage).toHaveAttribute("data-stage-live", "", {
      timeout: 20_000,
    });
    const frames = () =>
      page.evaluate(() =>
        "__frames" in window &&
        typeof window.__frames === "object" &&
        window.__frames !== null &&
        "frames" in window.__frames
          ? Number(window.__frames.frames)
          : 0
      );
    // Settled: no frames at all over a second, after the field has run its
    // full settle (3.2s of frames; a stalled field stops after a few).
    await expect
      .poll(
        async () => {
          const a = await frames();
          await page.waitForTimeout(1_000);
          return (await frames()) - a;
        },
        { timeout: 30_000 }
      )
      .toBe(0);
    expect(await frames()).toBeGreaterThan(60);
  });

  test("the loupe opens on screen, stays there, and draws no stray plates", async ({
    page,
  }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const inView = async () => {
      const box = await lens.boundingBox();
      const size = page.viewportSize();
      if (!box || !size) return false;
      // A pixel of slack: the lens sits on fractional pixels.
      return (
        box.y >= -1 &&
        box.y + box.height <= size.height + 1 &&
        box.x >= -1 &&
        box.x + box.width <= size.width + 1
      );
    };
    const toggle = page.getByRole("button", { name: "Loupe" });
    const lens = page.locator("[data-lens]");
    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(lens).toBeFocused();
    await expect.poll(inView).toBe(true);

    // The magnified copy is decorative: the scene must not track its plates.
    await expect(page.locator('[data-scene-view="press-plates"]')).toHaveCount(
      1
    );
    await expect(lens.locator("[data-scene-view], [id]")).toHaveCount(0);

    const before = await lens.boundingBox();
    await lens.press("Shift+ArrowRight");
    const after = await lens.boundingBox();
    expect((after?.x ?? 0) - (before?.x ?? 0)).toBeGreaterThan(0);
    // Walked down the whole proof by key, it keeps itself in view.
    for (let i = 0; i < 12; i++) await lens.press("Shift+ArrowDown");
    await expect.poll(inView).toBe(true);
    await lens.press("Escape");
    await expect(lens).toHaveCount(0);
    await expect(toggle).toBeFocused();
  });

  test("Escape after a drag still puts the loupe away and refocuses its button", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "A mouse drag");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const toggle = page.getByRole("button", { name: "Loupe" });
    await toggle.click();
    const lens = page.locator("[data-lens]");
    const box = await lens.boundingBox();
    if (!box) throw new Error("no lens");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, {
      steps: 4,
    });
    await page.mouse.up();
    await page.mouse.click(5, 5);
    await page.keyboard.press("Escape");
    await expect(lens).toHaveCount(0);
    await expect(toggle).toBeFocused();
  });

  test("each plate key gives the named tools a different reading", async ({
    page,
  }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const words = page.locator(".proof-note .proof-word");
    expect(await words.count()).toBeGreaterThan(0);
    await expect(page.getByRole("button", { name: "Loupe" })).toBeVisible();
    const reading = () =>
      words.evaluateAll((els) =>
        els
          .map((el) => {
            const s = getComputedStyle(el);
            return `${s.color}/${s.fontWeight}/${s.getPropertyValue("--band")}`;
          })
          .join("|")
      );
    const both = await reading();
    await page.locator("body").press("1");
    const p1 = await reading();
    await page.locator("body").press("2");
    const p2 = await reading();
    expect(p1).not.toBe(both);
    expect(p2).not.toBe(both);
    expect(p2).not.toBe(p1);
  });

  test("on a phone the page art never prints over a title or tagline", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/projects");
    const clash = () =>
      page.locator("#imposed > li").evaluateAll((items) => {
        const hit = (a: DOMRect, b: DOMRect) =>
          a.width > 0 &&
          b.width > 0 &&
          a.left < b.right &&
          b.left < a.right &&
          a.top < b.bottom &&
          b.top < a.bottom;
        const out: string[] = [];
        for (const li of items) {
          const art = [".imposed-initial", ".imposed-rules"]
            .map((sel) => li.querySelector(sel)?.getBoundingClientRect())
            .filter((r): r is DOMRect => r !== undefined);
          const text = [".imposed-name", ".imposed-tagline"]
            .map((sel) => li.querySelector(sel)?.getBoundingClientRect())
            .filter((r): r is DOMRect => r !== undefined);
          if (art.some((a) => text.some((t) => hit(a, t))))
            out.push(li.getAttribute("data-slug") ?? "?");
        }
        return out;
      });
    expect(await clash()).toEqual([]);
    await page.getByRole("button", { name: "Fold the sheet" }).click();
    await expect(page.locator("[data-folded]")).toHaveCount(1);
    await expect.poll(clash).toEqual([]);
  });

  test("the margin never prints a dev address", async ({ page }) => {
    await gotoSettled(page, "/");
    await expect(page.locator("body")).not.toContainText(
      /localhost|127\.0\.0\.1/i
    );
  });

  test("titles name the sheet", async ({ page }) => {
    await gotoSettled(page, "/work");
    await expect(page).toHaveTitle(/^Experience/);
    await gotoSettled(page, "/no-such-sheet");
    await expect(page).toHaveTitle(/^Spoiled sheet/);
  });

  test("the cursor's register mark sits on the pointer over a link", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "The cursor is for a fine pointer");
    await gotoSettled(page, "/projects");
    const link = page.locator("#imposed a[data-project-link]").first();
    await link.scrollIntoViewIfNeeded();
    const box = await link.boundingBox();
    const x = Math.round((box?.x ?? 0) + 20);
    const y = Math.round((box?.y ?? 0) + 20);
    await page.mouse.move(x - 40, y - 40);
    await page.mouse.move(x, y, { steps: 4 });
    const cursor = page.locator("[data-over]").filter({
      has: page.locator("span"),
    });
    await expect(cursor).toHaveCount(1);
    await expect
      .poll(async () => {
        const mark = await cursor.locator("> span").first().boundingBox();
        if (!mark) return Infinity;
        return Math.max(
          Math.abs(mark.x + mark.width / 2 - x),
          Math.abs(mark.y + mark.height / 2 - y)
        );
      })
      .toBeLessThanOrEqual(2);
  });

  test("on a narrow imposed page the stamp never covers the folio", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/projects");
    const heads = page.locator("#imposed .imposed-head");
    await expect(heads).toHaveCount(projects.length);
    for (const head of await heads.all()) {
      const folio = await head.locator(".slug").boundingBox();
      const stamp = await head.locator(".imposed-stamp").boundingBox();
      if (!folio || !stamp) throw new Error("a page lost its folio or stamp");
      const apart =
        stamp.x >= folio.x + folio.width ||
        stamp.y >= folio.y + folio.height ||
        // A page printed head to head is turned: its stamp sits above.
        stamp.y + stamp.height <= folio.y ||
        stamp.x + stamp.width <= folio.x;
      expect(apart).toBe(true);
    }
  });

  test("home is a title sheet: its slug rule, then parts on rules, the bio in the first view", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/");
    await expect(page.getByText(/Sheet 01 of 08/).first()).toBeVisible();
    for (const name of ["Experience", "Selected projects", "Now"]) {
      await expect(
        page.getByRole("heading", { level: 2, name, exact: true })
      ).toBeVisible();
    }
    if (!isMobile) {
      // 1440 by 900: the bio and the way to the work sit above the fold.
      const work = page.getByRole("link", { name: "See the work" });
      const box = await work.boundingBox();
      expect((box?.y ?? Infinity) + (box?.height ?? 0)).toBeLessThanOrEqual(
        900
      );
    }
  });

  test("the current sheet's underline is at least 3:1 against the stock", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the header nav underline is checked once, at 1440");
    await gotoSettled(page, "/projects");
    const ratio = await page
      .locator('header a[aria-current="page"] span.underline')
      .first()
      .evaluate((el) => {
        const rgb = (value: string) =>
          (value.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
        const lum = ([r = 0, g = 0, b = 0]: number[]) => {
          const ch = (c: number) => {
            const v = c / 255;
            return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
          };
          return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
        };
        const line = lum(rgb(getComputedStyle(el).textDecorationColor));
        // The stock is painted on the root or the body, whichever has it.
        const painted = [document.body, document.documentElement]
          .map((node) => getComputedStyle(node).backgroundColor)
          .find((colour) => !/rgba\(.*,\s*0\)$/.test(colour));
        const stock = lum(rgb(painted ?? "rgb(255, 255, 255)"));
        const [hi, lo] = line > stock ? [line, stock] : [stock, line];
        return (hi + 0.05) / (lo + 0.05);
      });
    expect(ratio).toBeGreaterThanOrEqual(3);
  });

  test("a project's card is its own proof sheet", async ({ page, request }) => {
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const image = await page
      .locator('meta[property="og:image"]')
      .getAttribute("content");
    expect(image ?? "").toMatch(/\/projects\/[a-z0-9-]+\/opengraph-image/);
    const response = await request.get(new URL(image ?? "").pathname);
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("image/png");
  });

  test("a lone lab test takes the whole sheet", async ({ page, isMobile }) => {
    test.skip(isMobile, "one column on phones either way");
    await gotoSettled(page, "/lab");
    const list = page.locator("main ul:has(> li > a[href^='/lab/'])").first();
    const items = list.locator("> li");
    test.skip(
      (await items.count()) !== 1,
      "more than one test is on the sheet"
    );
    const [ul, li] = await Promise.all([
      list.boundingBox(),
      items.first().boundingBox(),
    ]);
    expect(li?.width ?? 0).toBeGreaterThan((ul?.width ?? 0) * 0.9);
  });

  test("the command menu fades its last rows instead of cutting one", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    await expect(async () => {
      if (!(await page.getByRole("dialog").isVisible())) {
        await page.keyboard.press("Control+k");
      }
      await expect(page.getByRole("dialog")).toBeVisible({ timeout: 2_000 });
    }).toPass({ timeout: 10_000 });
    const mask = await page
      .locator("[cmdk-list]")
      .evaluate((el) => getComputedStyle(el).maskImage);
    expect(mask).toContain("linear-gradient");
  });

  test("the live press carries its callouts, tied to points on it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "callouts are drawn from sm up");
    await gotoSettled(page, "/");
    // One in-page read, the moment the press is live with every callout
    // placed. On software GL under load it draws about 20 to 25 fps, and its
    // monitor rightly steps down to the poster 2.5 to 3.5 s after going
    // live; a round trip per box did not fit in that. Measured on 4 shared
    // cores, load 12 to 18: 0/10 passed with tracing on, 5/10 with it off.
    const press = await page.waitForFunction(
      (ids) => {
        const figure = document.querySelector("figure:has([data-scene-slot])");
        if (!figure?.querySelector("[data-scene-live]")) return null;
        // Visible as Playwright means it: a box, and not visibility: hidden.
        const boxOf = (selector: string) => {
          const el = figure.querySelector(selector);
          if (!el || getComputedStyle(el).visibility !== "visible") return null;
          const { x, y, width, height } = el.getBoundingClientRect();
          return width > 0 && height > 0 ? { x, y, width, height } : null;
        };
        const slot = boxOf("[data-scene-slot]");
        if (!slot) return null;
        const callouts = [];
        for (const id of ids) {
          // The leader starts at the point on the press.
          const dot = boxOf(`[data-callout="${id}"] .press-callout-line`);
          const label = boxOf(`[data-callout="${id}"] .press-callout-text`);
          if (!dot || !label) return null;
          callouts.push({ dot, label });
        }
        return { slot, callouts };
      },
      ["p1", "p2", "sheet"],
      { timeout: 30_000 }
    );
    const shot = await press.jsonValue();
    if (!shot) throw new Error("the press was never read");
    const { slot, callouts } = shot;
    const ends: number[] = [];
    for (const { dot, label } of callouts) {
      // The point is on the press, inside its slot.
      expect(dot.x).toBeGreaterThan(slot.x);
      expect(dot.x).toBeLessThan(slot.x + slot.width);
      expect(dot.y).toBeGreaterThan(slot.y);
      expect(dot.y).toBeLessThan(slot.y + slot.height);
      ends.push(label.x);
    }
    // Every label starts on the one column, as on the poster.
    expect(ends).toHaveLength(3);
    expect(Math.max(...ends) - Math.min(...ends)).toBeLessThan(1.5);
  });

  test("the make-ready sheet leaves no drawdown beside an empty cell", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the six-column sheet is md and up");
    await gotoSettled(page, "/about");
    const sheet = page.locator(".make-ready > ul");
    const box = await sheet.boundingBox();
    if (!box) throw new Error("no make-ready sheet");
    const cells = await sheet.locator(":scope > li").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { top: Math.round(r.top), right: r.right };
      })
    );
    const rows = new Map<number, number>();
    for (const c of cells)
      rows.set(c.top, Math.max(rows.get(c.top) ?? 0, c.right));
    // Every row, the tins' included, runs out to the sheet's right edge.
    for (const right of rows.values()) {
      expect(box.x + box.width - right).toBeLessThan(2);
    }
  });

  test("the fountain carries a key per slip, and each slip names its key", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const slips = page.locator("[data-scene-item^='now:']");
    const n = await slips.count();
    test.skip(n === 0, "nothing on press");
    const strip = page.locator(
      "section[aria-labelledby=current-heading] figure ol li"
    );
    await expect(strip).toHaveCount(Math.min(n, 8));
    await expect(slips.first()).toContainText("key 01");
  });
});
