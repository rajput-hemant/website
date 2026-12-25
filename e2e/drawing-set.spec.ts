import { nav, sheets } from "@/flavors/drawing-set/content";
import { expect, test } from "@playwright/test";

import {
  editionFromTestInfo,
  goTo,
  gotoSettled,
  html,
  prefsKeyFor,
} from "./support/site";

const DS_PREFS_KEY = prefsKeyFor("drawing-set");

test.beforeEach(({}, testInfo) => {
  test.skip(
    editionFromTestInfo(testInfo) !== "drawing-set",
    "Drawing Set-only UI"
  );
});

test.describe("sheet index", () => {
  test("the Primary nav links to its sheets and every sheet page renders", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const primary = page.getByRole("navigation", { name: "Primary" });
    for (const item of nav) {
      await expect(
        primary.getByRole("link", { name: item.label })
      ).toHaveAttribute("href", item.href);
    }
    for (const sheet of sheets) {
      const response = await page.goto(sheet.href);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    }
  });
});

test.describe("command menu", () => {
  test("`g` then `e` goes to /work", async ({ page }, testInfo) => {
    test.skip(
      testInfo.project.use.hasTouch === true,
      "keyboard shortcuts; desktop only"
    );
    await gotoSettled(page, "/");
    await goTo(page, "e", "/work");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("Customize", () => {
  test("the theme choice persists in hr.ds.prefs across a reload", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    await page.getByRole("button", { name: "Customize" }).click();
    // The radios render sr-only inside their labels, so a pointer click lands
    // on the label; arrow keys drive the group like a keyboard visitor would.
    const theme = page.getByRole("radiogroup", { name: "Theme" });
    await theme.getByRole("radio", { name: "Auto" }).focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(theme.getByRole("radio", { name: "Dark" })).toBeChecked();
    await expect(html(page)).toHaveAttribute("data-theme", "dark");

    const stored = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      DS_PREFS_KEY
    );
    expect(stored ?? "").toContain('"theme":"dark"');

    await page.reload();
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    const kept = await page.evaluate(
      (key) => window.localStorage.getItem(key),
      DS_PREFS_KEY
    );
    expect(kept ?? "").toContain('"theme":"dark"');
  });
});

test.describe("/now log", () => {
  test("every year has a #log-<year> anchor that opens its drawer", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const jump = page.getByRole("navigation", { name: "Jump to year" });
    const links = jump.getByRole("link");
    test.skip((await links.count()) < 2, "needs at least two log years");

    const firstHref = await links.first().getAttribute("href");
    expect(firstHref ?? "").toMatch(/^#log-\d{4}$/);
    const yearId = (firstHref ?? "").replace("#", "");

    for (let i = 0; i < (await links.count()); i += 1) {
      expect((await links.nth(i).getAttribute("href")) ?? "").toMatch(
        /^#log-\d{4}$/
      );
    }

    await links.first().click();
    await expect(page).toHaveURL(/#log-\d{4}$/);
    const targetOpen = await page.evaluate((id) => {
      const details = document.getElementById(id);
      return details instanceof HTMLDetailsElement && details.open;
    }, yearId);
    expect(targetOpen).toBe(true);
  });
});

test.describe("viewport", () => {
  test("the page has no horizontal overflow at 768px wide", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 768, height: 900 });
    await gotoSettled(page, "/");
    const overflow = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("plan chest and sheet set", () => {
  test("the drawing list and the project sheet give the same DWG number", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const items = page.locator("[data-project-list] [data-project]");
    const count = await items.count();
    expect(count).toBeGreaterThan(1);
    const last = items.nth(count - 1);
    const slug = await last.getAttribute("data-slug");
    const dwg = `DWG ${String(count).padStart(3, "0")}`;
    await gotoSettled(page, `/projects/${slug}`);
    await expect(page.getByText(new RegExp(`${dwg} ·`)).first()).toBeVisible();
  });

  test("a drawer opens from its label by keyboard and shows its sheets", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const drawers = page.locator("details.chest-drawer");
    expect(await drawers.count()).toBeGreaterThan(1);
    await expect(page.locator("details.chest-drawer[open]")).toHaveCount(1);
    const closed = page.locator("details.chest-drawer:not([open])").first();
    const status = await closed.getAttribute("data-drawer");
    await closed.locator("summary").focus();
    await page.keyboard.press("Enter");
    const opened = page.locator(
      `details.chest-drawer[data-drawer="${status}"]`
    );
    await expect(opened).toHaveJSProperty("open", true);
    // Exclusive: pulling one drawer pushes the others in.
    await expect(page.locator("details.chest-drawer[open]")).toHaveCount(1);
    await expect(opened.locator(".chest-sheet").first()).toBeVisible();
  });

  test("sheet tabs switch sheets by fragment and Redline shows the remarks", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const href = await page
      .locator("[data-project-list] a[data-project-link]")
      .first()
      .getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    const first = page.locator("#a-101");
    const last = page.locator("#a-301");
    await expect(first).toBeVisible();
    await expect(last).toBeHidden();
    // A tab swaps the sheet under the strip without moving the page.
    const strip = page.locator('[data-sheet-tab="a-301"]');
    const before = (await strip.boundingBox())?.y ?? 0;
    await strip.click();
    await expect(page).toHaveURL(/#a-301$/);
    await expect(last).toBeVisible();
    await expect(first).toBeHidden();
    await expect
      .poll(async () => Math.round((await strip.boundingBox())?.y ?? -1))
      .toBe(Math.round(before));

    await page.locator('[data-sheet-tab="a-101"]').click();
    const toggle = page.getByRole("button", { name: /redline/i });
    await expect(toggle).toHaveAttribute("aria-pressed", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".sheet-set[data-redline-on]")).toHaveCount(1);
    await expect(first.locator("[data-redline]").first()).toBeVisible();
    // On a generated elevation the redlines are drawn on the drawing.
    const layer = first.locator("[data-redline-layer]");
    if ((await layer.count()) > 0) {
      await expect(layer).toBeVisible();
      expect(await layer.locator("g").count()).toBeGreaterThan(1);
    }
  });

  test("print shows every sheet of the set", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const href = await page
      .locator("[data-project-list] a[data-project-link]")
      .first()
      .getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    await page.emulateMedia({ media: "print" });
    for (const id of ["#a-101", "#a-301"])
      await expect(page.locator(id)).toBeVisible();
  });

  test("the body holds the frame margin, so the streamed shell never drops it", async ({
    page,
  }) => {
    // The shell's 12px frame margin used to collapse through an empty body
    // after the first paint and move it (CLS about 0.008 on /work and /ask).
    await gotoSettled(page, "/work");
    await expect(page.locator("body")).toHaveCSS("display", "flow-root");
    const top = await page.evaluate(
      () => document.body.getBoundingClientRect().top + window.scrollY
    );
    expect(top).toBe(0);
  });

  test("print sets each sheet as a whiteprint page with its title block", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "print layout does not depend on the device");
    await gotoSettled(page, "/projects/infinitunes");
    await page.emulateMedia({ media: "print" });
    const panels = page.locator(".sheet-panel");
    const count = await panels.count();
    expect(count).toBeGreaterThan(1);
    for (let i = 0; i < count; i++) {
      const sheet = panels.nth(i);
      // Bordered, every sheet after the first on a new page.
      await expect(sheet).toHaveCSS("border-top-style", "solid");
      await expect(sheet).toHaveCSS("break-before", i === 0 ? "auto" : "page");
      await expect(sheet.locator(".sheet-title-block")).toBeVisible();
    }
    // No live chrome on paper: no zoom controls, no grey live viewport, and
    // the remarks sit in the notes instead of over them.
    await expect(page.locator("#a-101").getByText("1.0×")).toBeHidden();
    await expect(page.locator("#a-301 figure")).toBeHidden();
    await expect(page.locator("#a-101 .redline-note")).toHaveCSS(
      "position",
      "static"
    );
  });
});

test.describe("command menu focus", () => {
  test("Escape returns focus to where it was", async ({ page, isMobile }) => {
    test.skip(isMobile, "keyboard shortcut; desktop only");
    await gotoSettled(page, "/projects");
    const link = page
      .locator("[data-project-list] a[data-project-link]")
      .first();
    await link.focus();
    await page.keyboard.press("Control+k");
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(link).toBeFocused();
  });
});

test.describe("sheet index title strip", () => {
  test("lists every sheet and never covers the page", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the dock is the index below 768px");
    for (const path of ["/work", "/ask", "/now"]) {
      await gotoSettled(page, path);
      const index = page.locator("[data-sheet-index]");
      await expect(index).toBeVisible();
      await expect(index.getByRole("link")).toHaveCount(sheets.length);
      const strip = await index.boundingBox();
      const shell = await page.locator("main").boundingBox();
      expect(strip).not.toBeNull();
      expect(shell).not.toBeNull();
      if (strip && shell) {
        expect(shell.x + shell.width).toBeLessThanOrEqual(strip.x + 1);
      }
    }
    await expect(
      page.locator("[data-sheet-index]").getByRole("link", { name: /Now/ })
    ).toHaveAttribute("aria-current", "page");
  });
});

test.describe("index filter and 404", () => {
  test("a stack chip dims the drawings that do not use it", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const chips = page.getByRole("group", { name: "Filter by stack" });
    const first = chips.getByRole("radio").nth(1);
    const stack = await first.getAttribute("value");
    await first.check({ force: true });
    await expect(page.getByText(new RegExp(`use[s]? ${stack}`))).toBeVisible();
    const dimmed = page.locator("[data-project-list] [data-project][data-dim]");
    expect(await dimmed.count()).toBeGreaterThan(0);
    await chips.getByRole("radio", { name: "All" }).check({ force: true });
    await expect(dimmed).toHaveCount(0);
  });

  test("the 404 is an empty drawer with the sheet index", async ({ page }) => {
    const response = await page.goto("/no-such-sheet");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Sheet not found"
    );
    await expect(page.locator(".chest-drawer[data-open]")).toHaveCount(1);
    // The pulled front comes forward in perspective but stays the chest's width.
    const widths = await page.evaluate(() => {
      const carcass = document.querySelector(".chest-carcass");
      const front = document.querySelector(
        ".chest-drawer[data-open] > .chest-front"
      );
      return carcass && front
        ? [
            carcass.getBoundingClientRect().width,
            front.getBoundingClientRect().width,
          ]
        : [0, 1];
    });
    expect(widths[1]).toBeLessThanOrEqual((widths[0] ?? 0) + 1);
    await expect(
      page.getByRole("navigation", { name: "Sheet index" }).getByRole("link")
    ).toHaveCount(8);
  });

  test("the A-101 viewport zooms and resets", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const href = await page
      .locator("[data-project-list] a[data-project-link]")
      .first()
      .getAttribute("href");
    await gotoSettled(page, href ?? "/projects");
    const view = page.locator("#a-101");
    await view.getByRole("button", { name: "Zoom in" }).click();
    const content = view
      .getByRole("group", { name: /View A/ })
      .locator("> div");
    await expect(content).toHaveAttribute("style", /scale\(1\.25\)/);
    await view.getByRole("button", { name: "Reset view" }).click();
    await expect(content).toHaveAttribute("style", /scale\(1\)/);
    const ruleButton = view.getByRole("button", { name: "Rule" });
    await ruleButton.click();
    await expect(ruleButton).toHaveAttribute("aria-pressed", "true");
    const rule = view.locator("[data-scale-rule]");
    await expect(rule).toContainText(/1 div = \d+ (px|units)/);
    const before = await rule.getAttribute("style");
    await rule.focus();
    await page.keyboard.press("ArrowDown");
    await expect(rule).not.toHaveAttribute("style", before ?? "");
  });
});

test.describe("sheet morph", () => {
  test("following a drawing from the list morphs its sheet into VP-1", async ({
    page,
    isMobile,
  }) => {
    // React pairs shared elements only inside the viewport; on a phone the
    // chest is below the list, so the page crossfades instead.
    test.skip(isMobile, "the chest is off screen beside a phone's list");
    await gotoSettled(page, "/projects");
    const link = page
      .locator("[data-project-list] a[data-project-link]")
      .first();
    const href = (await link.getAttribute("href")) ?? "";
    const slug = href.split("/").pop() ?? "";
    await page.evaluate(() => {
      const start = document.startViewTransition?.bind(document);
      if (!start) return;
      document.startViewTransition = (update) => {
        const vt = start(update);
        void vt.ready.then(() => {
          document.documentElement.dataset.vtGroups = document
            .getAnimations()
            .map((a) =>
              a.effect instanceof KeyframeEffect ? a.effect.pseudoElement : ""
            )
            .join(" ");
        });
        return vt;
      };
    });
    await link.click();
    await page.waitForURL(`**${href}`);
    await expect(page.locator("html")).toHaveAttribute(
      "data-vt-groups",
      new RegExp(`view-transition-group\\(sheet-${slug}\\)`)
    );
  });
});

test.describe("round four sheets", () => {
  test("the phone dock's Set key opens all eight sheets", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the dock is the index below 768px");
    await gotoSettled(page, "/now");
    const dock = page.locator("[data-site-dock]");
    const set = dock.getByRole("button", { name: /Set/ });
    await expect(set).toHaveAttribute("aria-current", "page");
    await set.click();
    await expect(set).toHaveAttribute("aria-expanded", "true");
    await expect(dock.getByRole("list").first().getByRole("link")).toHaveCount(
      sheets.length
    );
    await page.keyboard.press("Escape");
    await expect(set).toHaveAttribute("aria-expanded", "false");
  });

  test("Experience draws every role as a member linked to its notes", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const members = page.locator(".roles-elevation a.roles-bar");
    const roles = page.locator("#roles > li");
    await expect(members).toHaveCount(await roles.count());
    const href = await members.first().getAttribute("href");
    expect(href).toMatch(/^#/);
    await expect(page.locator(href ?? "#missing")).toHaveCount(1);
  });

  test("About's finish schedule ticks skills against the drawings", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const ticks = page.locator(".finish-schedule .tick");
    expect(await ticks.count()).toBeGreaterThan(0);
  });

  test("the project's drawing names its archetype", async ({ page }) => {
    await gotoSettled(page, "/projects");
    const kinds = await page
      .locator(".chest-sheet [data-elevation]")
      .evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("data-elevation"))
      );
    expect(new Set(kinds).size).toBeGreaterThanOrEqual(5);
  });
});
