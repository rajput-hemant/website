import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";

import { editionContract } from "./support/edition-contract";
import {
  editionFromTestInfo,
  gotoSettled,
  waitForAnimationsSettled,
} from "./support/site";

// The network map's stations are the index's links, in tab order; the
// departure board behind the "Departures" switch is the same list as a table.
editionContract("timetable");

test("a project page never scrolls sideways as the ride runs", async ({
  page,
}, testInfo) => {
  test.skip(
    editionFromTestInfo(testInfo) !== "timetable",
    "runs on the timetable projects"
  );
  await gotoSettled(page, `/projects/${projects[0]?.slug ?? ""}`);
  await page.evaluate(() =>
    window.scrollTo(0, document.documentElement.scrollHeight)
  );
  // The train is at the end of the line, past where it widened the page.
  await expect(page.locator("[data-strip-map] a").last()).toHaveAttribute(
    "aria-current",
    "location"
  );
  await waitForAnimationsSettled(page);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth
    )
  ).toBeLessThanOrEqual(0);
});

test.describe("timetable: the network", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      isMobile || editionFromTestInfo(testInfo) !== "timetable",
      "runs on the timetable desktop project"
    );
  });

  test("Departures switches the map for the board, and back", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const map = page.getByRole("region", { name: /Project network map/ });
    await expect(map).toBeVisible();
    await page.getByRole("radio", { name: "Departures" }).click();
    await expect(map).toBeHidden();
    await expect(page.locator("#board")).toBeVisible();
    await expect(page).toHaveURL(/#departures$/);
    await page.getByRole("radio", { name: "Network map" }).click();
    await expect(map).toBeVisible();
    await expect(page).not.toHaveURL(/#/);
  });

  test("the board's count stays printed after switching views", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const total = await page.locator("[data-station]").count();
    await page.getByRole("radio", { name: "Departures" }).click();
    await page.getByRole("radio", { name: "Network map" }).click();
    await page.getByRole("radio", { name: "Departures" }).click();
    const count = page.locator("#board [data-board-count]");
    await expect(count).toBeVisible();
    await expect(count).toContainText(String(total));
    const flap = count.locator("[data-flap]").first();
    await expect(flap).toBeVisible();
    await expect(flap).toHaveCSS("opacity", "1");
  });

  test("#departures opens the board, and arrows move the switch", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects#departures");
    const departures = page.getByRole("radio", { name: "Departures" });
    await expect(departures).toHaveAttribute("aria-checked", "true");
    await departures.focus();
    await page.keyboard.press("ArrowLeft");
    const map = page.getByRole("radio", { name: "Network map" });
    await expect(map).toHaveAttribute("aria-checked", "true");
    await expect(map).toBeFocused();
  });

  test("focusing a station shows its card and keeps it in the frame", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await gotoSettled(page, "/projects");
    const stations = page.locator("[data-station]");
    const last = stations.last();
    const name = (await last.locator("span").nth(1).textContent()) ?? "";
    await last.focus();
    await expect(page.locator("article h3", { hasText: name })).toBeVisible();
    const frame = await page
      .getByRole("region", { name: /Project network map/ })
      .boundingBox();
    const box = await last.boundingBox();
    expect(frame && box).toBeTruthy();
    if (frame && box) {
      expect(box.x).toBeGreaterThanOrEqual(frame.x - 1);
      expect(box.x + box.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
    }
  });

  test("a project's strip map marks the stop being read", async ({ page }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const strip = page.getByRole("navigation", { name: "Stops on this page" });
    await expect(strip).toBeVisible();
    const stops = strip.getByRole("link");
    const count = await stops.count();
    expect(count).toBeGreaterThan(0);
    await stops.last().click();
    await expect(stops.last()).toHaveAttribute("aria-current", "location");
  });

  test("stops are named for their part in the ride, and the calling points light as the text names them", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const strip = page.getByRole("navigation", { name: "Stops on this page" });
    const names = await strip.getByRole("link").allTextContents();
    for (const name of names) expect(name).not.toContain("…");
    const calling = page.locator("[data-calling]");
    await expect(calling.locator("li[data-called]")).toHaveCount(0);
    await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
    const stops = await calling.locator("li").count();
    await expect(calling.locator("li[data-called]")).toHaveCount(stops);
    await expect(calling.locator("li[data-now]")).toHaveCount(1);
  });

  test("the end of the line changes to the next project", async ({ page }) => {
    await gotoSettled(page, "/projects/infinitunes");
    const others = page.getByRole("navigation", { name: "Other departures" });
    await expect(others.getByRole("link", { name: /Change here/ })).toHaveCount(
      1
    );
  });

  test("an unknown page is not in service", async ({ page }) => {
    await gotoSettled(page, "/no-such-platform");
    await expect(page).toHaveTitle(/Not in service/);
  });
});

test.describe("timetable: a station opens its project", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(editionFromTestInfo(testInfo) !== "timetable", "timetable only");
  });

  test("on a click, or a tap on a phone", async ({ page, isMobile }) => {
    await gotoSettled(page, "/projects");
    const station = page
      .getByRole("region", { name: /Project network map/ })
      .locator("a[data-station]")
      .first();
    await station.scrollIntoViewIfNeeded();
    const href = await station.getAttribute("href");
    expect(href).toBeTruthy();
    if (isMobile) await station.tap();
    else await station.click();
    await expect(page).toHaveURL(new RegExp(`${href ?? ""}$`));
  });
});

test.describe("timetable: the map's caption", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "timetable",
      "runs on the timetable projects"
    );
  });

  test("tells a touch reader to tap, a mouse reader to point", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/projects");
    const tap = page.getByText("Tap a station for its card.");
    const point = page.getByText("Point at or tab to a station for its card.");
    await expect(isMobile ? tap : point).toBeVisible();
    await expect(isMobile ? point : tap).toBeHidden();
  });
});

test.describe("timetable: the phone indicator", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      !isMobile || editionFromTestInfo(testInfo) !== "timetable",
      "runs on the timetable phone project"
    );
  });

  test("hangs below the name at full width, clear of the platform beam", async ({
    page,
  }) => {
    for (const path of ["/projects", "/work", "/no-such-platform"]) {
      await gotoSettled(page, path);
      const h1 = await page.locator("h1").boundingBox();
      const slot = await page
        .locator("[data-canopy] [data-scene-slot]")
        .first()
        .boundingBox();
      const main = await page.locator("main").boundingBox();
      expect(h1 && slot && main).toBeTruthy();
      if (h1 && slot && main) {
        expect(slot.y).toBeGreaterThan(h1.y + h1.height);
        expect(slot.width).toBeGreaterThan(main.width * 0.8);
      }
    }
  });
});
