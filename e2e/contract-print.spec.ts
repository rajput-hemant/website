import { expect, test } from "@playwright/test";

import { editionFromTestInfo } from "./support/site";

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
