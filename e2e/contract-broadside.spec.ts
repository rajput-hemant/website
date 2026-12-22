import { expect, test } from "@playwright/test";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The sheet of type is the shared ProjectList itself: every line is a link
// in the tab order.
editionContract("broadside", { listSelector: "[data-project-list]" });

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
});
