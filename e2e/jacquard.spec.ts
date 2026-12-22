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
  }) => {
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

  test("each row header links to the project's page", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const first = page.locator("tbody tr[data-row]").first();
    const slug = await first.getAttribute("data-row");
    await expect(first.getByRole("link")).toHaveAttribute(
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
      .getByRole("link")
      .getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    const bands = page.locator("ol.bands > li");
    expect(await bands.count()).toBeGreaterThan(0);
    await expect(bands.first()).toContainText("Band 01");
    await expect(
      page.getByRole("navigation", { name: "Neighbouring cards" })
    ).toBeVisible();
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
  test("the small Ask tile keeps the inspect hint off the rod", async ({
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
    const hint = slot.locator("[data-inspect-hint]");
    // The hint only exists once the live cloth can be turned; when it does
    // on this small tile, it is not shown over the cloth.
    if ((await hint.count()) > 0) await expect(hint).toBeHidden();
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
