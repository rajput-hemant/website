/**
 * @vitest-environment jsdom
 */
import { bindChamber } from "@/flavors/nephele/components/chamber/bind-chamber";
import { CloudChamber } from "@/flavors/nephele/components/chamber/cloud-chamber";
import { bindPibal } from "@/flavors/nephele/components/pibal/bind-pibal";
import { PilotBalloon } from "@/flavors/nephele/components/pibal/pilot-balloon";
import { HourNote } from "@/flavors/nephele/components/site/hour-note";
import { bindSunshine } from "@/flavors/nephele/components/sunshine/bind-sunshine";
import { SunshineCard } from "@/flavors/nephele/components/sunshine/sunshine-card";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeAll, describe, expect, test, vi } from "vitest";

import { changelog, education, experience, projects } from "@/content/fallback";
import { labExperiments } from "@/content/lab";
import type { Question } from "@/lib/data/types";
import { emit } from "@/lib/scene/store";

const mount = (html: string, selector: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  const el = host.querySelector(selector);
  if (!(el instanceof HTMLElement)) throw new Error(`no ${selector}`);
  return el;
};

const find = (root: Element, selector: string) => {
  const el = root.querySelector(selector);
  if (!(el instanceof HTMLElement)) throw new Error(`no ${selector}`);
  return el;
};

/** Any element, SVG included. */
const one = (root: Element, selector: string) => {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`no ${selector}`);
  return el;
};

const pointer = (
  type: string,
  init: { x?: number; y?: number; buttons?: number } = {}
) =>
  new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: init.x ?? 0,
    clientY: init.y ?? 0,
    pointerId: 1,
    pointerType: "mouse",
    button: 0,
    buttons: init.buttons ?? 0,
  });

/** Gives an element a box, which jsdom does not lay out. */
const box = (el: Element, width: number, height = width) => {
  el.getBoundingClientRect = () => new DOMRect(0, 0, width, height);
};

const input = (range: HTMLInputElement, value: number) => {
  range.value = String(value);
  range.dispatchEvent(new Event("input", { bubbles: true }));
};

beforeAll(() => {
  // jsdom has no pointer capture.
  const proto = HTMLElement.prototype;
  if (!("setPointerCapture" in proto)) {
    Object.defineProperty(proto, "setPointerCapture", { value() {} });
    Object.defineProperty(proto, "releasePointerCapture", { value() {} });
    Object.defineProperty(proto, "hasPointerCapture", {
      value: () => false,
    });
  }
  document.documentElement.dataset.motion = "off";
});

afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = "";
});

describe("the sunshine card", () => {
  const html = () =>
    renderToStaticMarkup(
      <>
        <SunshineCard
          experience={experience}
          education={education}
          projects={projects.filter((p) => p.featured)}
        />
        <article className="nf-cv">
          {experience.map((r) => (
            <li key={r.id} data-cv={r.id} />
          ))}
        </article>
      </>
    );

  test("stands at this month, burned in full, and moves back by the slider", () => {
    const root = mount(html(), "[data-sunshine]");
    const off = bindSunshine(root);
    const range = find(root, "[data-sun-range]");
    if (!(range instanceof HTMLInputElement)) throw new Error("no range");
    const clip = root.querySelector("[data-sun-clip]");
    const full = clip?.getAttribute("width");
    const current = experience.filter((r) => !r.endDate).length;
    expect(document.querySelectorAll("[data-cv][data-current]")).toHaveLength(
      current
    );
    input(range, 0);
    expect(Number(clip?.getAttribute("width"))).toBeLessThan(Number(full));
    expect(find(root, "[data-sun-when]").textContent).toMatch(/^January /);
    expect(range.getAttribute("aria-valuetext")).toMatch(/^January \d{4}: /);
    // Nothing of the work groove had burned in the card's first month.
    expect(document.querySelectorAll("[data-cv][data-current]")).toHaveLength(
      0
    );
    off();
    expect(document.querySelectorAll("[data-current]")).toHaveLength(0);
  });

  test("a tap sets the glass; a press let go off the card or lost moves nothing", () => {
    const root = mount(html(), "[data-sunshine]");
    const off = bindSunshine(root);
    const surface = find(root, "[data-sun-surface]");
    for (const svg of root.querySelectorAll("svg")) box(svg, 1000, 400);
    const range = find(root, "[data-sun-range]");
    if (!(range instanceof HTMLInputElement)) throw new Error("no range");
    const start = range.value;
    // Let go off the card: nothing.
    surface.dispatchEvent(
      pointer("pointerdown", { x: 300, y: 100, buttons: 1 })
    );
    document.body.dispatchEvent(pointer("pointerup", { x: 300, y: 100 }));
    expect(range.value).toBe(start);
    // A press whose release was lost: the next move ends it.
    surface.dispatchEvent(
      pointer("pointerdown", { x: 300, y: 100, buttons: 1 })
    );
    surface.dispatchEvent(pointer("pointermove", { x: 500, y: 100 }));
    surface.dispatchEvent(pointer("pointerup", { x: 500, y: 100 }));
    expect(range.value).toBe(start);
    // A tap on the card sets the glass where it landed.
    surface.dispatchEvent(
      pointer("pointerdown", { x: 300, y: 100, buttons: 1 })
    );
    surface.dispatchEvent(pointer("pointerup", { x: 300, y: 100 }));
    expect(Number(range.value)).toBeLessThan(Number(start));
    // Drawn along the card, it follows.
    const tapped = Number(range.value);
    surface.dispatchEvent(
      pointer("pointerdown", { x: 300, y: 100, buttons: 1 })
    );
    surface.dispatchEvent(
      pointer("pointermove", { x: 600, y: 100, buttons: 1 })
    );
    surface.dispatchEvent(pointer("pointerup", { x: 600, y: 100 }));
    expect(Number(range.value)).toBeGreaterThan(tapped);
    expect(surface.style.userSelect).toBe("none");
    off();
  });
});

describe("the cloud chamber", () => {
  test("the piston relaxes and expands it; a tap expands it again", () => {
    vi.useFakeTimers();
    const root = mount(
      renderToStaticMarkup(<CloudChamber studies={labExperiments} />),
      "[data-chamber]"
    );
    const off = bindChamber(root);
    const range = find(root, "[data-ch-range]");
    if (!(range instanceof HTMLInputElement)) throw new Error("no range");
    expect(root.style.getPropertyValue("--c") || "1").toBe("1");
    input(range, 110);
    expect(root.style.getPropertyValue("--c")).toBe("0");
    expect(find(root, "[data-ch-state]").textContent).toMatch(/holds/);
    expect(range.getAttribute("aria-valuetext")).toBe(
      "1.10, the air holds its vapour"
    );
    input(range, 128);
    expect(root.hasAttribute("data-forming")).toBe(true);
    expect(root.style.getPropertyValue("--c")).toBe("1");
    // A tap on the jar: relaxed at once, then expanded to rest.
    const surface = find(root, "[data-ch-surface]");
    surface.dispatchEvent(pointer("pointerdown", { x: 10, y: 10, buttons: 1 }));
    surface.dispatchEvent(pointer("pointerup", { x: 10, y: 10 }));
    expect(root.dataset.exp).toBe("100");
    vi.advanceTimersByTime(100);
    expect(root.dataset.exp).toBe("127");
    expect(find(root, "[data-ch-ratio]").textContent).toBe("1.27");
    off();
  });

  test("drawn sideways it expands and relaxes, and a study's case marks its track", () => {
    const html = renderToStaticMarkup(
      <>
        <CloudChamber studies={labExperiments} />
        <ul>
          <li data-track-for={labExperiments[0].slug}>case</li>
        </ul>
      </>
    );
    const root = mount(html, "[data-chamber]");
    const off = bindChamber(root);
    const surface = find(root, "[data-ch-surface]");
    box(surface, 600);
    surface.dispatchEvent(
      pointer("pointerdown", { x: 300, y: 300, buttons: 1 })
    );
    for (let x = 300; x >= 0; x -= 30)
      surface.dispatchEvent(pointer("pointermove", { x, y: 300, buttons: 1 }));
    surface.dispatchEvent(pointer("pointerup", { x: 0, y: 300 }));
    expect(root.dataset.exp).toBe("100");
    const track = one(root, "[data-track]");
    const study = document.querySelector("[data-track-for]");
    study?.dispatchEvent(new Event("pointerenter"));
    expect(track.parentElement?.querySelector("[data-hover]")).not.toBeNull();
    study?.dispatchEvent(new Event("pointerleave"));
    expect(root.querySelector("[data-hover]")).toBeNull();
    off();
  });
});

describe("the pilot balloon", () => {
  const letter = (i: number, replies: number): Question => ({
    id: `id-${i}`,
    slug: `letter-${i}`,
    by: "visitor",
    body: "A question",
    status: "published",
    replies: Array.from({ length: replies }, (_, k) => ({
      key: `r-${i}-${k}`,
      by: "owner",
      body: "An answer",
      status: "published",
      createdAt: "2026-03-02T10:00:00Z",
    })),
    submittedAt: `2026-03-0${i + 1}T10:00:00Z`,
    lastActivityAt: "2026-03-05T10:00:00Z",
  });

  const page = (letters: Question[]) =>
    renderToStaticMarkup(
      <>
        <section id="start">
          <form>
            <textarea name="body" />
          </form>
        </section>
        <PilotBalloon letters={letters} startNumber={letters.length} />
        <ol>
          {letters.map((l) => (
            <li key={l.id} data-scene-item={`request:${l.id}`} />
          ))}
        </ol>
      </>
    );

  test("the theodolite sights a letter from the slider and marks it in the list", () => {
    const root = mount(
      page([letter(0, 2), letter(1, 0), letter(2, 4)]),
      "[data-pibal]"
    );
    const off = bindPibal(root);
    const range = find(root, "[data-pb-range]");
    if (!(range instanceof HTMLInputElement)) throw new Error("no range");
    expect(
      document
        .querySelector('[data-scene-item="request:id-0"]')
        ?.hasAttribute("data-current")
    ).toBe(true);
    input(range, 2);
    expect(
      root.querySelector('[data-pb-track="2"]')?.hasAttribute("data-current")
    ).toBe(true);
    expect(
      root.querySelector('[data-pb-track="0"]')?.hasAttribute("data-current")
    ).toBe(false);
    expect(find(root, '[data-pb-letter="2"]').hidden).toBe(false);
    expect(range.getAttribute("aria-valuetext")).toMatch(
      /^Letter 001, 5 readings, received /
    );
    expect(
      document
        .querySelector('[data-scene-item="request:id-2"]')
        ?.hasAttribute("data-current")
    ).toBe(true);
    off();
  });

  test("a tap on the board lays it on the letter nearest that bearing", () => {
    const root = mount(
      page([letter(0, 2), letter(1, 0), letter(2, 4)]),
      "[data-pibal]"
    );
    const off = bindPibal(root);
    const svg = root.querySelector("[data-pb-svg]");
    if (!svg) throw new Error("no board");
    box(svg, 400);
    const sights = (root.dataset.sights ?? "").split(",").map(Number);
    const target = sights[1] ?? 0;
    const a = (target * Math.PI) / 180;
    const x = 200 + Math.sin(a) * 120;
    const y = 200 - Math.cos(a) * 120;
    const surface = find(root, "[data-pb-surface]");
    surface.dispatchEvent(pointer("pointerdown", { x, y, buttons: 1 }));
    surface.dispatchEvent(pointer("pointerup", { x, y }));
    expect(
      root.querySelector('[data-pb-track="1"]')?.hasAttribute("data-current")
    ).toBe(true);
    off();
  });

  test("the balloon fills with the letter and is let go when it is sent", () => {
    vi.useFakeTimers();
    const root = mount(page([]), "[data-pibal]");
    const off = bindPibal(root);
    const balloon = one(root, "[data-pb-balloon]");
    if (!(balloon instanceof SVGElement)) throw new Error("no balloon");
    const area = document.querySelector("textarea");
    if (!area) throw new Error("no textarea");
    const r0 = parseFloat(balloon.style.getPropertyValue("r"));
    area.value = "What would a hurricane be in this atlas?";
    area.dispatchEvent(new Event("input", { bubbles: true }));
    expect(parseFloat(balloon.style.getPropertyValue("r"))).toBeGreaterThan(r0);
    expect(root.hasAttribute("data-ready")).toBe(true);
    // Another composer's send (a reply) lets nothing go.
    emit({ type: "ask:sent" });
    expect(root.querySelectorAll("[data-pb-mine] g")).toHaveLength(0);
    area.form?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    area.value = "";
    emit({ type: "ask:sent" });
    expect(root.querySelectorAll("[data-pb-mine] g")).toHaveLength(1);
    expect(find(root, "[data-pb-status]").hidden).toBe(false);
    vi.advanceTimersByTime(100);
    expect(parseFloat(balloon.style.getPropertyValue("r"))).toBe(r0);
    off();
    // Unbound, a send changes nothing.
    area.form?.dispatchEvent(
      new Event("submit", { bubbles: true, cancelable: true })
    );
    emit({ type: "ask:sent" });
    expect(root.querySelectorAll("[data-pb-mine] g")).toHaveLength(1);
  });
});

describe("the pilot balloon before any letter", () => {
  const board = (log: typeof changelog) =>
    renderToStaticMarkup(
      <>
        <section id="start">
          <form>
            <textarea name="body" />
          </form>
        </section>
        <PilotBalloon letters={[]} startNumber={0} log={log} />
      </>
    );

  test("it carries the station's own soundings from the log, sightable", () => {
    const root = mount(board(changelog), "[data-pibal]");
    const years = new Set(changelog.map((u) => u.date.slice(0, 4)));
    const tracks = root.querySelectorAll(".nf-pb-log");
    expect(tracks.length).toBe(Math.min(6, years.size));
    expect(root.hasAttribute("data-from-log")).toBe(true);
    expect(find(root, "[data-pb-log-note]").textContent).toMatch(
      /station’s own soundings/
    );
    expect(root.querySelector(".nf-pb-empty")).toBeNull();
    const off = bindPibal(root);
    const range = find(root, "[data-pb-range]");
    if (!(range instanceof HTMLInputElement)) throw new Error("no range");
    input(range, 1);
    expect(
      root.querySelector('[data-pb-track="1"]')?.hasAttribute("data-current")
    ).toBe(true);
    expect(range.getAttribute("aria-valuetext")).toMatch(
      /^The log, \d{4}, (one entry|\d+ entries) in the station’s log, /
    );
    expect(find(root, '[data-pb-letter="1"] a').getAttribute("href")).toMatch(
      /^\/now#log-\d{4}$/
    );
    off();
  });

  test("with no log either it says nothing has gone up, and plots nothing", () => {
    const root = mount(board([]), "[data-pibal]");
    expect(root.querySelectorAll("[data-pb-track]")).toHaveLength(0);
    expect(root.querySelector("[data-pb-range]")).toBeNull();
    expect(find(root, "[data-pb-log-note]").textContent).toMatch(
      /^Nothing has gone up yet/
    );
    expect(one(root, ".nf-pb-empty").textContent).toBe("No ascents yet");
  });
});

describe("the hour note before the clock is read", () => {
  test("it names no hour, and holds every shape it can take", () => {
    const html = renderToStaticMarkup(<HourNote lead="The lamp:" />);
    expect(html).not.toMatch(/10:30/);
    const root = mount(html, "[data-hour-note]");
    expect(find(root, "[data-hour-screen]").textContent).toBe(
      "Read at --:-- local time, the clock not yet taken"
    );
    expect(root.querySelectorAll(".nf-hour-reserve").length).toBeGreaterThan(2);
  });
});

describe("the cloud chamber's works", () => {
  const works = projects.map((p) => ({
    slug: p.slug,
    name: p.name,
    year: p.year,
    status: p.status,
    href: `/projects/${p.slug}`,
    state: p.status,
  }));

  test("each expansion catches the next works, round and round", () => {
    vi.useFakeTimers();
    const root = mount(
      renderToStaticMarkup(
        <CloudChamber studies={labExperiments} works={works} />
      ),
      "[data-chamber]"
    );
    const off = bindChamber(root);
    const shown = () =>
      [...root.querySelectorAll<HTMLElement>("[data-ch-caught]")]
        .filter((li) => !li.hidden)
        .map((li) => li.querySelector("a")?.textContent);
    const on = () => root.querySelectorAll("[data-round][data-on]").length;
    expect(shown()).toEqual(works.slice(0, 3).map((w) => w.name));
    expect(on()).toBe(3);
    find(root, "[data-ch-expand]").click();
    vi.advanceTimersByTime(100);
    expect(shown()).toEqual(works.slice(3, 6).map((w) => w.name));
    expect(find(root, "[data-ch-round]").textContent).toBe("2");
    const rounds = Math.ceil(works.length / 3);
    for (let k = 1; k < rounds; k++) {
      find(root, "[data-ch-expand]").click();
      vi.advanceTimersByTime(100);
    }
    // Every work has crossed; the round begins again.
    expect(shown()).toEqual(works.slice(0, 3).map((w) => w.name));
    // The slider held above the threshold catches nothing new.
    const range = find(root, "[data-ch-range]");
    if (!(range instanceof HTMLInputElement)) throw new Error("no range");
    input(range, 130);
    expect(find(root, "[data-ch-round]").textContent).toBe("1");
    input(range, 110);
    expect(find(root, "[data-ch-round]").textContent).toBe("2");
    off();
    vi.useRealTimers();
  });
});

describe("the letter being written", () => {
  const page = renderToStaticMarkup(
    <>
      <section id="start">
        <form>
          <textarea name="body" />
        </form>
      </section>
      <PilotBalloon letters={[]} startNumber={0} />
    </>
  );

  test("is plotted as it is written, a reading a sentence", () => {
    const root = mount(page, "[data-pibal]");
    const off = bindPibal(root);
    const textarea = document.querySelector("textarea");
    if (!textarea) throw new Error("no textarea");
    const write = (text: string) => {
      textarea.value = text;
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
    };
    expect(root.hasAttribute("data-drafting")).toBe(false);
    write("Hello there");
    expect(root.hasAttribute("data-drafting")).toBe(true);
    expect(root.querySelectorAll("[data-pb-draft] circle")).toHaveLength(1);
    write("Hello there. How are the plates made? And the storm!");
    expect(root.querySelectorAll("[data-pb-draft] circle")).toHaveLength(3);
    expect(one(root, "[data-pb-draft-line]").getAttribute("d")).toMatch(
      /^M200 200(L[\d.]+ [\d.]+){3}$/
    );
    expect(find(root, "[data-pb-gauge]").textContent).toMatch(
      /3 readings plotted/
    );
    write("");
    expect(root.hasAttribute("data-drafting")).toBe(false);
    expect(root.querySelectorAll("[data-pb-draft] circle")).toHaveLength(0);
    off();
  });
});
