import {
  FAN_AIR,
  fanBounds,
  fanPlace,
} from "@/flavors/broadside/lib/scene/fan";
import { SHEET_H, SHEET_W } from "@/flavors/broadside/lib/scene/sheet";
import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The sheet of type is the shared ProjectList itself: every line is a link
// in the tab order.
editionContract("broadside", { listSelector: "[data-project-list]" });

/**
 * A point on plate `i` of a fan of `n`, in the fan box's own pixels, that
 * no later plate covers: up its left edge, where its number and title are
 * printed (the last plate anywhere). The fan's own framing (fanHit).
 */
function plateSpot(
  box: { width: number; height: number },
  i: number,
  n: number
) {
  const p = fanPlace(i, n, 1, 0, { x: 0, y: 0, z: 0, angle: 0 });
  const lx = ((i === n - 1 ? 0 : -0.85) * SHEET_W) / 2;
  const ly = (0.6 * SHEET_H) / 2;
  const c = Math.cos(p.angle);
  const s = Math.sin(p.angle);
  const x = p.x + lx * c - ly * s;
  const y = p.y + lx * s + ly * c;
  const b = fanBounds(n);
  const halfW = ((b.maxX - b.minX) / 2) * FAN_AIR;
  const halfH = ((b.maxY - b.minY) / 2) * FAN_AIR;
  const aspect = box.width / box.height;
  const scale = Math.max(halfW / aspect, halfH) * 2;
  return {
    x: (0.5 + (x - (b.minX + b.maxX) / 2) / (aspect * scale)) * box.width,
    y: (0.5 - (y - (b.minY + b.maxY) / 2) / scale) * box.height,
  };
}

// Broadside's own pieces: the corner sheets, the sheet of type with its
// travelling plate, and the folded case study.
test.describe("broadside showcase", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "broadside",
      `runs on the broadside projects (mobile: ${isMobile})`
    );
  });

  test("the four numbered sheets are the primary nav and mark the page", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/work");
    const nav = page.getByRole("navigation", { name: "Primary" });
    const current = nav.locator("[aria-current=page]");
    await expect(current).toHaveCount(1);
    await expect(current).toContainText("Experience");
    const links = nav.getByRole("link");
    await expect(links).toHaveCount(4);
    if (!isMobile) {
      // At desk width each sheet sits in its own corner of the viewport.
      const boxes = await links.evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        })
      );
      const w = 1440;
      const h = 900;
      const [tl, tr, bl, br] = boxes;
      expect(tl && tl.x < w / 4 && tl.y < h / 2).toBe(true);
      expect(tr && tr.x > (3 * w) / 4 && tr.y < h / 2).toBe(true);
      expect(bl && bl.x < w / 4 && bl.y > h / 2).toBe(true);
      expect(br && br.x > (3 * w) / 4 && br.y > h / 2).toBe(true);
    }
  });

  test("a line widens under the pointer and the plate travels to it", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a pointer path; touch lines carry their own plates");
    await gotoSettled(page, "/projects");
    const follower = page.locator("[data-plate-follower]");
    await expect(follower.locator("[data-scene-live]")).toHaveCount(1, {
      timeout: 15_000,
    });
    const line = page.locator("[data-project-link]").nth(1);
    const name = line.locator("[data-project-name]");
    const rest = await name.evaluate((el) => getComputedStyle(el).fontStretch);
    const before = await follower.boundingBox();
    await line.hover();
    await expect
      .poll(() => name.evaluate((el) => getComputedStyle(el).fontStretch))
      .not.toBe(rest);
    await expect
      .poll(async () => {
        const box = await follower.boundingBox();
        return Math.abs((box?.x ?? 0) - (before?.x ?? 0));
      })
      .toBeGreaterThan(100);
    // Off the list, it goes home to its dock.
    await page.mouse.move(1430, 890);
    await expect
      .poll(async () => {
        const box = await follower.boundingBox();
        return Math.abs((box?.x ?? 0) - (before?.x ?? 0));
      })
      .toBeLessThan(1);
  });

  test("on touch each line carries its own plate", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the touch layout");
    await gotoSettled(page, "/projects");
    const plates = page.locator("[data-project] .line-plate");
    await expect(plates.first()).toBeVisible();
    expect(await plates.count()).toBe(
      await page.locator("[data-project]").count()
    );
    await expect(page.locator(".type-dock")).toBeHidden();
  });

  test("the case study is a folded sheet with a map of its panels", async ({
    page,
    isMobile,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/projects/infinitunes");
    const sheet = page.locator("[data-fold-sheet]");
    await expect(sheet.getByRole("heading", { level: 1 })).toHaveText(
      "Infinitunes"
    );
    const panels = sheet.locator("[data-panel]");
    const map = page.getByRole("navigation", { name: "On this sheet" });
    await expect(map.getByRole("link")).toHaveCount(await panels.count());
    // Reduced motion: every panel lies flat.
    const turned = await panels.evaluateAll(
      (els) =>
        els.filter((el) => {
          const leaf = el.querySelector(".fold-leaf");
          return leaf ? getComputedStyle(leaf).transform !== "none" : false;
        }).length
    );
    expect(turned).toBe(0);

    // The map follows the reading.
    await page.locator("#panel-stack").scrollIntoViewIfNeeded();
    await expect(map.locator('[data-fold-link="panel-stack"]')).toHaveAttribute(
      "aria-current",
      "location",
      { timeout: 10_000 }
    );

    if (!isMobile) {
      // The whole sheet at once, then back in to the panel picked.
      const whole = page.getByRole("button", { name: "See the whole sheet" });
      await whole.click();
      await expect(whole).toHaveAttribute("aria-pressed", "true");
      const box = await sheet.boundingBox();
      expect(box && box.height <= 900).toBe(true);
      await page.locator("#panel-plate").click({ position: { x: 20, y: 20 } });
      await expect(
        page.getByRole("button", { name: "See the whole sheet" })
      ).toHaveAttribute("aria-pressed", "false");
    }
  });

  test("the case study's panels unfold as they are read", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one check is enough; the timeline is the same");
    await gotoSettled(page, "/projects/infinitunes");
    const leaf = page.locator("#panel-stack .fold-leaf");
    const angle = () =>
      leaf.evaluate((el) => {
        const m = new DOMMatrix(getComputedStyle(el).transform);
        return (
          Math.abs(Math.atan2(m.m13, m.m11)) +
          Math.abs(Math.atan2(m.m23, m.m22))
        );
      });
    await page.evaluate(() => {
      const el = document.getElementById("panel-stack");
      if (el)
        window.scrollTo(
          0,
          el.getBoundingClientRect().top +
            window.scrollY -
            window.innerHeight +
            40
        );
    });
    await expect.poll(angle).toBeGreaterThan(0.3);
    await page.evaluate(() => {
      const el = document.getElementById("panel-stack");
      if (el)
        window.scrollTo(
          0,
          el.getBoundingClientRect().top + window.scrollY - 120
        );
    });
    await expect.poll(angle).toBeLessThan(0.01);
  });

  test("the case study's primary link takes the click at load", async ({
    page,
    context,
  }) => {
    // Nothing leaves the test: the live site opens in a tab that is closed.
    await context.route(/^https?:\/\/(?!localhost)/, (route) => route.abort());
    await page.goto("/projects/lipi");
    const live = page
      .locator("[data-fold-sheet]")
      .getByRole("link", { name: /See it live/ });
    await expect(live).toBeVisible();
    // Playwright's click checks the hit target: a folded panel lying over
    // the button would take the click and fail it.
    const [popup] = await Promise.all([
      page.waitForEvent("popup"),
      live.click({ timeout: 10_000 }),
    ]);
    await popup.close();
    const onTop = await live.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const hit = document.elementFromPoint(
        r.left + r.width / 2,
        r.top + r.height / 2
      );
      return hit !== null && el.contains(hit);
    });
    expect(onTop).toBe(true);
  });

  test("the travelling plate keeps clear of the name it points at", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a pointer path; touch lines carry their own plates");
    await gotoSettled(page, "/projects");
    const follower = page.locator("[data-plate-follower]");
    await expect(follower.locator("[data-scene-live]")).toHaveCount(1, {
      timeout: 15_000,
    });
    for (const i of [1, 3]) {
      const name = page.locator("[data-project-name]").nth(i);
      await name.hover();
      await expect
        .poll(
          async () => {
            const [n, p] = await Promise.all([
              name.boundingBox(),
              follower.boundingBox(),
            ]);
            if (!n || !p) return false;
            return p.y + p.height <= n.y + 1 || p.y >= n.y + n.height - 1;
          },
          { timeout: 10_000 }
        )
        .toBe(true);
    }
  });

  test("the travelling plate goes home at once when the scene steps down mid-travel", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a pointer path; touch lines carry their own plates");
    await gotoSettled(page, "/projects");
    const follower = page.locator("[data-plate-follower]");
    await expect(follower.locator("[data-scene-live]")).toHaveCount(1, {
      timeout: 15_000,
    });
    await page.locator("[data-project-name]").nth(3).hover();
    const away = () => follower.evaluate((el) => el.style.transform !== "");
    await expect.poll(away, { timeout: 10_000 }).toBe(true);
    // What a step-down does to the slot: the live flag leaves.
    await follower
      .locator("[data-scene-live]")
      .evaluate((el) => el.removeAttribute("data-scene-live"));
    await expect.poll(away, { timeout: 1_000 }).toBe(false);
  });

  test("About's run lists every plate and opens its fan as it is scrolled to", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const run = page.locator("#the-run");
    await expect(run.getByRole("heading", { name: "The run" })).toBeVisible();
    await expect(run.locator(".run-link")).toHaveCount(
      await page.locator("[data-scene-plates]").evaluate((el) => {
        const plates: unknown = JSON.parse(
          el.getAttribute("data-scene-plates") ?? "[]"
        );
        return Array.isArray(plates) ? plates.length - 1 : 0;
      })
    );
    const slot = page.locator(".run-slot");
    await expect(slot).toHaveAttribute("data-scene-section");
    const fan = () =>
      slot.evaluate((el) =>
        Number(getComputedStyle(el).getPropertyValue("--fan"))
      );
    // Below the fold the stack is squared; in view it is open.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(fan).toBeLessThan(0.5);
    await page.evaluate(() => {
      const el = document.querySelector(".run-slot");
      if (el)
        window.scrollTo(
          0,
          el.getBoundingClientRect().top + window.scrollY - 120
        );
    });
    await expect.poll(fan).toBe(1);
  });

  test("the run rests open with motion off", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/about");
    const fan = await page
      .locator(".run-slot")
      .evaluate((el) => Number(getComputedStyle(el).getPropertyValue("--fan")));
    expect(fan).toBe(1);
  });

  test("the run lifts a plate for a row in hand and for a tap on the fan", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/about");
    const fan = page.locator("[data-run-fan]");
    await expect(fan).toHaveAttribute("data-bound", "");
    const lift = (i: number) =>
      page
        .locator(`[data-run-fan] [data-fan-i="${i}"]`)
        .first()
        .evaluate((el) =>
          Number(getComputedStyle(el).getPropertyValue("--lift"))
        );
    if (!isMobile) {
      // A row focused lifts its plate in the drawn fan, and lays it back on leaving.
      await page.locator('[data-run-i="2"] a').focus();
      await expect.poll(() => lift(2)).toBe(1);
      await expect(page.locator('[data-run-i="2"]')).toHaveAttribute(
        "data-run-shown",
        ""
      );
      await page.locator('[data-run-i="2"] a').blur();
      await expect.poll(() => lift(2)).toBe(0);
    }
    // A tap on the first plate picks it and holds it.
    await fan.scrollIntoViewIfNeeded();
    const box = await fan.boundingBox();
    if (!box) throw new Error("the fan has no box");
    const at = plateSpot(box, 0, await fan.locator("[data-fan-i]").count());
    if (isMobile) await fan.tap({ position: at });
    else await fan.click({ position: at });
    await expect.poll(() => lift(0)).toBe(1);
    const caption = page.locator("[data-run-caption]");
    await expect(caption).toContainText("lifted out of the run");
    // The plate held is drawn over the rest, so its title reads whole.
    await expect(
      page.locator("[data-run-fan] [data-fan-i]").last()
    ).toHaveAttribute("data-fan-i", "0");
    // The same plate again lays it back.
    if (isMobile) await fan.tap({ position: at });
    else await fan.click({ position: at });
    await expect.poll(() => lift(0)).toBe(0);
    await expect(caption).toContainText("Tap or click a plate");
  });

  test("the cover's fan lifts a plate for a pointer or a tap and names it with a link", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/");
    const run = page.locator("section[aria-labelledby='name'] [data-run]");
    const fan = run.locator("[data-run-fan]");
    const caption = run.locator("[data-run-caption]");
    // On every layout, phones included, and held open from the first paint.
    await expect(fan).toBeVisible();
    await expect(fan).toHaveAttribute("data-bound", "");
    await expect(caption).toBeVisible();
    const box = await fan.boundingBox();
    if (!box) throw new Error("the fan has no box");
    const lift = (i: number) =>
      fan
        .locator(`[data-fan-i="${i}"]`)
        .evaluate((el) =>
          Number(getComputedStyle(el).getPropertyValue("--lift"))
        );
    const count = await fan.locator("[data-fan-i]").count();
    const last = count - 1;
    const at = plateSpot(box, last, count);
    if (!isMobile) {
      // Pointing lifts the plate under the pointer and names it.
      await page.mouse.move(box.x + at.x, box.y + at.y);
      await expect.poll(() => lift(last)).toBe(1);
      await expect(caption.getByRole("link")).toHaveText("Read the sheet");
      // Leaving lays it back; the caption keeps the plate and its link.
      await page.mouse.move(box.x - 40, box.y - 40);
      await expect.poll(() => lift(last)).toBe(0);
      await expect(caption.getByRole("link")).toHaveAttribute(
        "href",
        /^\/projects\//
      );
    }
    // A tap or a click holds it; the same plate again lays it back.
    if (isMobile) await fan.tap({ position: at });
    else await fan.click({ position: at });
    await expect.poll(() => lift(last)).toBe(1);
    await expect(caption.getByRole("link")).toHaveAttribute(
      "href",
      /^\/projects\//
    );
    if (isMobile) await fan.tap({ position: at });
    else await fan.click({ position: at });
    await expect.poll(() => lift(last)).toBe(0);
    await expect(caption).toContainText("Point at a plate");
    // The name above it is never covered by the fan's caption.
    const name = await page.locator("#name").boundingBox();
    const said = await caption.boundingBox();
    expect(name && said && said.y >= name.y).toBe(true);
  });

  test("the cover's fan picks only a plate, never its empty corners or a drag", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a mouse");
    await gotoSettled(page, "/");
    const fan = page.locator("section[aria-labelledby='name'] [data-run-fan]");
    await expect(fan).toHaveAttribute("data-bound", "");
    const box = await fan.boundingBox();
    if (!box) throw new Error("the fan has no box");
    const lifted = () =>
      fan
        .locator("[data-fan-i]")
        .evaluateAll(
          (els) =>
            els.filter(
              (el) => getComputedStyle(el).getPropertyValue("--lift") === "1"
            ).length
        );
    await page.mouse.click(box.x + 4, box.y + 4);
    await page.mouse.move(box.x - 40, box.y - 40);
    expect(await lifted()).toBe(0);
    const count = await fan.locator("[data-fan-i]").count();
    const from = plateSpot(box, 2, count);
    const to = plateSpot(box, count - 1, count);
    await page.mouse.move(box.x + from.x, box.y + from.y);
    await page.mouse.down();
    await page.mouse.move(box.x + to.x, box.y + to.y, { steps: 6 });
    await page.mouse.up();
    await page.mouse.move(box.x - 40, box.y - 40);
    await expect.poll(lifted).toBe(0);
  });

  test("the cover's fan answers the keyboard and opens a sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const run = page.locator("section[aria-labelledby='name'] [data-run]");
    const fan = run.locator("[data-run-fan]");
    await expect(fan).toHaveAttribute("data-bound", "");
    await fan.focus();
    await expect(fan).toBeFocused();
    await page.keyboard.press("Home");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect
      .poll(() =>
        fan
          .locator('[data-fan-i="2"]')
          .evaluate((el) => getComputedStyle(el).getPropertyValue("--lift"))
      )
      .toBe("1");
    const link = run.locator("[data-run-caption] a");
    const href = await link.getAttribute("href");
    expect(href).toMatch(/^\/projects\//);
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(new RegExp(`${href ?? ""}$`));
    // The plate was carried to the sheet's title panel: the copy is gone
    // from the new page and the mark is cleared once it has landed.
    await expect(page.locator("[data-carry-copy]")).toHaveCount(0);
    await expect(page.locator("[data-carry-to]")).toHaveCount(1);
    await expect(page.locator("html")).not.toHaveAttribute("data-carry", /.+/, {
      timeout: 6000,
    });
  });

  test("every plate link carries its plate: a line on Projects and the next sheet", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const link = page.locator("[data-project-link]").nth(1);
    await link.scrollIntoViewIfNeeded();
    // A click held back from navigating still lays the plate's copy where
    // the visitor sees the plate (the line's own, or the travelling one).
    await expect
      .poll(
        () =>
          link.evaluate((el) => {
            const hold = (e: Event) => {
              e.preventDefault();
              e.stopPropagation();
            };
            el.addEventListener("click", hold, { capture: true });
            el.dispatchEvent(
              new MouseEvent("click", { bubbles: true, cancelable: true })
            );
            el.removeEventListener("click", hold, { capture: true });
            const copy =
              document.querySelector<HTMLElement>("[data-carry-copy]");
            return copy !== null && copy.offsetWidth > 0
              ? document.documentElement.dataset.carry
              : "none";
          }),
        { timeout: 15_000 }
      )
      .toBe("out");
    const href = await link.getAttribute("href");
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href ?? ""}$`));
    await expect(page.locator("[data-carry-to]")).toHaveCount(1);
    await expect(page.locator("html")).not.toHaveAttribute("data-carry", /.+/, {
      timeout: 6000,
    });
    await expect(page.locator("[data-carry-copy]")).toHaveCount(0);

    // The next sheet's panel carries its plate out into that sheet.
    const next = page.locator('a[data-cursor="Next"]');
    await expect(next.locator("[data-carry-from]")).toHaveCount(1);
    const to = await next.getAttribute("href");
    await next.scrollIntoViewIfNeeded();
    await next.click();
    await expect(page).toHaveURL(new RegExp(`${to ?? ""}$`));
    await expect(page.locator("html")).not.toHaveAttribute("data-carry", /.+/, {
      timeout: 6000,
    });
    await expect(page.locator("[data-carry-copy]")).toHaveCount(0);
  });

  test("the resume's tester has a subject: the printer's control strip", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const strip = page.locator(".resume-sheet > header .control-strip");
    await expect(strip).toBeVisible();
    // A hairline at reading size: about a dozen pixels tall.
    const box = await strip.boundingBox();
    expect(box?.height ?? 99).toBeLessThan(16);
    await page.emulateMedia({ media: "print" });
    await expect(strip).toBeHidden();
  });

  test("on bone, Lab's proof is pulled in solid black on bone stock", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await gotoSettled(page, "/lab");
    const proof = page.locator(".forme-proof").first();
    // The poster's well is the stock and its word the ink.
    await expect(proof.locator(".bg-well").first()).toHaveCSS(
      "background-color",
      "rgb(248, 246, 238)"
    );
    await expect(proof.locator(".text-soft").first()).toHaveCSS(
      "color",
      "rgb(12, 13, 11)"
    );
    await expect(page.locator(".forme-wet").first()).toBeAttached();
    // The type under it takes the night's source colours, which the mirror's
    // filter turns to black on pale furniture.
    await expect(page.locator(".forme-mirror .text-soft").first()).toHaveCSS(
      "color",
      "rgb(248, 246, 238)"
    );
  });

  test("on Projects the travelling plate stays under the sheet's top", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a pointer path; touch lines carry their own plates");
    await gotoSettled(page, "/projects");
    const follower = page.locator("[data-plate-follower]");
    const name = page.locator("[data-project-name]").first();
    const box = await name.boundingBox();
    if (!box) throw new Error("the first line has no box");
    await page.mouse.move(box.x + 20, box.y + box.height / 2, { steps: 4 });
    await expect
      .poll(
        async () => {
          const list = await page.locator("[data-project-list]").boundingBox();
          const top = list?.y ?? 0;
          const p = await follower.boundingBox();
          return p !== null && p.height > 0 && p.y >= top - 1;
        },
        { timeout: 10_000 }
      )
      .toBe(true);
  });

  test("the header names the stock from the first paint, the same width by either light", async ({
    page,
    request,
    isMobile,
  }) => {
    test.skip(isMobile, "the word is dropped on a phone");
    // The server prints both words; the theme shows one.
    const served = await (await request.get("/f/broadside/about")).text();
    expect(served).toMatch(/>Bone<\/span>/);
    expect(served).toMatch(/>Ink<\/span>/);
    const widths: number[] = [];
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await gotoSettled(page, "/about");
      const header = page.locator("header").first();
      const shown = scheme === "light" ? "Bone" : "Ink";
      const other = scheme === "light" ? "Ink" : "Bone";
      await expect(header.getByText(shown, { exact: true })).toBeVisible();
      await expect(header.getByText(other, { exact: true })).toBeHidden();
      const box = await header
        .getByRole("button", { name: /stock/ })
        .boundingBox();
      widths.push(box?.width ?? 0);
    }
    expect(widths[0]).toBe(widths[1]);
  });

  test("the stock button is named for the theme from the server's render", async ({
    page,
  }) => {
    // The bundles held back: the pre-paint script sets the theme, React
    // never hydrates, so the name is the server's alone.
    await page.route("**/_next/static/chunks/**", (route) => route.abort());
    for (const scheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto("/about");
      await expect(page.locator("html")).toHaveAttribute("data-theme", scheme);
      const name =
        scheme === "dark"
          ? "Print on bone stock (light theme)"
          : "Print on ink stock (dark theme)";
      await expect(
        page.locator("header").first().getByRole("button", { name })
      ).toHaveCount(1);
    }
  });

  test("paper leaves off Ask's slip and the proof's instruction", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".letter-slip")).toBeHidden();
    await expect(
      page.getByRole("link", { name: "Write on the slip" })
    ).toBeHidden();
    await page.emulateMedia({ media: "screen" });
    await gotoSettled(page, "/lab");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".forme figcaption").first()).toContainText(
      "Proof 01."
    );
    await expect(page.getByText("Draw the roller back").first()).toBeHidden();
  });

  test("on a phone the cover's caption link is a finger tall", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the phone's caption");
    await gotoSettled(page, "/");
    const run = page.locator("section[aria-labelledby='name'] [data-run]");
    const fan = run.locator("[data-run-fan]");
    await expect(fan).toHaveAttribute("data-bound", "");
    const box = await fan.boundingBox();
    if (!box) throw new Error("the fan has no box");
    const count = await fan.locator("[data-fan-i]").count();
    await fan.tap({ position: plateSpot(box, count - 1, count) });
    const link = await run.locator("[data-run-caption] a").boundingBox();
    expect(link?.height ?? 0).toBeGreaterThanOrEqual(44);
  });

  test("a case study holds still while its layers arrive", async ({ page }) => {
    await page.addInitScript(() => {
      let shifted = 0;
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const late = "hadRecentInput" in entry && entry.hadRecentInput;
          if (!late && "value" in entry && typeof entry.value === "number")
            shifted += entry.value;
        }
        document.documentElement.dataset.shifted = String(shifted);
      }).observe({ type: "layout-shift", buffered: true });
    });
    await gotoSettled(page, "/projects/lipi");
    // The whole-sheet button keeps its room from the server HTML on.
    await expect(
      page.getByRole("button", { name: "See the whole sheet" })
    ).toBeEnabled();
    const shifted = await page.evaluate(() =>
      Number(document.documentElement.dataset.shifted ?? "0")
    );
    expect(shifted).toBeLessThan(0.01);
  });

  test("without WebGL, keyboard focus prints the line's plate beside it, over no name", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the desk layout; touch lines carry their own plates");
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
    await gotoSettled(page, "/projects");
    const links = page.locator("[data-project-link]");
    await links.nth(1).focus();
    await page.keyboard.press("Tab");
    const line = page.locator("[data-project]").nth(2);
    const plate = line.locator(".line-plate");
    await expect(plate).toBeVisible();
    const [p, own, next] = await Promise.all([
      plate.boundingBox(),
      line.locator("[data-project-name]").boundingBox(),
      page
        .locator("[data-project]")
        .nth(3)
        .locator("[data-project-name]")
        .boundingBox(),
    ]);
    if (!p || !own || !next) throw new Error("a box is missing");
    // In the right-hand column, clear of its own name and the next line's.
    expect(p.x).toBeGreaterThanOrEqual(own.x + own.width);
    expect(p.x).toBeGreaterThanOrEqual(next.x + next.width);
  });

  test("About prints on two pages, the address whole and the run unsplit", async ({
    page,
    isMobile,
    browserName,
  }) => {
    test.skip(
      isMobile || browserName !== "chromium",
      "PDF from desktop Chromium"
    );
    await gotoSettled(page, "/about");
    await page.emulateMedia({ media: "print" });
    const pdf = await page.pdf({ format: "A4", printBackground: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages.length).toBe(2);
    // The address breaks at its @ at most, never inside a word.
    await expect(
      page.locator('a[href^="mailto:"]').filter({ hasText: "@" }).first()
    ).toHaveCSS("overflow-wrap", "normal");
    await expect(page.locator(".run-list > li").first()).toHaveCSS(
      "break-inside",
      "avoid"
    );
  });

  test("Experience folds every bill to its head and unfolds it on demand", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const bills = page.locator("details[data-bill]");
    const count = await bills.count();
    expect(count).toBeGreaterThan(1);
    await expect(bills.first()).toHaveAttribute("open", "");
    const second = bills.nth(1);
    await expect(second).not.toHaveAttribute("open", "");
    await second.locator("summary").click();
    await expect(second).toHaveAttribute("open", "");
    await expect(second.locator(".bill-body")).toBeVisible();
  });

  test("the resume never shows a local host, on screen or on paper", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    // The imprint says what the print test holds it to: one A4 page.
    await expect(page.getByText("A4, one page")).toBeVisible();
    const sheet = page.locator(".resume-sheet");
    await expect(sheet).not.toContainText("localhost");
    await page.emulateMedia({ media: "print" });
    await expect(sheet).not.toContainText("localhost");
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

  test("a case study prints flat, in one column, with its plate", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print is the same from either");
    await gotoSettled(page, "/projects/lipi");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("[data-fold-sheet]")).toHaveCSS(
      "display",
      "block"
    );
    await expect(
      page.locator(".fold-plate [data-scene-poster] > div svg").first()
    ).toBeVisible();
    await expect(page.locator("#panel-stack")).toHaveCSS(
      "break-inside",
      "avoid"
    );
  });

  test("the index prints each line whole, its plate never cut across sheets", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print is the same from either");
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".type-line").first()).toHaveCSS(
      "break-inside",
      "avoid"
    );
  });

  test("Now's galley proof pulls out by hand and by key, then holds still", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/now");
    const press = page.locator(".galley-press");
    await expect(press).toHaveAttribute("data-bound", "");
    const lip = page.getByRole("slider", { name: "Pull the galley proof" });
    await lip.scrollIntoViewIfNeeded();
    const start = Number(await lip.getAttribute("aria-valuenow"));
    expect(start).toBeGreaterThan(0);
    expect(start).toBeLessThan(100);
    if (!isMobile) {
      const box = await lip.boundingBox();
      if (!box) throw new Error("the lip has no box");
      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + 160, { steps: 6 });
      // Released off the press: the window hears it and the drag ends.
      await page.mouse.move(x + 600, y + 160, { steps: 2 });
      await page.mouse.up();
      const pulled = Number(await lip.getAttribute("aria-valuenow"));
      expect(pulled).toBeGreaterThan(start);
      await expect(press).not.toHaveAttribute("data-pulling", "");
      await page.mouse.move(x, y + 400, { steps: 4 });
      expect(Number(await lip.getAttribute("aria-valuenow"))).toBe(pulled);
    }
    await lip.focus();
    await page.keyboard.press("End");
    await expect(lip).toHaveAttribute("aria-valuenow", "100");
    await expect(lip).toHaveAttribute(
      "aria-valuetext",
      /^(\d+) of \1 lines out$/
    );
    await page.keyboard.press("Home");
    await expect(lip).toHaveAttribute("aria-valuenow", "0");
    await page.keyboard.press("ArrowDown");
    await expect(lip).toHaveAttribute("aria-valuenow", "10");
    // Pulled right out, the sixth line is inside the run.
    await page.keyboard.press("End");
    await expect
      .poll(() =>
        page.evaluate(() => {
          const run = document.querySelector(".galley-run");
          const last = [...document.querySelectorAll(".galley-line")].at(-1);
          if (!run || !last) return -1;
          return (
            run.getBoundingClientRect().bottom -
            last.getBoundingClientRect().bottom
          );
        })
      )
      .toBeGreaterThanOrEqual(0);
    // Every line is in the page whatever the pull.
    expect(await page.locator(".galley-line").count()).toBeGreaterThan(0);
    // The galley tallies the log by year and ends on its first line.
    await expect(page.locator(".galley-year").first()).toHaveText(/^\d{4}$/);
    await expect(page.locator(".galley-line").last()).toContainText(
      "The first line set"
    );
  });

  test("Lab's proof lifts off the type that printed it", async ({ page }) => {
    await gotoSettled(page, "/lab");
    const press = page.locator(".forme-press").first();
    await expect(press).toHaveAttribute("data-bound", "");
    const roller = press.getByRole("slider");
    await expect(roller).toHaveAttribute("aria-valuenow", "100");
    await expect(press.locator(".forme-type")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    await roller.focus();
    await page.keyboard.press("PageDown");
    await page.keyboard.press("ArrowLeft");
    await expect(roller).toHaveAttribute("aria-valuenow", "65");
    await expect(roller).toHaveAttribute(
      "aria-valuetext",
      "The proof is lifted 35% off its forme"
    );
    await page.keyboard.press("End");
    await expect(roller).toHaveAttribute(
      "aria-valuetext",
      "The proof lies on its forme"
    );
    const link = page.getByRole("link", { name: /Run the specimen/ }).first();
    await expect(link).toHaveAttribute("href", /^\/lab\//);
  });
  test("Ask's letter run carries the slip by key, by hand and by tap, then holds still", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/ask");
    const body = page.locator(".lr-body");
    await expect(body).toHaveAttribute("data-bound", "");
    const group = page.getByRole("group", {
      name: "Follow a letter through the page",
    });
    const write = group.getByRole("radio", { name: "You write" });
    const read = group.getByRole("radio", { name: "I read it" });
    const up = group.getByRole("radio", { name: "It goes up" });
    const note = (i: number) => page.locator(`.lr-note[data-step="${i}"]`);
    await expect(write).toBeChecked();
    await expect(note(0)).toBeVisible();
    await expect(note(2)).toBeHidden();
    // Every step's note is in the page whichever is chosen.
    await expect(page.locator(".lr-note")).toHaveCount(3);
    const bed = page.locator(".lr-bed");
    await bed.scrollIntoViewIfNeeded();
    const box = await bed.boundingBox();
    if (!box) throw new Error("the bed has no box");
    if (!isMobile) {
      // One tab stop: the arrows, Home and End move the slip.
      await write.focus();
      await page.keyboard.press("ArrowRight");
      await expect(read).toBeChecked();
      await page.keyboard.press("End");
      await expect(up).toBeChecked();
      await expect(up).toBeFocused();
      await page.keyboard.press("Home");
      await expect(write).toBeChecked();
      // A drag carries the slip; released off the bed it settles.
      const slip = await page.locator(".lr-slip").boundingBox();
      if (!slip) throw new Error("the slip has no box");
      const x = slip.x + slip.width / 2;
      const y = slip.y + slip.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + box.width * 0.6, y, { steps: 8 });
      await expect(body).toHaveAttribute("data-carrying", "");
      await page.mouse.move(x + box.width * 0.6, y + 400, { steps: 2 });
      await page.mouse.up();
      await expect(body).not.toHaveAttribute("data-carrying", "");
      await expect(write).not.toBeChecked();
      // A press that never travelled is a tap: the station under it.
      await page.mouse.click(box.x + box.width * 0.1, box.y + box.height / 2);
      await expect(write).toBeChecked();
    } else {
      // A finger moving up the bed scrolls the page and moves nothing.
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
      await expect(write).toBeChecked();
      await bed.scrollIntoViewIfNeeded();
      const again = await bed.boundingBox();
      if (!again) throw new Error("the bed has no box");
      await page.touchscreen.tap(
        again.x + again.width * 0.9,
        again.y + again.height / 2
      );
      await expect(up).toBeChecked();
    }
    await page.locator(".lr-step").nth(2).click();
    await expect(up).toBeChecked();
    await expect(note(2)).toBeVisible();
    await expect(note(2)).toContainText(/on the sheet/);
    // On paper the bed goes and all three notes print.
    await page.emulateMedia({ media: "print" });
    await expect(bed).toBeHidden();
    await expect(note(0)).toBeVisible();
    await expect(note(1)).toBeVisible();
    await page.emulateMedia({ media: "screen" });
  });

  test("Experience's tonight's bill scrubs the season by key, by hand and by tap", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/work");
    const bill = page.locator(".season-bill");
    await expect(bill).toHaveAttribute("data-bound", "");
    const range = page.getByRole("slider", { name: /Tonight.s bill/ });
    const board = bill.locator(".season-board [data-live]");
    const value = async () => Number(await range.inputValue());
    const max = Number(await range.getAttribute("max"));
    const min = Number(await range.getAttribute("min"));
    expect(max).toBeGreaterThan(min);
    // It opens on this month, with the current engagement on the bill.
    expect(await value()).toBe(max);
    await expect(board.locator(".season-act")).not.toHaveCount(0);
    await expect(page.locator("[data-season-bar][data-on]")).not.toHaveCount(0);
    const strip = bill.locator(".season-scrub");
    await strip.scrollIntoViewIfNeeded();
    const box = await strip.boundingBox();
    if (!box) throw new Error("the strip has no box");
    if (!isMobile) {
      // One tab stop: the range's own keys.
      await range.focus();
      await page.keyboard.press("Home");
      expect(await value()).toBe(min);
      await expect(range).toHaveAttribute("aria-valuetext", /^\w+ \d{4}: /);
      await page.keyboard.press("ArrowRight");
      expect(await value()).toBe(min + 1);
      await page.keyboard.press("End");
      expect(await value()).toBe(max);
      // A drag scrubs; released off the strip it ends and holds.
      const y = box.y + box.height / 2;
      await page.mouse.move(box.x + box.width * 0.9, y);
      await page.mouse.down();
      await page.mouse.move(box.x + box.width * 0.3, y, { steps: 6 });
      await page.mouse.move(box.x + box.width * 0.3, y + 300, { steps: 2 });
      await page.mouse.up();
      const held = await value();
      expect(held).toBeLessThan(max);
      await page.mouse.move(box.x + box.width * 0.8, y, { steps: 4 });
      expect(await value()).toBe(held);
    } else {
      // A finger moving up the strip scrolls the page and picks nothing.
      const cdp = await page.context().newCDPSession(page);
      const x = box.x + box.width * 0.2;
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
      expect(await value()).toBe(max);
      // The swipe may still be flinging; a tap on a moving page only stops it.
      let last = -1;
      await expect
        .poll(async () => {
          const at = await page.evaluate(() => window.scrollY);
          const still = at === last;
          last = at;
          return still;
        })
        .toBe(true);
      await strip.scrollIntoViewIfNeeded();
      const again = await strip.boundingBox();
      if (!again) throw new Error("the strip has no box");
      // A tap picks the month under it.
      await page.touchscreen.tap(again.x + 4, again.y + again.height / 2);
      await expect.poll(value).toBe(min);
    }
    // The board stands at one height, whatever the month.
    const tall = () =>
      bill
        .locator(".season-board")
        .evaluate((el) => el.getBoundingClientRect().height);
    const most = await tall();
    for (const v of [min, Math.round((min + max) / 2), max]) {
      await range.fill(String(v));
      expect(await tall()).toBe(most);
    }
    // Each act on the bill unfolds its own bill below.
    const act = board.locator(".season-act a").first();
    const id = (await act.getAttribute("href"))?.slice(1) ?? "";
    expect(id).not.toBe("");
    await act.click();
    await expect(
      page.locator(`[id="${id}"] details[data-bill]`)
    ).toHaveAttribute("open", "");
    await page.emulateMedia({ media: "print" });
    await expect(bill).toBeHidden();
    await page.emulateMedia({ media: "screen" });
  });

  test("the resume's linen tester reads the sheet by key, by hand and by tap", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/resume");
    const loupe = page.locator(".loupe");
    await expect(loupe).toHaveAttribute("data-bound", "");
    const glass = page.getByRole("slider", { name: /Linen tester/ });
    await expect(glass).toBeVisible();
    // The copy under the glass is inert and out of the accessibility tree.
    await expect(loupe.locator(".loupe-lens")).toHaveAttribute(
      "aria-hidden",
      "true"
    );
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    const now = async () => Number(await glass.getAttribute("aria-valuenow"));
    // At rest it is parked small on the control strip, whether or not it is
    // in view, and hides no contact line and no role's title.
    await expect(loupe.locator("[data-loupe-rim]")).toHaveText(
      /^Control strip/
    );
    await expect(loupe).not.toHaveAttribute("data-lifted", "");
    const rest = await glass.boundingBox();
    if (!rest) throw new Error("the glass has no box");
    const hidden = await page.evaluate(() => {
      const g = document.querySelector("[data-loupe-glass]");
      if (!g) return ["no glass"];
      const c = g.getBoundingClientRect();
      const r = c.width / 2;
      const cx = c.left + r;
      const cy = c.top + r;
      const out: string[] = [];
      const range = document.createRange();
      for (const el of document.querySelectorAll(
        ".rs-head li, .rs-head h2, .rs-experience h3"
      )) {
        range.selectNodeContents(el);
        for (const q of range.getClientRects()) {
          const nx = Math.max(q.left, Math.min(cx, q.right));
          const ny = Math.max(q.top, Math.min(cy, q.bottom));
          if ((nx - cx) ** 2 + (ny - cy) ** 2 < r * r)
            out.push(el.textContent ?? "");
        }
      }
      return out;
    });
    expect(hidden).toEqual([]);
    if (!isMobile) {
      await glass.focus();
      // Taken up, it grows to its full size.
      await expect(loupe).toHaveAttribute("data-lifted", "");
      expect((await glass.boundingBox())?.width ?? 0).toBeGreaterThan(
        rest.width
      );
      await page.keyboard.press("End");
      expect(await now()).toBe(100);
      await page.keyboard.press("Home");
      expect(await now()).toBe(0);
      await page.keyboard.press("PageDown");
      expect(await now()).toBeGreaterThan(0);
      await expect(glass).toHaveAttribute(
        "aria-valuetext",
        /^Over .+% down the sheet(; .+ · \d+(\.5)? pt.*)?$/
      );
      // The rim reads the face under the centre as a compositor's slug:
      // set down on the name, it names the name's face.
      const name = await page
        .locator(".rs-head h2")
        .first()
        .evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const q = range.getClientRects()[0] ?? el.getBoundingClientRect();
          return { x: q.left + q.width / 2, y: q.top + q.height / 2 };
        });
      await page.mouse.click(name.x, name.y);
      await expect(loupe.locator("[data-loupe-rim]")).toHaveText(
        /^(Anybody|Instrument Sans|Instrument Serif) · \d+(\.5)? pt · \d+/
      );
      // The glass is dragged by hand; released off the sheet it holds.
      await page.keyboard.press("Home");
      const g = await glass.boundingBox();
      if (!g) throw new Error("the glass has no box");
      const x = g.x + g.width / 2;
      const y = g.y + g.height / 2;
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + 40, y + 260, { steps: 8 });
      await expect(loupe).toHaveAttribute("data-carrying", "");
      await page.mouse.move(x + 2000, y + 260, { steps: 2 });
      await page.mouse.up();
      await expect(loupe).not.toHaveAttribute("data-carrying", "");
      const held = await now();
      expect(held).toBeGreaterThan(0);
      await page.mouse.move(x, y + 400, { steps: 4 });
      expect(await now()).toBe(held);
      // A click on the paper sets the glass down there.
      const sheet = await page.locator(".resume-sheet").boundingBox();
      if (!sheet) throw new Error("the sheet has no box");
      await page.mouse.click(
        sheet.x + sheet.width / 2,
        Math.min(sheet.y + sheet.height, 860) - 10
      );
      expect(await now()).not.toBe(held);
    } else {
      const sheet = page.locator(".resume-sheet");
      const box = await sheet.boundingBox();
      if (!box) throw new Error("the sheet has no box");
      const start = await now();
      // A finger moving up the sheet scrolls the page and leaves the glass.
      const cdp = await page.context().newCDPSession(page);
      const x = box.x + box.width / 2;
      const y = 600;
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
      expect(await now()).toBe(start);
      await expect(loupe).not.toHaveAttribute("data-lifted", "");
      // A tap sets the glass down where it lands, at its full size.
      await page.touchscreen.tap(x, 700);
      await expect.poll(now).not.toBe(start);
      await expect(loupe).toHaveAttribute("data-lifted", "");
    }
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth
      )
    ).toBe(true);
    await page.emulateMedia({ media: "print" });
    await expect(glass).toBeHidden();
    await page.emulateMedia({ media: "screen" });
  });

  test("the index's case resets the sheet to one sort's lines", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/projects");
    const group = page.getByRole("group", {
      name: "Set the sheet in one sort",
    });
    const radios = group.getByRole("radio");
    const n = await radios.count();
    expect(n).toBeGreaterThan(1);
    const every = group.getByRole("radio", { name: /^Every line/ });
    await expect(every).toBeChecked();
    const links = page.locator("[data-project-list] a");
    const lines = await links.count();
    await page.locator(".type-sort").nth(1).click();
    await expect(radios.nth(1)).toBeChecked();
    // The picked sort's lines stand wide; the rest close up; all stay links.
    const stretch = (sel: string) =>
      page.evaluate((s) => {
        const el = document.querySelector(s);
        return el ? Number.parseFloat(getComputedStyle(el).fontStretch) : 0;
      }, sel);
    const described = await radios.nth(1).getAttribute("aria-describedby");
    const names =
      (await page.locator(`[id="${described}"]`).textContent()) ?? "";
    expect(names).toMatch(/^Set in .+: .+\.$/);
    const set = names
      .replace(/^Set in .+?: /, "")
      .replace(/\.$/, "")
      .split(", ");
    const wide: number[] = [];
    const narrow: number[] = [];
    for (const item of await page.locator(".type-list > [data-slug]").all()) {
      const slug = await item.getAttribute("data-slug");
      const name = (await item.locator(".type-name").textContent()) ?? "";
      await expect
        .poll(() => stretch(`.type-list > [data-slug="${slug}"] .type-name`))
        .not.toBe(100);
      const s = await stretch(`.type-list > [data-slug="${slug}"] .type-name`);
      (set.includes(name) ? wide : narrow).push(s);
    }
    expect(wide.length).toBeGreaterThan(0);
    expect(narrow.length).toBeGreaterThan(0);
    expect(Math.min(...wide)).toBeGreaterThan(Math.max(...narrow));
    expect(await links.count()).toBe(lines);
    if (!isMobile) {
      // One tab stop: the arrows pick, Home and End go to the ends.
      await radios.nth(1).focus();
      await page.keyboard.press("End");
      await expect(radios.nth(n - 1)).toBeChecked();
      await expect(radios.nth(n - 1)).toBeFocused();
      await page.keyboard.press("Home");
      await expect(every).toBeChecked();
      await page.keyboard.press("ArrowRight");
      await expect(radios.nth(1)).toBeChecked();
    }
    await page.emulateMedia({ media: "print" });
    await expect(group).toBeHidden();
    await page.emulateMedia({ media: "screen" });
  });
});
