import { expect, test } from "@playwright/test";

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

  test("the tracklist names each section and jumps to it", async ({ page }) => {
    const first = fallbackProjects[0];
    test.skip(!first, "no projects");
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    const tracks = page
      .getByRole("navigation", { name: "Tracks" })
      .getByRole("link");
    expect(await tracks.count()).toBeGreaterThan(0);
    const href = await tracks.last().getAttribute("href");
    expect(href).toMatch(/^#/);
    await tracks.last().click();
    await expect(page.locator(href ?? "#missing")).toBeInViewport();
  });

  test("the tonearm takes hold only when there is a track to move to", async ({
    page,
  }) => {
    const many = fallbackProjects.find((p) => projectSections(p).length > 1);
    const one = fallbackProjects.find((p) => projectSections(p).length === 1);
    if (many) {
      await gotoSettled(page, `/projects/${many.slug}`);
      await expect(
        page.locator("[data-needle-surface][data-armed]")
      ).toHaveCount(1);
      await expect(
        page.getByRole("slider", { name: "Needle on track" })
      ).toBeAttached();
    }
    if (one) {
      await gotoSettled(page, `/projects/${one.slug}`);
      await expect(page.locator("[data-needle-surface]")).toHaveCount(0);
      await expect(
        page.getByRole("slider", { name: "Needle on track" })
      ).toHaveCount(0);
    }
  });

  test("credits are facts, notes are text", async ({ page }) => {
    const first = fallbackProjects[0];
    await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
    await expect(page.getByRole("heading", { name: "Credits" })).toBeVisible();
    await expect(page.locator(".credits dl")).toBeVisible();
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
