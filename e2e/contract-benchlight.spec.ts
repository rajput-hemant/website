import {
  expect,
  test,
  type Locator,
  type Page,
  type TestInfo,
} from "@playwright/test";

import { projects } from "@/content/fallback";
import { transitionName } from "@/lib/showcase/view-transition";

import { editionContract } from "./support/edition-contract";
import {
  editionFromTestInfo,
  gotoSettled,
  html,
  waitForNetworkIdleBounded,
} from "./support/site";

/*
 * Benchlight: the shared showcase contract, then the edition's own rooms.
 * The projects index is the wall (the shared ProjectList is its tags), a
 * project page is read with the transformer off or on, and the header is
 * a switchboard.
 */
editionContract("benchlight", { listSelector: "[data-project-list]" });

/** The first visible match: a few controls render a desktop and a phone copy. */
const visible = (locator: Locator) => locator.filter({ visible: true }).first();

const skipOthers = (testInfo: TestInfo) =>
  test.skip(editionFromTestInfo(testInfo) !== "benchlight", "Benchlight only");

/** Clicks until hydration has wired the control up and `done` holds. */
async function clickUntil(target: Locator, done: () => Promise<void>) {
  await expect(async () => {
    await target.click({ timeout: 2_000 });
    await done();
  }).toPass({ timeout: 15_000 });
}

/** The opacity the drawn sign's lit layer has for a hung sign. */
const litOf = (hang: Locator) =>
  hang
    .locator(".bn-hung-sign .bn-hot")
    .evaluate((el) => Number(getComputedStyle(el).opacity));

test.describe("Benchlight: the switchboard", () => {
  test.beforeEach(({}, testInfo) => skipOthers(testInfo));

  test("every page has a switch and only the current one is thrown", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const board = page.getByRole("navigation", { name: "Primary" });
    for (const name of [
      "Projects",
      "Experience",
      "Lab",
      "About",
      "Now",
      "Ask",
      "Resume",
    ]) {
      await expect(board.getByRole("link", { name })).toBeAttached();
    }
    await expect(board.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(
      board.getByRole("link", { name: "Experience" })
    ).toHaveAttribute("aria-current", "page");
    // A switch on the board, not a pill: nothing else's rules reach it.
    await expect(board.getByRole("link", { name: "Projects" })).toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)"
    );
  });
});

test.describe("Benchlight: the wall", () => {
  test.beforeEach(({}, testInfo) => skipOthers(testInfo));

  test("hangs a sign and a tag for every project, unlit but the one in the light", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const wall = page.locator("[data-bn-wall]");
    await expect(wall.locator("li[data-project]")).toHaveCount(projects.length);
    await expect(wall.locator(".bn-hung")).toHaveCount(projects.length);
    await expect(
      page.getByRole("heading", { level: 1, name: "Projects" })
    ).toBeVisible();
    // A touch screen strikes its first sign on arrival; the rest hang dark.
    for (const hang of await wall
      .locator("li[data-project]:not([data-lit])")
      .all()) {
      expect(await litOf(hang)).toBe(0);
    }
  });

  test("the reader's light strikes the sign it falls on", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/projects");
    const hang = page.locator("[data-bn-wall] li[data-project]").nth(1);
    if (isMobile) {
      await hang.locator("a[data-project-link]").focus();
    } else {
      await hang.locator(".bn-tag-name").hover();
    }
    await expect.poll(() => litOf(hang)).toBe(1);
    // Its neighbours stay dark.
    expect(
      await litOf(page.locator("[data-bn-wall] li[data-project]").nth(3))
    ).toBe(0);
  });

  test("the torch stays under a still pointer while the page scrolls", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "a finger carries no torch");
    await gotoSettled(page, "/projects");
    const torch = page.locator("[data-bn-torch]");
    const centre = () =>
      torch.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [Math.round(r.x + r.width / 2), Math.round(r.y + r.height / 2)];
      });
    await page.mouse.move(700, 500);
    await page.mouse.move(720, 520, { steps: 4 });
    await expect.poll(centre).toEqual([720, 520]);
    await page.mouse.wheel(0, 400);
    await expect
      .poll(() => page.evaluate(() => Math.round(window.scrollY)))
      .toBeGreaterThan(200);
    await expect.poll(centre).toEqual([720, 520]);
  });

  test("a keyboard focus is a light too, and the tag is the link", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const first = projects[0];
    if (!first) throw new Error("no projects");
    const link = page.locator(
      `[data-bn-wall] a[href="/projects/${first.slug}"]`
    );
    await link.focus();
    const hang = page.locator(`li#project-${first.slug}`);
    await expect.poll(() => litOf(hang)).toBe(1);
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/projects/${first.slug}`);
  });

  test("a sign opened from the wall is lifted onto its bench", async ({
    page,
  }) => {
    // Records the view transition pseudo-elements once a navigation's
    // transition is ready to run.
    await page.addInitScript(() => {
      const seen: string[] = [];
      Object.assign(window, { __vt: seen });
      const start = document.startViewTransition?.bind(document);
      if (!start) return;
      document.startViewTransition = (arg?: Parameters<typeof start>[0]) => {
        const t = start(arg);
        t.ready
          .then(() => {
            for (const a of document.getAnimations()) {
              const effect = a.effect;
              if (effect instanceof KeyframeEffect && effect.pseudoElement) {
                seen.push(effect.pseudoElement);
              }
            }
          })
          .catch(() => undefined);
        return t;
      };
    });
    await gotoSettled(page, "/projects");
    const first = projects[0];
    if (!first) throw new Error("no projects");
    const link = page.locator(
      `[data-bn-wall] a[href="/projects/${first.slug}"]`
    );
    await link.focus();
    // The morph pairs only with a page already fetched: let the prefetch land.
    await waitForNetworkIdleBounded(page);
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/projects/${first.slug}`);
    const seen = () =>
      page.evaluate(() =>
        "__vt" in window && Array.isArray(window.__vt)
          ? window.__vt.map(String)
          : []
      );
    await expect
      .poll(async () => (await seen()).join(" "), { timeout: 10_000 })
      .toContain(
        `::view-transition-group(${transitionName("bn-sign", first.slug)})`
      );
    // It lands on the box the bench draws its sign in, inside the stage; the
    // stage draws only the signs the page can point at (its own and its
    // neighbours).
    const inside = await page.evaluate(() => {
      const box = document.querySelector(".bn-lift-box");
      const stage = box?.closest(".bn-stage");
      if (!box || !stage) return false;
      const b = box.getBoundingClientRect();
      const s = stage.getBoundingClientRect();
      return (
        b.width > s.width * 0.4 &&
        b.left >= s.left &&
        b.right <= s.right &&
        b.top >= s.top &&
        b.bottom <= s.bottom
      );
    });
    expect(inside).toBe(true);
    const drawn = await page.locator(".bn-stage .bn-poster-sign").count();
    expect(drawn).toBeGreaterThanOrEqual(2);
    expect(drawn).toBeLessThanOrEqual(3);
  });

  test("the pull chain lights every sign and puts them out again", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const wall = page.locator("[data-bn-wall]");
    const chain = page.getByRole("button", { name: /Light every sign/ });
    await expect(chain).toHaveAttribute("aria-pressed", "false");
    await clickUntil(chain, () =>
      expect(wall).toHaveAttribute("data-power", "on", { timeout: 2_000 })
    );
    await expect(chain).toHaveAttribute("aria-pressed", "true");
    const hangs = wall.locator("li[data-project]");
    await expect.poll(() => litOf(hangs.last()), { timeout: 8_000 }).toBe(1);
    await chain.click();
    await expect(wall).not.toHaveAttribute("data-power", "on");
    await page.mouse.move(2, 2);
    await page.evaluate(() => {
      const el = document.activeElement;
      if (el instanceof HTMLElement) el.blur();
    });
    await expect.poll(() => litOf(hangs.last())).toBe(0);
  });

  test("the work order folds away at the foot of the wall", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const summary = page.locator("summary", {
      hasText: "How a sign is specified",
    });
    const terms = page.locator(".bn-order-list dt");
    await expect(terms.first()).toBeHidden();
    await summary.click();
    await expect(terms.first()).toBeVisible();
  });
});

test.describe("Benchlight: a job, off and on", () => {
  test.beforeEach(({}, testInfo) => skipOthers(testInfo));

  const first = projects[0];
  const path = first ? `/projects/${first.slug}` : "/projects";
  const faceOff = (page: Page) =>
    page.getByRole("heading", { name: /The pattern, and how it was made/ });
  const faceOn = (page: Page) =>
    page.getByRole("heading", { name: /What it does, and what came of it/ });

  test("by day the transformer is off and the page reads as the pattern", async ({
    page,
  }) => {
    await gotoSettled(page, path);
    const transformer = page.getByRole("button", { name: "Transformer" });
    await expect(transformer).toHaveAttribute("aria-pressed", "false");
    await expect(faceOff(page)).toBeVisible();
    await expect(faceOn(page)).toBeHidden();
    await expect(page.getByText("Made with", { exact: true })).toBeVisible();

    await clickUntil(transformer, () =>
      expect(transformer).toHaveAttribute("aria-pressed", "true", {
        timeout: 2_000,
      })
    );
    await expect(faceOn(page)).toBeVisible();
    await expect(faceOff(page)).toBeHidden();
    // The bench's sign lights with it.
    await expect(page.locator(".bn-stage").first()).toHaveAttribute(
      "data-power",
      "on"
    );
    await expect(
      page.getByRole("link", { name: /See it live|Source on GitHub/ }).first()
    ).toBeVisible();
  });

  test("by night it starts on, and the first paint is already that reading", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoSettled(page, path);
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    await expect(faceOn(page)).toBeVisible();
    await expect(faceOff(page)).toBeHidden();
    await expect(
      page.getByRole("button", { name: "Transformer" })
    ).toHaveAttribute("aria-pressed", "true");
  });

  test("without scripts both readings are on the page", async ({
    browser,
  }, testInfo) => {
    const { storageState, baseURL } = testInfo.project.use;
    const context = await browser.newContext({
      javaScriptEnabled: false,
      ...(baseURL !== undefined ? { baseURL } : {}),
      ...(storageState !== undefined ? { storageState } : {}),
    });
    try {
      const page = await context.newPage();
      await page.goto(path);
      await expect(faceOff(page)).toBeVisible();
      await expect(faceOn(page)).toBeVisible();
    } finally {
      await context.close();
    }
  });
});

/**
 * Pointing at a card marks its sign on the bench (its drawing, its job
 * ticket and its line in the caption). That is the page's own state, not
 * the scene's, so it must stay right across client-side navigation.
 */
test.describe("Benchlight: the bench", () => {
  test.beforeEach(({}, testInfo) => skipOthers(testInfo));

  const marked = (page: Page) => page.locator(".bn-mark[data-hover]");
  const cardName = async (card: Locator) =>
    (await card.locator(".bn-card-name").innerText())
      .replace(/^Sign \w+:\s*/, "")
      .trim();
  // A phone's home bench opens on its own sign (`data-phone`).
  const focused = (page: Page) =>
    visible(page.locator(".bn-on-bench[data-focus], .bn-on-bench[data-phone]"));

  test("hover and focus stay right from home to a sign, the next, and home", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/");
    const home = (await focused(page).innerText()).split("\n")[0]?.trim() ?? "";
    expect(home.length).toBeGreaterThan(0);
    await expect(marked(page)).toHaveCount(0);

    const cards = page.locator(".bn-cards .bn-card-link");
    const second = cards.nth(1);
    const id = await second.getAttribute("data-scene-item");
    if (!id) throw new Error("a card without its sign");
    const name = await cardName(second);
    if (isMobile) {
      await second.focus();
    } else {
      await second.hover();
    }
    const own = await page.locator(`.bn-mark[data-scene-item="${id}"]`).count();
    expect(own).toBeGreaterThan(0);
    await expect(
      page.locator(`.bn-mark[data-hover][data-scene-item="${id}"]`)
    ).toHaveCount(own);
    await expect(marked(page)).toHaveCount(own);
    await expect(
      visible(page.locator(`.bn-on-bench[data-scene-item="${id}"]`))
    ).toContainText(name);

    await second.click();
    await page.waitForURL(/\/projects\/[^/]+$/);
    await expect(marked(page)).toHaveCount(0);
    await expect(focused(page)).toContainText(name);

    const next = page
      .getByRole("navigation", { name: "Neighbouring signs" })
      .getByRole("link", { name: /→/ });
    const nextName = (await next.locator(".bn-card-name").innerText()).trim();
    const before = page.url();
    await next.click();
    await page.waitForURL((url) => url.href !== before);
    await expect(focused(page)).toContainText(nextName);
    await page.mouse.move(2, 2);
    await page.evaluate(() => {
      const el = document.activeElement;
      if (el instanceof HTMLElement) el.blur();
    });
    await expect(marked(page)).toHaveCount(0);

    await visible(page.locator('header a[href="/"]')).click();
    await page.waitForURL((url) => new URL(url).pathname === "/");
    await expect(marked(page)).toHaveCount(0);
    await expect(focused(page)).toContainText(home);
    await expect(
      page.locator(".bn-on-bench").filter({ visible: true })
    ).toHaveCount(1);
  });

  test("the switch lights the drawn sign and goes back to auto on leaving", async ({
    page,
  }) => {
    await gotoSettled(page, "/");
    const stage = page.locator(".bn-stage").first();
    const button = visible(
      page.getByRole("button", { name: "Light the sign" })
    );
    // By day the page's sign is cold: the switch lights it.
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await clickUntil(button, () =>
      expect(button).toHaveAttribute("aria-pressed", "true", {
        timeout: 2_000,
      })
    );
    await expect(stage).toHaveAttribute("data-power", "on");
    const first = projects[0];
    if (!first) throw new Error("no projects");
    await visible(
      page.locator(`.bn-cards a[href="/projects/${first.slug}"]`)
    ).click();
    await page.waitForURL(`**/projects/${first.slug}`);
    await expect(page.locator(".bn-stage").first()).toHaveAttribute(
      "data-power",
      "auto"
    );
  });

  test("with motion off the lamp is not offered, and the drawn bench is still the switch", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    await expect(html(page)).toHaveAttribute("data-motion", "off");
    await expect(page.locator(".bn-lamp-hint").first()).toBeHidden();
    await expect(page.locator(".bn-live-hint").first()).toBeVisible();
    await expect(
      page.locator("[data-scene-poster] .bn-poster-sign[data-focus]")
    ).toBeAttached();
    await expect(page.locator("canvas")).toHaveCount(0);
    const stage = page.locator(".bn-stage").first();
    await clickUntil(stage, () =>
      expect(stage).toHaveAttribute("data-power", "on", { timeout: 2_000 })
    );
    await stage.click();
    await expect(stage).toHaveAttribute("data-power", "off");
  });
});

test.describe("Benchlight: the other rooms", () => {
  test.beforeEach(({}, testInfo) => skipOthers(testInfo));

  test("the 404 is the wall's bare hooks", async ({ page }) => {
    const response = await page.goto("/no-such-sign");
    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { level: 1, name: "Nothing hangs here" })
    ).toBeVisible();
    await expect(page.locator("[data-bn-wall]")).toBeAttached();
  });

  test("about is a job ticket with a stub", async ({ page }) => {
    await gotoSettled(page, "/about");
    await expect(page.locator(".bn-job-ticket")).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Stub: send the next job to" })
    ).toBeVisible();
  });

  test("about bends the bender's name: fed whole, it strikes", async ({
    page,
  }) => {
    await gotoSettled(page, "/about");
    const stage = page.locator(".bn-stage[data-bend]");
    const feed = page.getByRole("slider", { name: /Bend the name/ });
    await expect(feed).toHaveValue("42");
    await expect(stage).not.toHaveAttribute("data-done", "");
    await expect(async () => {
      await feed.focus();
      await page.keyboard.press("End");
      await expect(feed).toHaveValue("100", { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await expect(stage).toHaveAttribute("data-done", "");
    await expect(stage).toHaveAttribute("data-power", "on");
    await expect(feed).toHaveAttribute("aria-valuetext", /lit/);
    await page.keyboard.press("Home");
    await expect(stage).not.toHaveAttribute("data-done", "");
  });

  test("experience is a rack of time cards, one per role", async ({ page }) => {
    await gotoSettled(page, "/work");
    const cards = page.locator(".bn-rack > li.bn-timecard");
    expect(await cards.count()).toBeGreaterThan(0);
    await expect(cards.first().locator(".bn-stamp").first()).toBeVisible();
  });

  test("the time clock pulls up the cards on the clock in the month punched", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const clock = page.getByRole("slider", { name: "Punch the clock" });
    const on = page.locator(".bn-rack > li[data-on]");
    // It opens on today: the roles still running are up.
    await expect(on.first()).toBeAttached();
    // Its first month: the first card punched in, alone on the clock.
    await expect(async () => {
      await clock.focus();
      await page.keyboard.press("Home");
      await expect(on).toHaveCount(1, { timeout: 1_000 });
    }).toPass({ timeout: 15_000 });
    await expect(page.locator(".bn-clock-read")).toContainText(
      "on the clock at"
    );
  });

  test("a click on the time clock's tape sets the month under it", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const clock = page.getByRole("slider", { name: "Punch the clock" });
    const tape = page.locator(".bn-tape");
    const box = await tape.boundingBox();
    if (!box) throw new Error("no tape");
    const min = Number(await clock.getAttribute("min"));
    const max = Number(await clock.getAttribute("max"));
    const y = box.y + box.height / 2;
    // A tap on a touch screen, a click with a mouse: the same place.
    const tapAt = async (k: number) => {
      const x = box.x + box.width * k;
      if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.click(x, y);
    };
    await tapAt(0.04);
    await expect
      .poll(async () => Number(await clock.inputValue()))
      .toBeLessThan(min + (max - min) * 0.2);
    await tapAt(0.96);
    await expect
      .poll(async () => Number(await clock.inputValue()))
      .toBeGreaterThan(min + (max - min) * 0.8);
  });

  test("now is a letter board and a day book", async ({ page }) => {
    await gotoSettled(page, "/now");
    await expect(page.getByRole("heading", { name: "In hand" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "The day book" })
    ).toBeVisible();
  });

  test("the day book's thumb index keeps one kind of entry", async ({
    page,
  }) => {
    await gotoSettled(page, "/now");
    const index = page.getByRole("group", { name: "Show in the day book" });
    const work = index.getByRole("button", { name: /^Work/ });
    const rows = page.locator(".bn-daybook-row");
    const all = await rows.count();
    await clickUntil(work, () =>
      expect(work).toHaveAttribute("aria-pressed", "true", { timeout: 2_000 })
    );
    const shown = rows.filter({ visible: true });
    expect(await shown.count()).toBeLessThan(all);
    for (const kind of await shown.evaluateAll((els) =>
      els.map((el) => el.getAttribute("data-kind"))
    ))
      expect(kind).toBe("work");
    await work.click();
    await expect(rows.filter({ visible: true })).toHaveCount(all);
  });

  test("on a touch screen the wall's first sign is lit on arrival", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "Touch screens only");
    await gotoSettled(page, "/projects");
    await expect(page.locator("[data-bn-wall] li[data-lit]")).toHaveCount(1);
  });

  test("the resume never prints a local address", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator(".bn-cv")).toBeVisible();
    await expect(page.locator(".bn-cv")).not.toContainText("localhost");
  });
});

test.describe("Benchlight: paper, hosts and hints", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "benchlight",
      "Benchlight only"
    );
  });

  test("the resume never shows a local host", async ({ page }) => {
    await gotoSettled(page, "/resume");
    await expect(page.locator("body")).not.toContainText("localhost");
  });

  test("the resume prints on one A4 sheet at a reading size", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "one print check is enough");
    await gotoSettled(page, "/resume");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator("a[href='#main']").first()).toBeHidden();
    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    const pages = pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? [];
    expect(pages).toHaveLength(1);
    // Readable on paper: nothing under 8pt, the body (the size most of the
    // text is set in) between 9 and 10pt.
    const sizes = await page.locator(".bn-cv").evaluate((sheet) => {
      const px: number[] = [];
      const chars = new Map<number, number>();
      const walker = document.createTreeWalker(sheet, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        const el = node.parentElement;
        if (!el || !node.textContent?.trim()) continue;
        if (el.getClientRects().length === 0) continue;
        const size = parseFloat(getComputedStyle(el).fontSize);
        px.push(size);
        const length = node.textContent.trim().length;
        chars.set(size, (chars.get(size) ?? 0) + length);
      }
      const [body] = [...chars].sort((a, b) => b[1] - a[1])[0] ?? [0];
      return { min: Math.min(...px), body };
    });
    expect(sizes.min).toBeGreaterThanOrEqual(10.66);
    expect(sizes.body).toBeGreaterThanOrEqual(12);
    expect(sizes.body).toBeLessThanOrEqual(13.34);
  });

  test("an internal link opens no preview card", async ({ page, hasTouch }) => {
    test.skip(hasTouch, "fine pointer only");
    await gotoSettled(page, "/lab");
    const link = page.locator("main a[href^='/']").first();
    await link.hover();
    await page.waitForTimeout(900);
    await expect(page.locator("[data-link-preview]")).toHaveCount(0);
  });

  test("a touch phone shows the search but no key hints", async ({
    page,
    hasTouch,
  }) => {
    test.skip(!hasTouch, "coarse pointer only");
    await gotoSettled(page, "/");
    const header = page.locator("header").first();
    await expect(header.getByRole("button", { name: "Search" })).toBeVisible();
    const hints = await header.evaluate((el) =>
      Array.from(el.querySelectorAll("*"))
        .filter((node) => node.getClientRects().length > 0)
        .some((node) =>
          Array.from(node.childNodes).some(
            (child) =>
              child.nodeType === Node.TEXT_NODE &&
              /⌘|Ctrl/.test(child.textContent ?? "")
          )
        )
    );
    expect(hints).toBe(false);
  });
});

/** Round two: the drawn bench, small targets and the board. */
test.describe("Benchlight: drawn as it is bent", () => {
  test.beforeEach(({}, testInfo) => skipOthers(testInfo));

  test("the drawn bench keeps its paint over a lit sign, and its glass clear when cold", async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    const stage = page.locator(".bn-stage").first();
    const paints = (layer: string) =>
      stage.locator(`.bn-sign ${layer} use.bn-paint`);
    // Both readings draw the black paint where the tube runs behind.
    const cold = await paints(".bn-cold").count();
    const hot = await paints(".bn-hot").count();
    expect(cold).toBeGreaterThan(0);
    expect(hot).toBe(cold);
    // Cold glass shows the paper through its middle, not a grey core.
    await expect(
      stage.locator(".bn-cold use.bn-glass-through").first()
    ).toBeAttached();
  });

  test("a press let go off the stage throws nothing", async ({
    page,
    hasTouch,
  }) => {
    test.skip(hasTouch, "a mouse press");
    await gotoSettled(page, "/");
    const stage = page.locator(".bn-stage").first();
    await stage.scrollIntoViewIfNeeded();
    const box = await stage.boundingBox();
    if (!box) throw new Error("no stage");
    const before = await stage.getAttribute("data-power");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 60, {
      steps: 4,
    });
    await page.mouse.up();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, {
      steps: 4,
    });
    await page.waitForTimeout(300);
    expect(await stage.getAttribute("data-power")).toBe(before);
    expect(await stage.evaluate((el) => getComputedStyle(el).userSelect)).toBe(
      "none"
    );
  });

  test("the footer's short links are a fingertip wide", async ({ page }) => {
    await gotoSettled(page, "/");
    const links = page.locator('footer nav[aria-label="More pages"] a');
    const n = await links.count();
    expect(n).toBeGreaterThan(2);
    for (let i = 0; i < n; i++) {
      const box = await links.nth(i).boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test("the day book's years are a fingertip wide", async ({ page }) => {
    await gotoSettled(page, "/now");
    const years = page.locator('nav[aria-label="Years"] a');
    const n = await years.count();
    for (let i = 0; i < n; i++) {
      const box = await years.nth(i).boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    }
  });

  test("the pegboard is cut to the pieces on it", async ({ page }) => {
    await gotoSettled(page, "/lab");
    const board = page.locator(".bn-pegboard");
    const pieces = await board.locator(".bn-piece").count();
    test.skip(pieces > 1, "sized for a single piece");
    const boardBox = await board.boundingBox();
    const pieceBox = await board.locator(".bn-piece").first().boundingBox();
    if (!boardBox || !pieceBox) throw new Error("no board");
    // The board's margin round one piece, not a room's width of pegs.
    expect(boardBox.width - pieceBox.width).toBeLessThan(160);
  });
});

test.describe("Benchlight: the rack and the test panel", () => {
  test.beforeEach(({}, testInfo) => skipOthers(testInfo));

  test("the glass rack lights a stick in the colours of the signs it went into", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const rack = page.locator("[data-glass-rack]");
    const tag = rack.locator(".bn-rack-tag");
    const pulled = rack.getByRole("radio", { checked: true });
    await expect(pulled).toHaveCount(1);
    const first = (await pulled.getAttribute("value")) ?? "";

    // Each stick's count is the signs its tag names and the colours it lights.
    const sticks = rack.getByRole("radio");
    const total = await sticks.count();
    // No choice moves the rack: under 64rem the tag above it keeps its height.
    const rackTop = () =>
      rack
        .locator(".bn-stock")
        .evaluate((el) => el.getBoundingClientRect().top + window.scrollY);
    const top = await rackTop();
    for (const i of [0, Math.floor(total / 2), total - 1]) {
      const label = rack.locator(".bn-stick").nth(i);
      await label.evaluate((el) => el.scrollIntoView({ block: "center" }));
      await label.click();
      await expect(sticks.nth(i)).toBeChecked();
      await expect(label).toHaveAttribute("data-on", "");
      const n = Number(
        (await label.locator(".bn-stick-count").textContent())?.match(
          /\d+/
        )?.[0]
      );
      await expect(tag.getByRole("link")).toHaveCount(n);
      await expect(label.locator(".bn-tube-seg")).toHaveCount(n);
      // Capped at both ends, painted out between one sign's length and the next.
      await expect(label.locator(".bn-tube-cap")).toHaveCount(2);
      await expect(label.locator(".bn-tube-paint")).toHaveCount(n - 1);
      // No stick on the rack is of no length: those skills are uncut stock.
      expect(n).toBeGreaterThan(0);
      expect(await rackTop()).toBe(top);
    }
    // And the tag's one row of signs never widens the rack past the page.
    const right = await rack
      .locator(".bn-stock")
      .evaluate((el) => el.getBoundingClientRect().right);
    expect(right).toBeLessThanOrEqual(
      await page.evaluate(() => document.documentElement.clientWidth)
    );

    // Arrows move between sticks, as radios do. (Centred first: on a phone
    // the tag is stuck over the top of the window.)
    const firstStick = rack.locator(".bn-stick").first();
    await firstStick.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await firstStick.click();
    await expect(sticks.nth(0)).toBeChecked();
    await sticks.nth(0).focus();
    await page.keyboard.press("ArrowDown");
    await expect(sticks.nth(1)).toBeChecked();
    expect(first).not.toBe("");

    // A circuit lights every stick that went into a sign of its gas, and
    // only its gas's lengths; thrown again, it is off.
    const circuit = rack.locator(".bn-gas").first();
    const gas = (await circuit.getAttribute("data-gas")) ?? "";
    await circuit.click();
    await expect(circuit).toHaveAttribute("aria-pressed", "true");
    const lit = await rack
      .locator(`.bn-stick:not([data-on]) .bn-tube-seg[data-gas="${gas}"]`)
      .evaluateAll(
        (els) =>
          els.filter((el) => getComputedStyle(el).visibility === "visible")
            .length
      );
    const all = await rack
      .locator(`.bn-stick:not([data-on]) .bn-tube-seg[data-gas="${gas}"]`)
      .count();
    expect(lit).toBe(all);
    const others = await rack
      .locator(`.bn-stick:not([data-on]) .bn-tube-seg:not([data-gas="${gas}"])`)
      .evaluateAll(
        (els) =>
          els.filter((el) => getComputedStyle(el).visibility === "visible")
            .length
      );
    expect(others).toBe(0);
    await expect(rack.locator(".bn-gas-line")).toContainText("circuit:");
    // Under the pointer the lit circuit keeps its gas's glow.
    await circuit.hover();
    expect(
      await circuit.evaluate((el) => getComputedStyle(el).boxShadow)
    ).toContain("inset, rgb");
    await circuit.click();
    await expect(circuit).toHaveAttribute("aria-pressed", "false");

    // The skills no sign lists are named, not racked as zeros, in a bin on
    // the rack's second arm.
    await expect(rack.locator("[data-uncut]")).toContainText(
      "used outside these signs"
    );
    await expect(
      rack.locator(".bn-rack-col").last().locator("[data-uncut]")
    ).toHaveCount(1);

    await page.emulateMedia({ media: "print" });
    await expect(rack).toBeHidden();
  });

  test("by night a letter on the order pad's paper can be read", async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await gotoSettled(page, "/ask");
    await expect(html(page)).toHaveAttribute("data-theme", "dark");
    const pad = page.getByRole("textbox", { name: "Ask a question" });
    await pad.click();
    await pad.pressSequentially("Read me");
    const contrast = await pad.evaluate((el) => {
      const light = (css: string) => {
        const [r = 0, g = 0, b = 0] = (css.match(/[\d.]+/g) ?? []).map((v) => {
          const c = Number(v) / 255;
          return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      let node: Element | null = el;
      let paper = "rgba(0, 0, 0, 0)";
      while (node && paper === "rgba(0, 0, 0, 0)") {
        paper = getComputedStyle(node).backgroundColor;
        node = node.parentElement;
      }
      const [lo = 0, hi = 0] = [
        light(getComputedStyle(el).color),
        light(paper),
      ].sort((x, y) => x - y);
      return (hi + 0.05) / (lo + 0.05);
    });
    expect(contrast).toBeGreaterThan(7);
  });

  test("the test panel reads the letter on the pad, and proves its lamps", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    const panel = page.locator("[data-test-panel]");
    const load = panel.locator("[data-load]");
    await expect(load).toHaveAttribute("data-load", "empty");
    const pad = page.getByRole("textbox", { name: "Ask a question" });
    await pad.click();
    await pad.pressSequentially("Hi");
    await expect(load).toHaveAttribute("data-load", "short");
    // The panel says what the pad's count does not: how far there is to go.
    await expect(load).toContainText(/\d+ more characters? to send/);
    await expect(panel.locator(".bn-meter-lamp").first()).toHaveAttribute(
      "data-lamp",
      "amber"
    );
    await pad.pressSequentially(" there, a question");
    await expect(load).toHaveAttribute("data-load", "ready");
    await expect(panel.locator(".bn-meter-lamp").first()).toHaveAttribute(
      "data-lamp",
      "on"
    );
    // The needle stands where the reading puts it.
    const angle = await panel
      .locator(".bn-needle")
      .first()
      .evaluate((el) => getComputedStyle(el).getPropertyValue("--bn-a"));
    expect(Number.parseFloat(angle)).toBeGreaterThan(-50);

    // The load scale is logarithmic: a short question already moves it.
    // (20 characters: about -38 degrees, where a linear scale would sit at -48.)
    expect(Number.parseFloat(angle)).toBeGreaterThan(-40);

    // Send throws the line; a letter held to be read by hand holds it amber.
    // The answer waits a beat, so the throw can be seen.
    await page.route("**/api/ask", async (route) => {
      if (route.request().method() !== "POST") return route.fallback();
      await new Promise((done) => setTimeout(done, 1200));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, slug: "abcd1234", status: "pending" }),
      });
    });
    const line = panel.locator("[data-line]");
    await expect(line).toHaveAttribute("data-line", "off");
    // Under 64rem the panel is out of view: the pad's own meter swings.
    const phone = (page.viewportSize()?.width ?? 1440) < 1024;
    const start = page.locator("#start");
    // The pad folds when the answer lands; nothing under it moves.
    const foot = start.locator("p.label", { hasText: "read by hand" });
    const footY = () =>
      foot.evaluate((el) =>
        Math.round(el.getBoundingClientRect().top + scrollY)
      );
    const before = await footY();
    await start.getByRole("button", { name: /^Send/ }).click();
    if (phone) {
      const thrown = start.locator('.bn-pad-gauge[data-job="line"]');
      await expect(thrown).toBeInViewport();
      await expect(thrown.locator(".bn-pad-lamp")).toHaveAttribute(
        "data-lamp",
        "on"
      );
    }
    await expect(line).toHaveAttribute("data-line", "held", { timeout: 15000 });
    expect(await footY()).toBe(before);
    await expect(
      panel.locator('.bn-meter[data-state="held"] .bn-meter-lamp')
    ).toHaveAttribute("data-lamp", "amber");
    const held = start.locator(".bn-pad-line");
    if (phone) {
      // The pad folds; its meter comes up under it, holding amber.
      await expect(held).toBeInViewport();
      await expect(held).toContainText("Line held");
      await expect(held.locator(".bn-pad-lamp")).toHaveAttribute(
        "data-lamp",
        "amber"
      );
    } else {
      await expect(held).toBeHidden();
    }
    // A new letter begun puts the line back to off.
    await pad.pressSequentially("Again");
    await expect(line).toHaveAttribute("data-line", "off");

    await panel.getByRole("button", { name: "Test the lamps" }).click();
    await expect(panel.locator(".bn-needle[data-test]")).toHaveCount(2);

    // Settled, the panel runs nothing.
    await page.waitForTimeout(1600);
    const frames = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let n = 0;
          const raf = window.requestAnimationFrame.bind(window);
          window.requestAnimationFrame = (cb) => {
            n += 1;
            return raf(cb);
          };
          setTimeout(() => resolve(n), 1500);
        })
    );
    expect(frames).toBe(0);

    await page.emulateMedia({ media: "print" });
    await expect(panel).toBeHidden();
  });
});
