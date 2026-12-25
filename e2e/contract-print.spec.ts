import { expect, test, type Page } from "@playwright/test";

import { projects } from "@/content/fallback";
import { blockText, projectSections } from "@/lib/data/sections";

import {
  editionFromTestInfo,
  gotoSettled,
  prefsKeyFor,
  waitForAnimationsSettled,
} from "./support/site";

/** 8pt in CSS pixels, less a rounding hair. */
const MIN_PX = 10.66;

test.beforeEach(({ isMobile }, testInfo) => {
  test.skip(
    editionFromTestInfo(testInfo) === "minimal",
    "Minimal has its own print spec"
  );
  test.skip(isMobile, "print layout does not depend on the device");
});

const themes: ("light" | "dark")[] = ["light", "dark"];

for (const theme of themes) {
  test(`/resume prints on one A4 page, nothing under 8pt (${theme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/resume");
    await page.evaluate(() => document.fonts.ready);
    await page.emulateMedia({ media: "print", colorScheme: theme });

    await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
    await expect(page.locator("body")).not.toContainText(/localhost/i);

    const small = await page.evaluate((min) => {
      const found: string[] = [];
      const walk = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
      );
      let node = walk.nextNode();
      while (node) {
        const text = node.textContent?.trim();
        const element = node.parentElement;
        if (
          text &&
          element &&
          element.checkVisibility() &&
          !element.closest(".sr-only") &&
          Number.parseFloat(getComputedStyle(element).fontSize) < min
        )
          found.push(text.slice(0, 40));
        node = walk.nextNode();
      }
      return found;
    }, MIN_PX);
    expect(small).toEqual([]);

    const pdf = await page.pdf({ format: "A4", preferCSSPageSize: true });
    expect(pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
  });
}

/**
 * The text a sheet would actually show: every text node that is rendered,
 * opaque and not folded away inside a zero-height box, with its contrast
 * against the paper it lands on. Backgrounds do not print unless an element
 * asks for them with `print-color-adjust: exact`, so anything else is white.
 */
function printedText(page: Page) {
  return page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return [];

    const paint = (colors: [string, number][]) => {
      ctx.globalAlpha = 1;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, 1, 1);
      for (const [color, alpha] of colors) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
      }
      return [...ctx.getImageData(0, 0, 1, 1).data.slice(0, 3)];
    };
    const luminance = (rgb: number[]) =>
      rgb
        .map((value) => value / 255)
        .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
        .reduce((sum, c, i) => sum + c * ([0.2126, 0.7152, 0.0722][i] ?? 0), 0);

    const found: { text: string; contrast: number; needed: number }[] = [];
    const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let node = walk.nextNode(); node; node = walk.nextNode()) {
      const text = node.textContent?.replace(/\s+/g, " ").trim();
      const element = node.parentElement;
      if (
        !text ||
        !element ||
        element.closest(".sr-only, script, style, noscript") ||
        !element.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
        })
      )
        continue;

      let alpha = 1;
      let paper: string | null = null;
      let folded = false;
      let lifted = false;
      for (let at: Element | null = element; at; at = at.parentElement) {
        const style = getComputedStyle(at);
        const box = at.getBoundingClientRect();
        alpha *= Number(style.opacity);
        if (style.overflowY !== "visible" && box.height <= 1) folded = true;
        if (["screen", "lighten", "plus-lighter"].includes(style.mixBlendMode))
          lifted = true;
        if (
          paper === null &&
          style.printColorAdjust === "exact" &&
          style.backgroundColor !== "rgba(0, 0, 0, 0)"
        )
          paper = style.backgroundColor;
      }
      if (folded) continue;

      const style = getComputedStyle(element);
      const ink =
        element instanceof SVGElement ? style.fill : style.webkitTextFillColor;
      const ground: [string, number][] = paper === null ? [] : [[paper, 1]];
      const under = luminance(paint(ground));
      // A screen or lighten blend adds light: on white paper the ink is gone.
      const over = lifted ? under : luminance(paint([...ground, [ink, alpha]]));
      const size = Number.parseFloat(style.fontSize);
      const large =
        size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
      found.push({
        text,
        contrast:
          (Math.max(under, over) + 0.05) / (Math.min(under, over) + 0.05),
        needed: large ? 3 : 4.5,
      });
    }
    return found;
  });
}

const squash = (text: string) => text.replace(/\s+/g, "");

const first = projects[0];

test("a project page prints legibly from the dark theme", async ({
  page,
}, testInfo) => {
  const key = prefsKeyFor(editionFromTestInfo(testInfo));
  await page.addInitScript((storageKey) => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({ version: 1, theme: "dark" })
    );
  }, key);
  await page.emulateMedia({ colorScheme: "dark", reducedMotion: "reduce" });
  await gotoSettled(page, `/projects/${first?.slug ?? ""}`);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({
    media: "print",
    colorScheme: "dark",
    reducedMotion: "reduce",
  });
  // Switching to print swaps the theme's colours; let their transitions end.
  await waitForAnimationsSettled(page);

  const printed = await printedText(page);
  expect(printed.length).toBeGreaterThan(0);
  const faint = printed
    .filter(({ contrast, needed }) => contrast < needed)
    .map(({ text, contrast }) => `${contrast.toFixed(2)} ${text.slice(0, 40)}`);
  expect.soft(faint).toEqual([]);

  const controls = page.locator(
    "button:visible, input:visible, select:visible, textarea:visible, [role=slider]:visible"
  );
  await expect.soft(controls).toHaveCount(0);

  // Every section is on the sheet, the closed ones too.
  const sheet = squash(printed.map(({ text }) => text).join(""));
  const missing = (first ? projectSections(first) : [])
    .flatMap((section) => section.body)
    .map(blockText)
    .filter((text) => text && !sheet.includes(squash(text)));
  expect.soft(missing).toEqual([]);
});

test("the 404 keeps its title after hydration", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  const served = /<title>([^<]*)<\/title>/.exec(
    (await response?.text()) ?? ""
  )?.[1];
  expect(served).toBeTruthy();
  await page.waitForLoadState("load");
  await page.waitForTimeout(5_000);
  expect(await page.title()).toBe(served);
});
