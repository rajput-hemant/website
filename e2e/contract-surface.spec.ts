import { expect, test } from "@playwright/test";

import { projects } from "@/content/fallback";
import { labExperiments } from "@/content/lab";
import { projectSections } from "@/lib/data/sections";

import { editionContract } from "./support/edition-contract";
import { editionFromTestInfo, gotoSettled } from "./support/site";

// The shared showcase contract, held to the console's own ProjectList.
editionContract("surface", { listSelector: "[data-project-list]" });

test.describe("surface: the console", () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "surface",
      "runs on the surface projects"
    );
  });

  test("a project's preset number is its strip's number on the console", async ({
    page,
  }) => {
    test.slow();
    for (const [i, project] of projects.slice(0, 3).entries()) {
      await gotoSettled(page, "/projects");
      const strip = page.locator(`#project-${project.slug}`);
      await expect(strip).toHaveAttribute("data-index", String(i));
      await gotoSettled(page, `/projects/${project.slug}`);
      await expect(
        page.getByText(
          `Preset ${String(i + 1).padStart(2, "0")} of ${String(projects.length).padStart(2, "0")}`
        )
      ).toBeVisible();
    }
  });

  test("Mute groups take strips out and say how many are live", async ({
    page,
  }) => {
    await gotoSettled(page, "/projects");
    const archived = projects.filter((p) => p.status === "archived");
    const status = page.getByRole("status").filter({ hasText: "live" });
    await expect(status).toHaveText(
      `${projects.length} of ${projects.length} live`
    );
    const mute = page.getByRole("button", { name: "Mute Archived" });
    await mute.click();
    await expect(mute).toHaveAttribute("aria-pressed", "true");
    await expect(status).toHaveText(
      `${projects.length - archived.length} of ${projects.length} live`
    );
    for (const project of archived) {
      await expect(page.locator(`#project-${project.slug}`)).toHaveAttribute(
        "data-muted",
        ""
      );
    }
    // A muted strip is dimmed, never removed: its link still opens it.
    const first = archived[0];
    if (first) {
      await expect(
        page.locator(`#project-${first.slug} a[data-project-link]`)
      ).toBeVisible();
    }
    await mute.click();
    await expect(status).toHaveText(
      `${projects.length} of ${projects.length} live`
    );
  });

  test("the transport locates a section and the page follows", async ({
    page,
    isMobile,
  }) => {
    const project = projects.find((p) => projectSections(p).length > 1);
    test.skip(!project, "no project with two or more sections");
    if (!project) return;
    await gotoSettled(page, `/projects/${project.slug}`);
    const locate = page.getByRole("list", { name: "Locate" });
    const keys = locate.getByRole("link");
    const count = await keys.count();
    expect(count).toBeGreaterThan(1);
    await keys.nth(count - 1).click();
    await expect(keys.nth(count - 1)).toHaveAttribute(
      "aria-current",
      "location"
    );
    const id = (await keys.nth(count - 1).getAttribute("href"))?.slice(1);
    expect(id).toBeTruthy();
    await expect(page.locator(`#${id}`)).toBeInViewport();
    if (!isMobile) {
      await page.getByRole("button", { name: "Previous section" }).click();
      await expect(keys.nth(count - 2)).toHaveAttribute(
        "aria-current",
        "location"
      );
    }
    // The jog is a native range: the keyboard scrubs the notes too.
    const jog = page.getByRole("slider", { name: "Jog" });
    await jog.focus();
    await page.keyboard.press("Home");
    await expect(keys.first()).toHaveAttribute("aria-current", "location");
    // An arrow is a second of tape, not a thousandth of it.
    for (let press = 0; press < 3; press++) {
      await page.keyboard.press("ArrowRight");
    }
    await expect(jog).toHaveAttribute("aria-valuetext", /^00:03 of /);
  });

  test("Play runs the tape: the counter advances and the take is lit", async ({
    page,
  }) => {
    const project = projects.find((p) => projectSections(p).length > 1);
    test.skip(!project, "no project with two or more sections");
    if (!project) return;
    await gotoSettled(page, `/projects/${project.slug}`);
    const jog = page.getByRole("slider", { name: "Jog" });
    await expect(jog).toHaveAttribute("aria-valuetext", /^00:00 of /);
    const play = page.getByRole("button", { name: "Play" });
    await play.click();
    await expect(page.getByRole("button", { name: "Stop" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(page.locator("[data-take-playing]")).toHaveCount(1);
    // Real time: after two seconds the head is past 00:01.
    await expect(jog).toHaveAttribute("aria-valuetext", /^00:0[2-9] of /, {
      timeout: 6_000,
    });
    const value = Number(await jog.inputValue());
    expect(value).toBeGreaterThan(0);
    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.locator("[data-take-playing]")).toHaveCount(0);
  });

  test("plugging a skill lights every project that lists it", async ({
    page,
  }) => {
    const skill = "TypeScript";
    const using = projects.filter((p) => p.stack.includes(skill));
    expect(using.length).toBeGreaterThan(0);
    await gotoSettled(page, "/about");
    const jack = page.getByRole("button", { name: skill, exact: true });
    await jack.click();
    await expect(jack).toHaveAttribute("aria-pressed", "true");
    for (const project of using) {
      await expect(
        page.locator(
          `.patch-output[data-lit] a[href="/projects/${project.slug}"]`
        )
      ).toBeAttached();
    }
    await expect(
      page.getByRole("status").filter({ hasText: "patched" })
    ).toContainText(`${using.length} project`);
    await jack.click();
    await expect(jack).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".patch-output[data-lit]")).toHaveCount(0);
  });

  test("on a wide screen a cable runs from the patched jack to every lit output", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the outputs stand beside the jacks from xl");
    await gotoSettled(page, "/about");
    const jack = page.getByRole("button", { name: "React", exact: true });
    await jack.click();
    const lit = await page.locator(".patch-output[data-lit]").count();
    expect(lit).toBeGreaterThan(0);
    const wires = page.locator("[data-output-wires] path");
    await expect(wires).toHaveCount(lit);
    await jack.click();
    await expect(wires).toHaveCount(0);
  });

  test("the faders' scale is lettered in years, and the key says what it reads", async ({
    page,
    isMobile,
  }) => {
    await gotoSettled(page, "/projects");
    // On a phone the key is folded away.
    if (isMobile) await page.locator("summary", { hasText: "Key" }).click();
    const years = projects.flatMap((p) => (p.year != null ? [p.year] : []));
    const first = Math.min(...years);
    await expect(
      page.locator(
        `.strip-scale > span[data-year="'${String(first).slice(-2)}"]`
      )
    ).toHaveCount(projects.length);
    await expect(page.getByRole("list", { name: "Console key" })).toContainText(
      `Fader: year built, ${first} at the foot`
    );
  });

  test("on a phone the console key is folded away until asked for", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phones only");
    await gotoSettled(page, "/projects");
    const key = page.getByRole("list", { name: "Console key" });
    await expect(key).toBeHidden();
    await page.locator("summary", { hasText: "Key" }).click();
    await expect(key).toBeVisible();
  });

  test("on a touch screen the knob's grip is ringed", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "coarse pointers only");
    await gotoSettled(page, "/");
    await expect(page.locator(".knob-grip").first()).toBeVisible();
  });

  test("the select bank along the bottom links every channel", async ({
    page,
  }) => {
    await gotoSettled(page, "/work");
    const bank = page.getByRole("navigation", {
      name: "Channels",
      exact: true,
    });
    await expect(bank).toBeVisible();
    await expect(bank.locator('a[href="/work"]')).toHaveAttribute(
      "aria-current",
      "page"
    );
  });

  test("on a phone no page is wider than the screen", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "phones lay out to their content's width");
    test.slow();
    const width = page.viewportSize()?.width ?? 0;
    for (const path of [
      "/",
      "/projects",
      `/projects/${projects[0]?.slug ?? ""}`,
      "/about",
      "/now",
      "/work",
      "/ask",
      "/lab",
      "/resume",
    ]) {
      await gotoSettled(page, path);
      // A wider page makes a phone zoom out, so innerWidth grows past the screen.
      expect(await page.evaluate(() => window.innerWidth), path).toBe(width);
    }
  });

  test("Back returns to the strip the knob opened, with it in view", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "the knob is keyboard driven here");
    const target = projects[5];
    test.skip(!target, "needs six projects");
    if (!target) return;
    await gotoSettled(page, "/projects");
    const knob = page.getByRole("slider", { name: "Preset selector" });
    await knob.focus();
    for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
    await expect(knob).toHaveAttribute("aria-valuetext", target.name);
    await page.keyboard.press("Enter");
    await page.waitForURL(`**/projects/${target.slug}`);
    await page.goBack();
    await page.waitForURL("**/projects");
    await expect(knob).toHaveAttribute("aria-valuetext", target.name);
    const strip = page.locator(`#project-${target.slug}`);
    await expect(strip).toHaveAttribute("data-knob-active", "");
    await expect(strip).toBeInViewport();
  });

  test("Ask is a talkback: the Talk key opens the line and lights On air", async ({
    page,
  }) => {
    await gotoSettled(page, "/ask");
    await expect(
      page.getByRole("heading", { name: "Channel log" })
    ).toBeVisible();
    const talkback = page.locator(".talkback");
    await expect(talkback.locator(".on-air-live")).toBeHidden();
    await page.getByRole("button", { name: "Talk: write a message" }).click();
    await expect(
      page.getByRole("textbox", { name: "Ask a question" })
    ).toBeFocused();
    await expect(talkback.locator(".on-air-live")).toBeVisible();
  });

  test("Lab is an effects rack: each study is a unit engaged to open it", async ({
    page,
  }) => {
    await gotoSettled(page, "/lab");
    const units = page.locator("ul.rack > li > .rack-unit");
    await expect(units).toHaveCount(labExperiments.length);
    const first = labExperiments[0];
    if (!first) return;
    await expect(
      units.first().getByRole("link", { name: `Engage ${first.title}` })
    ).toHaveAttribute("href", `/lab/${first.slug}`);
    await expect(
      page.getByRole("slider", { name: "Study selector" })
    ).toHaveCount(1);
  });

  test("Resume is a track sheet: one numbered track per section", async ({
    page,
  }) => {
    await gotoSettled(page, "/resume");
    const tracks = page.locator("[data-knob-item] .track-no");
    const count = await tracks.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      await expect(tracks.nth(i)).toHaveText(
        `Trk ${String(i + 1).padStart(2, "0")}`
      );
    }
    await expect(
      page.getByRole("slider", { name: "Track selector" })
    ).toHaveCount(1);
  });
});

// Round 7: with the outputs stacked under the jacks, the patch still draws
// its cables, as a loom down the bay's gutter.
test.describe("surface patch bay, stacked", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "surface",
      `runs on the surface projects (mobile: ${isMobile})`
    );
  });

  test("a patched jack draws a cable to every lit output below it", async ({
    page,
    isMobile,
  }) => {
    if (!isMobile) await page.setViewportSize({ width: 1100, height: 800 });
    await gotoSettled(page, "/about");
    const jack = page.getByRole("button", { name: "TypeScript", exact: true });
    await jack.scrollIntoViewIfNeeded();
    await jack.click();
    const lit = await page.locator("#patch-outputs [data-lit]").count();
    expect(lit).toBeGreaterThan(0);
    await expect(page.locator("[data-output-wires]")).toHaveAttribute(
      "data-output-wires",
      String(lit)
    );
    await jack.click();
    await expect(page.locator("[data-output-wires]")).toHaveCount(0);
  });
});

test.describe("surface: round 8 small fixes", () => {
  test.beforeEach(({ isMobile }, testInfo) => {
    test.skip(
      editionFromTestInfo(testInfo) !== "surface",
      `runs on the surface projects (mobile: ${isMobile})`
    );
  });

  test("the phone key is a control a finger can hit", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "the key is only a fold on a phone");
    await gotoSettled(page, "/projects");
    const key = page.locator("summary", { hasText: "Key" });
    const box = await key.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThanOrEqual(44);
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(32);
  });

  test("the work tracks print every title in full", async ({ page }) => {
    await page.setViewportSize({ width: 718, height: 1045 });
    await gotoSettled(page, "/work");
    await page.emulateMedia({ media: "print" });
    const cut = await page
      .locator("[data-track] .truncate")
      .evaluateAll(
        (all) => all.filter((el) => el.scrollWidth > el.clientWidth + 1).length
      );
    expect(cut).toBe(0);
  });
});
