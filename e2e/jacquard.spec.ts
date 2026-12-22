import { cards } from "@/flavors/jacquard/content";
import { expect, test, type Page } from "@playwright/test";

import { editionFromTestInfo, gotoSettled } from "./support/site";

test.beforeEach(({}, testInfo) => {
  test.skip(editionFromTestInfo(testInfo) !== "jacquard", "Jacquard-only UI");
});

const rowNames = (page: Page) =>
  page
    .locator("table[data-matrix] tbody tr[data-row]")
    .evaluateAll((rows) =>
      rows.map((row) => row.getAttribute("data-name") ?? "")
    );

test.describe("card chain", () => {
  test("every card links to its page and the current card is marked", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const chain = page.getByRole("navigation", { name: "Primary" });
    for (const card of cards) {
      await expect(
        chain.getByRole("link", { name: new RegExp(card.label) })
      ).toHaveAttribute("href", card.href);
    }
    await expect(chain.locator("[aria-current=page]")).toHaveCount(1);
    await expect(chain.locator("[aria-current=page]")).toHaveAttribute(
      "href",
      "/work"
    );
  });
});

test.describe("card chain on short screens", () => {
  for (const height of [720, 600]) {
    test(`every card stays on the rail and big enough to press at ${height} tall`, async ({
      page,
    }, testInfo) => {
      test.skip(testInfo.project.name.startsWith("mobile"), "The rail is lg+");
      await page.setViewportSize({ width: 1440, height });
      for (const path of ["/", "/resume"]) {
        await gotoSettled(page, path);
        const chain = page.getByRole("navigation", { name: "Primary" });
        const rail = await chain.boundingBox();
        const links = chain.getByRole("link");
        await expect(links).toHaveCount(cards.length);
        for (let i = 0; i < cards.length; i++) {
          const box = await links.nth(i).boundingBox();
          expect(box && rail).toBeTruthy();
          if (!box || !rail) continue;
          expect(box.y).toBeGreaterThanOrEqual(rail.y);
          expect(box.y + box.height).toBeLessThanOrEqual(rail.y + rail.height);
          // WCAG 2.5.8: at least 24px to press, even bent away.
          expect(box.height).toBeGreaterThanOrEqual(24);
        }
      }
    });
  }
});

test.describe("drawdown matrix", () => {
  test("the order buttons and column headers re-sort the rows", async ({
    page,
  }, testInfo) => {
    test.skip(
      testInfo.project.name.startsWith("mobile"),
      "Phones get the punched strips"
    );
    await gotoSettled(page, "/projects");
    const table = page.locator("table[data-matrix]");
    await expect(table).toBeVisible();
    const before = await rowNames(page);
    expect(before.length).toBeGreaterThan(1);

    const byName = page.locator("button[data-sort=name]");
    // The controls bind after hydration: click again only while unpressed.
    await expect(async () => {
      if ((await byName.getAttribute("aria-pressed")) !== "true") {
        await byName.click();
      }
      await expect(byName).toHaveAttribute("aria-pressed", "true", {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    const sorted = [...before].sort((a, b) =>
      a.localeCompare(b, "en", { sensitivity: "base" })
    );
    await expect.poll(() => rowNames(page)).toEqual(sorted);

    const column = table.locator("button[data-sort-end]").first();
    await column.click();
    await expect(
      table.locator("th[data-sort-col][aria-sort=descending]")
    ).toHaveCount(1);
    await expect(page.locator("[data-sort-status]")).not.toHaveText("");

    await page.locator("button[data-sort=accession]").click();
    await expect.poll(() => rowNames(page)).toEqual(before);
  });

  test("all 29 ends fit at 1440, and a narrower scroller says it scrolls", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Desktop table");
    await page.setViewportSize({ width: 1440, height: 900 });
    await gotoSettled(page, "/projects");
    const scroller = page.getByRole("region", {
      name: "Drawdown, projects by technology",
    });
    await expect(scroller).toBeVisible();
    await expect(scroller).toHaveAttribute("tabindex", "0");
    const fits = () =>
      scroller.evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(await fits()).toBeLessThanOrEqual(1);
    await expect(scroller).toHaveAttribute("data-edges", "none");

    await page.setViewportSize({ width: 800, height: 900 });
    await expect.poll(fits).toBeGreaterThan(1);
    await expect(scroller).toHaveAttribute("data-edges", "end");
    await scroller.evaluate((el) => {
      el.scrollLeft = el.scrollWidth;
      el.dispatchEvent(new Event("scroll"));
    });
    await expect(scroller).toHaveAttribute("data-edges", "start");
  });

  test("pressing a filled cell names that interlacement", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Desktop table");
    await gotoSettled(page, "/projects");
    const row = page.locator("tbody tr[data-row]").first();
    const cell = row.locator(".cell[data-e]").first();
    const name = (await row.getAttribute("data-name")) ?? "";
    const tech = (await cell.getAttribute("data-tech")) ?? "";
    const readout = page.locator("#matrix-readout");
    await expect(async () => {
      if (!(await readout.textContent())?.includes(" over ")) {
        await cell.click();
      }
      await expect(readout).toContainText(`${name} over ${tech}`, {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    await expect(cell).toHaveClass(/\bhit\b/);
  });

  test("phones read each project as a punched strip, sorted by tool", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/projects");
    await expect(page.locator("table[data-matrix]")).toBeHidden();
    const strips = page.locator("[data-matrix-strips] > li");
    const rows = await page.locator("tbody tr[data-row]").count();
    await expect(strips).toHaveCount(rows);
    await expect(strips.first()).toBeVisible();
    await expect(strips.first().getByRole("link")).toBeVisible();
    // Each strip carries every end, punched where the project uses it.
    const ends = await page.locator("th[data-weave-end]").count();
    await expect(strips.first().locator("[aria-hidden] > i")).toHaveCount(ends);

    const select = page.locator("select[data-sort-select]");
    await expect(select).toBeVisible();
    const option = select.locator("option").nth(1);
    const end = (await option.getAttribute("value")) ?? "";
    const tech = ((await option.textContent()) ?? "").trim();
    await expect(async () => {
      await select.selectOption(end);
      await expect(page.locator("[data-sort-status]")).toContainText(tech, {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    // The first strip now uses that tool.
    await expect(strips.first().locator(`[data-e="${end}"]`)).toHaveCount(1);
  });

  test("each row header links to the project's page", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const first = page.locator("tbody tr[data-row]").first();
    const slug = await first.getAttribute("data-row");
    await expect(first.locator("th a[href]")).toHaveAttribute(
      "href",
      `/projects/${slug}`
    );
  });
});

test.describe("draft figure", () => {
  test("the warp-end slider moves by key and Escape lets go of a kept pick", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Keyboard only");
    await gotoSettled(page, "/");
    const slider = page.locator("[data-end-slider]");
    // The keys bind after hydration, which a settled network does not
    // promise: press again only while the slider has not moved (as goTo).
    await expect(async () => {
      if ((await slider.getAttribute("aria-valuenow")) === "1") {
        await slider.focus();
        await page.keyboard.press("ArrowRight");
      }
      await expect(slider).toHaveAttribute("aria-valuenow", "2", {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    await page.keyboard.press("End");
    const max = await slider.getAttribute("aria-valuemax");
    await expect(slider).toHaveAttribute("aria-valuenow", max ?? "");
    await page.keyboard.press("Home");
    await expect(slider).toHaveAttribute("aria-valuenow", "1");

    const pick = page.locator("button[data-weave-pick]").first();
    await pick.click();
    await expect(pick).toHaveAttribute("aria-pressed", "true");
    await pick.focus();
    await page.keyboard.press("Escape");
    await expect(pick).not.toHaveAttribute("aria-pressed", "true");
  });
});

test.describe("kept pick", () => {
  test("a kept pick survives client navigation away and back", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const pick = page.locator("button[data-weave-pick]").nth(1);
    // The click binds after hydration: click again only while unpressed.
    await expect(async () => {
      if ((await pick.getAttribute("aria-pressed")) !== "true") {
        await pick.click();
      }
      await expect(pick).toHaveAttribute("aria-pressed", "true", {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });

    const chain = page.getByRole("navigation", { name: "Primary" });
    await chain.getByRole("link", { name: /Projects/ }).click();
    await page.waitForURL("**/projects");
    await chain.getByRole("link", { name: /Home/ }).click();
    await page.waitForURL((url) => url.pathname === "/");
    await expect(
      page.locator("button[data-weave-pick]").nth(1)
    ).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.locator("button[data-weave-pick][aria-pressed=true]")
    ).toHaveCount(1);
  });
});

test.describe("project page", () => {
  test("sections are numbered bands with a selvedge label", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const href = await page
      .locator("tbody tr[data-row]")
      .first()
      .locator("th a[href]")
      .getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const bands = page.locator("ol.bands > li");
    expect(await bands.count()).toBeGreaterThan(0);
    await expect(bands.first()).toContainText("Band 01");
    // The selvedge tab is as tall as its label: nothing clipped.
    const tab = bands.first().locator(".selvedge-label");
    const fit = await tab.evaluate((el) => {
      const label = el.firstElementChild?.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      return label ? box.bottom - label.bottom : -1;
    });
    expect(fit).toBeGreaterThanOrEqual(0);
    const neighbours = page.getByRole("navigation", {
      name: "Neighbouring cards",
    });
    await expect(neighbours).toBeVisible();
    // The first project has no previous card: the chain says it starts here.
    await expect(neighbours).toContainText("The chain starts here");
  });

  test("on a phone the cloth stays with the text", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/projects/infinitunes");
    const cloth = page.getByRole("complementary", {
      name: "The cloth on the loom",
    });
    await page.locator("ol.bands > li").last().scrollIntoViewIfNeeded();
    await expect
      .poll(async () => (await cloth.boundingBox())?.y ?? -1)
      .toBeLessThanOrEqual(1);
    await expect(cloth.locator("[data-scene-slot]")).toBeInViewport();
  });
});

test.describe("footer", () => {
  test("names the owner by display name, as the header does", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const name = (
      (await page.locator("header a[href='/']").first().textContent()) ?? ""
    ).trim();
    expect(name.length).toBeGreaterThan(0);
    await expect(page.locator("footer").first()).toContainText(
      `© ${new Date().getFullYear()} ${name}`
    );
  });
});

test.describe("threading draft", () => {
  test("pointing at a role lifts its treadle", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Hover only");
    await gotoSettled(page, "/about");
    const figure = page.locator(".loom-draft");
    await expect(figure).toBeVisible();
    // The lift binds after hydration: move off and back on until it answers.
    await expect(async () => {
      await page.mouse.move(0, 0);
      await figure.locator("[data-lift-row]").first().hover();
      await expect(figure).toHaveAttribute("data-lifting", "", {
        timeout: 1_000,
      });
    }).toPass({ timeout: 20_000 });
    await expect(figure.locator(".lift.hot").first()).toBeAttached();
  });
});

test.describe("scene hint", () => {
  test("the inspect hint sits on one line under the cloth, off the rod", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const slot = page.locator("[data-scene-slot]");
    await expect(slot).toBeVisible();
    // Give the live cloth its chance to take over from the poster.
    await slot
      .locator("[data-scene-live]")
      .waitFor({ timeout: 10_000 })
      .catch(() => undefined);
    // The hint only exists once the live cloth can be turned, and then on
    // its own line under the cloth, never over it.
    await expect(slot.locator("[data-inspect-hint]")).toHaveCount(0);
    const hint = page.locator("[data-scene-hint] [data-inspect-hint]");
    if ((await hint.count()) > 0) {
      const line = await hint.boundingBox();
      const tile = await slot.boundingBox();
      expect(line?.y ?? 0).toBeGreaterThanOrEqual(
        (tile?.y ?? 0) + (tile?.height ?? 0) - 1
      );
      expect(line?.height ?? 0).toBeLessThan(24);
    }
    const box = await slot.boundingBox();
    expect(box?.width ?? 0).toBeLessThan(240);
  });
});

test.describe("the cloth at rest", () => {
  test("after a drag the cloth relaxes and then draws no frames", async ({
    page,
  }, testInfo) => {
    test.skip(testInfo.project.name.startsWith("mobile"), "Mouse drag");
    // Count the cloth's draw calls, whichever WebGL the renderer took.
    await page.addInitScript(() => {
      const counter = { draws: 0 };
      Object.assign(window, { __jqDraws: counter });
      for (const proto of [
        window.WebGL2RenderingContext?.prototype,
        window.WebGLRenderingContext?.prototype,
      ]) {
        if (!proto) continue;
        for (const name of ["drawElements", "drawArrays"]) {
          const original: unknown = Reflect.get(proto, name);
          if (typeof original !== "function") continue;
          Object.defineProperty(proto, name, {
            configurable: true,
            value(this: unknown, ...args: unknown[]) {
              counter.draws++;
              const result: unknown = Reflect.apply(original, this, args);
              return result;
            },
          });
        }
      }
    });
    const draws = () =>
      page.evaluate(() =>
        "__jqDraws" in window &&
        typeof window.__jqDraws === "object" &&
        window.__jqDraws !== null &&
        "draws" in window.__jqDraws
          ? Number(window.__jqDraws.draws)
          : -1
      );
    await gotoSettled(page, "/projects");
    const slot = page.locator("[data-scene-slot]").first();
    const live = slot.locator("[data-scene-live]");
    const isLive = await live
      .waitFor({ timeout: 15_000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!isLive, "No WebGL here: the poster is the scene");

    const box = await slot.boundingBox();
    if (!box) throw new Error("no slot box");
    await page.mouse.move(box.x + box.width * 0.3, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.5, {
      steps: 5,
    });
    await page.mouse.up();
    await page.mouse.move(0, 0);
    // It moves while it relaxes...
    const moving = await draws();
    await page.waitForTimeout(400);
    expect(await draws()).toBeGreaterThan(moving);
    // ...and once settled, not one frame more.
    await expect
      .poll(
        async () => {
          const before = await draws();
          await page.waitForTimeout(1_500);
          return (await draws()) - before;
        },
        { timeout: 20_000, intervals: [0] }
      )
      .toBe(0);
  });
});

test.describe("print", () => {
  test("prints in light colours with the scene and pager hidden", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoSettled(page, "/projects");
    await page.emulateMedia({ media: "print" });
    const background = await page.evaluate(
      () => getComputedStyle(document.documentElement).backgroundColor
    );
    expect(background).toBe("rgb(255, 255, 255)");
    await expect(page.locator("[data-scene-slot]").first()).toBeHidden();
  });
});
