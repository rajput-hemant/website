import { expect, test, type Locator, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";

import {
  editionFromTestInfo,
  gotoSettled,
  html,
  prefsKeyFor,
  publicPaths,
  storedPrefs,
  type EditionId,
} from "./support/site";

/**
 * The shared shell every newer edition carries (Minimal and Drawing Set have
 * their own, deeper specs): every route renders, ⌘K opens and navigates,
 * Customize opens and sets the theme, the header's theme control flips it and
 * the choice survives a reload, and unknown URLs render the edition's 404.
 * Axe runs over the same routes from `a11y.spec.ts`.
 */
type ThemeControl =
  | {
      /** A header button, named for where it takes you from each theme. */
      role: "button" | "switch";
      fromLight: string;
      fromDark: string;
      /** False when phones drop it from the header and keep the theme in Customize. */
      phone: boolean;
    }
  /** No header control: the theme lives only in Customize. */
  | null;

type EditionShape = {
  /** Customize's theme radio group label and its dark option, or null when the edition has no Customize panel. */
  customize: { group: string; dark: string } | null;
  theme: ThemeControl;
};

const shapes: Partial<Record<EditionId, EditionShape>> = {
  surface: {
    customize: null,
    theme: {
      role: "switch",
      fromLight: "Black edition (dark theme)",
      fromDark: "Black edition (dark theme)",
      phone: true,
    },
  },
  timetable: { customize: { group: "Theme", dark: "Night" }, theme: null },
  survey: {
    customize: { group: "Theme", dark: "Night chart" },
    theme: {
      role: "button",
      fromLight: "Night chart",
      fromDark: "Day sheet",
      phone: true,
    },
  },
  press: {
    customize: { group: "Proof", dark: "Plate" },
    theme: {
      role: "button",
      fromLight: "Plate view",
      fromDark: "Plate view",
      phone: false,
    },
  },
  darkroom: {
    customize: { group: "Light", dark: "Safelight" },
    theme: {
      role: "button",
      fromLight: "Switch to the safelight",
      fromDark: "Switch to the light table",
      phone: false,
    },
  },
  jacquard: {
    customize: { group: "Loom", dark: "Night" },
    theme: {
      role: "button",
      fromLight: "Switch to the night loom",
      fromDark: "Switch to the day loom",
      phone: false,
    },
  },
  maquette: {
    customize: { group: "Light", dark: "Night" },
    theme: {
      role: "button",
      fromLight: "Switch to night, one spotlight",
      fromDark: "Switch to daylight",
      phone: true,
    },
  },
  mission: {
    customize: { group: "Theme", dark: "Orbit" },
    theme: {
      role: "button",
      fromLight: "Switch to orbit, dark",
      fromDark: "Switch to paper, light",
      phone: false,
    },
  },
  calibre: {
    customize: { group: "Light", dark: "Caseback" },
    theme: {
      role: "button",
      fromLight: "Show the caseback (dark theme)",
      fromDark: "Show the dial (light theme)",
      phone: false,
    },
  },
  benchlight: {
    customize: { group: "Light", dark: "Night" },
    theme: {
      role: "button",
      fromLight: "Night (dark theme)",
      fromDark: "Day (light theme)",
      phone: true,
    },
  },
};

function shapeFor(edition: EditionId): EditionShape {
  const shape = shapes[edition];
  if (!shape) throw new Error(`no edition shape for ${edition}`);
  return shape;
}

const routes: readonly string[] = [
  ...publicPaths,
  "/owner",
  ...projects.map((project) => `/projects/${project.slug}`),
];

/** The first visible match: headers render a desktop and a phone copy of some controls. */
const visible = (locator: Locator) => locator.filter({ visible: true }).first();

/**
 * Clicks until hydration has wired the control up and `done` holds. A click
 * that landed renames most toggles, so it only clicks again while the target
 * is still there, and `done` gets long enough that a slow theme swap is not
 * mistaken for a dead click.
 */
async function clickUntil(target: Locator, done: () => Promise<void>) {
  await expect(async () => {
    if (await target.isVisible()) await target.click({ timeout: 2_000 });
    await done();
  }).toPass({ timeout: 15_000 });
}

/** Clicks `trigger` until hydration has wired it up and `panel` shows; never clicks an open panel shut. */
async function openWith(trigger: Locator, panel: Locator) {
  await expect(async () => {
    if (!(await panel.isVisible())) await trigger.click({ timeout: 2_000 });
    await expect(panel).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 10_000 });
}

/** Presses Control+K until hydration has wired the shortcut up; never toggles an open menu shut. */
async function openCommandMenu(page: Page) {
  const dialog = page.getByRole("dialog");
  await expect(async () => {
    if (!(await dialog.isVisible())) await page.keyboard.press("Control+k");
    await expect(dialog).toBeVisible({ timeout: 2_000 });
  }).toPass({ timeout: 10_000 });
}

/**
 * Opens `panel` from `trigger`, then presses the trigger again with the mouse.
 * A modal hides the trigger from the accessibility tree, so its box is read
 * first and it is pressed by where it sits, as a visitor would. The panel must
 * close and stay closed.
 */
async function openThenToggleShut(
  page: Page,
  trigger: Locator,
  panel: Locator
) {
  const box = await trigger.boundingBox();
  if (!box) throw new Error("the trigger has no box to press");
  await openWith(trigger, panel);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, {
    delay: 60,
  });
  await expect(panel).toBeHidden();
  // A press that closed on pointerdown must not reopen on click.
  await page.waitForTimeout(400);
  await expect(panel).toBeHidden();
}

async function expectTheme(
  page: Page,
  theme: "light" | "dark",
  timeout?: number
) {
  await expect(html(page)).toHaveAttribute("data-theme", theme, {
    ...(timeout !== undefined && { timeout }),
  });
}

test.use({ colorScheme: "light" });

test.describe("every route", () => {
  for (const path of routes) {
    test(`${path} responds 200 with a single visible h1`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      const h1 = page.getByRole("heading", { level: 1 });
      await expect(h1).toHaveCount(1);
      await expect(h1).toBeVisible();
      await expect(page.getByRole("main")).toHaveCount(1);
    });
  }

  test("an unknown URL answers 404 with the edition's own page", async ({
    page,
  }) => {
    const response = await page.goto("/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("main")).toHaveCount(1);
    // The edition's shell, not the bare global fallback.
    await expect(page.locator('a[href="/"]').first()).toBeAttached();
  });
});

test.describe("⌘K command menu", () => {
  test.skip(({ isMobile }) => isMobile, "keyboard shortcuts; desktop only");

  test("Control+K opens it focused; Escape closes it", async ({ page }) => {
    await gotoSettled(page, "/");
    const dialog = page.getByRole("dialog");
    await expect(dialog).toHaveCount(0);
    await openCommandMenu(page);
    await expect(page.getByRole("combobox")).toBeFocused();
    await expect(page.getByRole("option").first()).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
  });

  test("typing filters and Enter navigates to the result", async ({ page }) => {
    await gotoSettled(page, "/");
    await openCommandMenu(page);
    await page.getByRole("option").first().waitFor();

    await page.getByRole("combobox").fill("lipi");
    await expect(page.getByRole("option").first()).toContainText("Lipi");
    await page.keyboard.press("Enter");

    await page.waitForURL(/\/projects[/#]lipi$/, { timeout: 10_000 });
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });

  test("the Search button opens it too", async ({ page }) => {
    await gotoSettled(page, "/");
    await openWith(
      visible(page.getByRole("button", { name: "Search", exact: true })),
      page.getByRole("dialog")
    );
    await expect(page.getByRole("combobox")).toBeFocused();
  });

  test("pressing the Search button again closes it", async ({ page }) => {
    await gotoSettled(page, "/");
    const search = visible(
      page.getByRole("button", { name: "Search", exact: true })
    );
    const dialog = page.getByRole("dialog");
    await openThenToggleShut(page, search, dialog);
    await expect(search).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("Customize", () => {
  test("it opens, sets the dark theme, and the choice is saved", async ({
    page,
  }, testInfo) => {
    const edition = editionFromTestInfo(testInfo);
    const { customize } = shapeFor(edition);
    test.skip(customize === null, "this edition has no Customize panel");
    if (customize === null) return;

    await gotoSettled(page, "/");
    await expectTheme(page, "light");
    const panel = page.getByRole("dialog", { name: "Customize" });
    await openWith(
      visible(page.getByRole("button", { name: "Customize", exact: true })),
      panel
    );

    const group = panel.getByRole("radiogroup", { name: customize.group });
    // The radios render sr-only inside their labels, so the click lands on
    // the label, as a pointer's would.
    await group.getByText(customize.dark, { exact: true }).click();
    await expect(
      group.getByRole("radio", { name: customize.dark })
    ).toBeChecked();
    await expectTheme(page, "dark");
    expect(await storedPrefs(page, prefsKeyFor(edition))).toMatchObject({
      theme: "dark",
    });

    await page.keyboard.press("Escape");
    await expect(panel).toBeHidden();
  });
});

test.describe("Customize trigger", () => {
  test("pressing the Customize button again closes it", async ({
    page,
  }, testInfo) => {
    const { customize } = shapeFor(editionFromTestInfo(testInfo));
    test.skip(customize === null, "this edition has no Customize panel");

    await gotoSettled(page, "/");
    const trigger = visible(
      page.getByRole("button", { name: "Customize", exact: true })
    );
    const panel = page.getByRole("dialog", { name: "Customize" });
    await openThenToggleShut(page, trigger, panel);
  });
});

test.describe("theme toggle", () => {
  test("it flips light to dark and back, and the choice survives a reload", async ({
    page,
    isMobile,
  }, testInfo) => {
    const edition = editionFromTestInfo(testInfo);
    const { theme } = shapeFor(edition);
    test.skip(theme === null, "the theme lives in Customize only");
    if (theme === null) return;
    test.skip(
      isMobile && !theme.phone,
      "on phones the header drops the toggle; Customize covers the theme"
    );

    const control = (name: string) =>
      visible(page.getByRole(theme.role, { name, exact: true }));

    await gotoSettled(page, "/");
    await expectTheme(page, "light");
    await clickUntil(control(theme.fromLight), () =>
      expectTheme(page, "dark", 5_000)
    );
    await expect(control(theme.fromDark)).toBeVisible();

    await page.reload();
    await expectTheme(page, "dark");
    expect(await storedPrefs(page, prefsKeyFor(edition))).toMatchObject({
      theme: "dark",
    });

    await clickUntil(control(theme.fromDark), () =>
      expectTheme(page, "light", 5_000)
    );
  });
});

/**
 * Benchlight's cards mark their sign on the bench (its drawing, its job
 * ticket and its line in the caption). That is the page's own state, not
 * the scene's, so it must stay right across client-side navigation.
 */
test.describe("Benchlight signs and the bench", () => {
  const marked = (page: Page) => page.locator(".bn-mark[data-hover]");
  const cardName = async (card: Locator) =>
    (await card.locator(".bn-card-name").innerText())
      .replace(/^Sign \w+:\s*/, "")
      .trim();
  const focused = (page: Page) =>
    visible(page.locator(".bn-on-bench[data-focus]"));

  test("hover and focus stay right from home to a sign, the next, and home", async ({
    page,
    isMobile,
  }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "benchlight",
      "Benchlight only"
    );
    await gotoSettled(page, "/");
    const home = (await focused(page).innerText()).split("\n")[0]?.trim() ?? "";
    expect(home.length).toBeGreaterThan(0);
    await expect(marked(page)).toHaveCount(0);

    await visible(page.locator('a[href="/projects"]')).click();
    await page.waitForURL(/\/projects$/);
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
  }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "benchlight",
      "Benchlight only"
    );
    await gotoSettled(page, "/");
    const stage = page.locator(".bn-stage").first();
    const button = visible(
      page.getByRole("button", { name: "Light the sign" })
    );
    // By day the page's sign is cold: the switch lights it.
    await expect(button).toHaveAttribute("aria-pressed", "false");
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(stage).toHaveAttribute("data-power", "on");
    await visible(page.locator('a[href="/projects"]')).click();
    await page.waitForURL(/\/projects$/);
    await expect(page.locator(".bn-stage").first()).toHaveAttribute(
      "data-power",
      "auto"
    );
  });

  test("the bench hint hides when motion is off, and the drawn bench remains", async ({
    page,
  }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "benchlight",
      "Benchlight only"
    );
    await page.emulateMedia({ reducedMotion: "reduce" });
    await gotoSettled(page, "/");
    await expect(html(page)).toHaveAttribute("data-motion", "off");
    await expect(page.locator(".bn-live-hint").first()).toBeHidden();
    await expect(
      visible(page.locator("[data-scene-poster] .bn-poster-sign[data-focus]"))
    ).toBeAttached();
  });
});
