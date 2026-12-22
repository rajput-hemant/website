import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

import { projects as fallbackProjects } from "@/content/fallback";

import {
  editionFromTestInfo,
  gotoSettled,
  pages,
  waitForAnimationsSettled,
  type EditionId,
} from "./site";

/**
 * The showcase contract every edition is held to, however it presents the
 * work (docs/guides/showcase-layer.md): the projects list is in the server
 * HTML, every project is reachable by keyboard within two actions from the
 * index, a landmark nav links every page, no page scrolls sideways at 390
 * and 1440 px (nor at 390 on a phone, where the layout viewport must stay
 * as wide as the screen), and axe finds nothing serious.
 *
 * Call `editionContract("<id>")` at the top level of
 * `e2e/contract-<id>.spec.ts`. It runs on that edition's desktop project
 * (it sets its own viewports), the sideways-scroll check on its mobile
 * project too, and skips everywhere else.
 */
export type EditionContractOptions = {
  /** The projects index. `/projects` by default. */
  indexPath?: string | undefined;
  /** The projects to find. The bundled fallback content by default (what e2e builds run on). */
  projects?: readonly { slug: string; name: string }[] | undefined;
  /** Where a project's link goes. `/projects/<slug>` by default. */
  detailHref?: ((slug: string) => string) | undefined;
  /**
   * The one action, if any, that reveals the plain list on the index (a
   * list toggle, a "Contents" button). Pressing Enter on the project's link
   * is the other action, so the total stays at two.
   */
  revealList?: ((page: Page) => Promise<void>) | undefined;
  /**
   * What counts as the server-rendered list around each project's link. Any
   * list, table or grid by default; an edition on `ProjectList` can pass
   * `"[data-project-list]"` to hold itself to that.
   */
  listSelector?: string | undefined;
  /** Routes checked for sideways scroll. Every edition page plus the first project by default. */
  scrollPaths?: readonly string[] | undefined;
  /** Routes run through axe. Home, the index and the first project by default. */
  axePaths?: readonly string[] | undefined;
};

const BLOCKING = new Set(["serious", "critical"]);
/** The contract checks that also run on the edition's mobile project. */
const PHONE_TAG = "@phone";
const LIST_SELECTOR =
  "ol, ul, table, [role='list'], [role='table'], [role='grid']";

/** The pages an edition has: every page without `only`, plus its own. */
export function editionPages(edition: EditionId): string[] {
  return pages
    .filter((page) => !("only" in page) || page.only === edition)
    .map((page) => page.path);
}

const pathOf = (href: string) => new URL(href, "http://x").pathname;

export function editionContract(
  edition: EditionId,
  options: EditionContractOptions = {}
) {
  const indexPath = options.indexPath ?? "/projects";
  const projects = options.projects ?? fallbackProjects;
  const detailHref = options.detailHref ?? ((slug) => `/projects/${slug}`);
  const firstDetail = projects[0] ? detailHref(projects[0].slug) : indexPath;
  const scrollPaths = options.scrollPaths ?? [
    ...editionPages(edition),
    firstDetail,
  ];
  const axePaths = options.axePaths ?? ["/", indexPath, firstDetail];
  const listSelector = options.listSelector ?? LIST_SELECTOR;

  test.describe(`edition contract: ${edition}`, () => {
    test.beforeEach(({ isMobile }, testInfo) => {
      test.skip(
        editionFromTestInfo(testInfo) !== edition,
        `runs on the ${edition} projects`
      );
      test.skip(
        isMobile && !testInfo.tags.includes(PHONE_TAG),
        "desktop only: it sets its own viewports"
      );
    });

    test("the projects list is in the server HTML", async ({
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
        await page.goto(indexPath);
        for (const project of projects) {
          const link = page.locator(
            `:is(${listSelector}) a[href="${detailHref(project.slug)}"]`
          );
          await expect(
            link.filter({ hasText: project.name }).first(),
            `${project.name} in a server-rendered list`
          ).toBeAttached();
        }
      } finally {
        await context.close();
      }
    });

    test("every project is reachable by keyboard within two actions", async ({
      page,
    }) => {
      test.slow();
      for (const project of projects) {
        const href = detailHref(project.slug);
        await gotoSettled(page, indexPath);
        if (options.revealList) await options.revealList(page);
        const links = page.locator(`a[href="${href}"]`);
        // The first link in the tab order: not inert, not hidden from
        // assistive tech, not taken out with a negative tabindex.
        const index = await links.evaluateAll((elements) =>
          elements.findIndex(
            (el) =>
              el instanceof HTMLElement &&
              el.tabIndex >= 0 &&
              !el.closest("[inert], [aria-hidden='true'], [hidden]")
          )
        );
        expect(
          index,
          `${project.name} has a focusable link`
        ).toBeGreaterThanOrEqual(0);
        const link = links.nth(index);
        await link.focus();
        await expect(link).toBeFocused();
        await expect(
          link,
          `${project.name} is visible when focused`
        ).toBeVisible();
        await page.keyboard.press("Enter");
        await page.waitForURL(`**${href}`);
      }
    });

    test("a landmark nav links every page (home may be the banner's site name)", async ({
      page,
    }) => {
      await gotoSettled(page, indexPath);
      const hrefs = await page
        // The home link usually sits in the banner as the site name.
        .locator(
          "nav a[href], [role='navigation'] a[href], header a[href='/'], [role='banner'] a[href='/']"
        )
        .evaluateAll((links) =>
          links.map((link) => link.getAttribute("href") ?? "")
        );
      const linked = new Set(hrefs.map(pathOf));
      const missing = editionPages(edition).filter((path) => !linked.has(path));
      expect(missing, "pages missing from every landmark nav").toEqual([]);
    });

    test(
      "no page scrolls sideways at 390 and 1440",
      { tag: PHONE_TAG },
      async ({ page, isMobile }) => {
        test.slow();
        const problems: string[] = [];
        // A phone checks 390 only: its layout viewport is what overflows
        // there, widening past the screen (and zooming the page out) rather
        // than scrolling.
        for (const width of isMobile ? [390] : [390, 1440]) {
          await page.setViewportSize({ width, height: isMobile ? 844 : 900 });
          for (const path of scrollPaths) {
            await gotoSettled(page, path);
            const { overflow, innerWidth } = await page.evaluate(() => {
              const root =
                document.scrollingElement ?? document.documentElement;
              return {
                overflow: root.scrollWidth - root.clientWidth,
                innerWidth: window.innerWidth,
              };
            });
            if (overflow > 1)
              problems.push(`${path} at ${width}px (+${overflow}px)`);
            if (innerWidth !== width)
              problems.push(`${path} at ${width}px (innerWidth ${innerWidth})`);
          }
        }
        expect(problems).toEqual([]);
      }
    );

    test("axe finds nothing serious", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const failures: unknown[] = [];
      for (const path of axePaths) {
        await gotoSettled(page, path);
        await waitForAnimationsSettled(page);
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();
        for (const violation of results.violations) {
          if (!BLOCKING.has(violation.impact ?? "")) continue;
          failures.push({
            path,
            id: violation.id,
            targets: violation.nodes.slice(0, 5).map((node) => node.target),
          });
        }
      }
      expect(failures).toEqual([]);
    });
  });
}
