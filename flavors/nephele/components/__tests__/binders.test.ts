/**
 * @vitest-environment jsdom
 */
import { bindBarograph } from "@/flavors/nephele/components/barograph/bind-barograph";
import { bindNotes } from "@/flavors/nephele/components/notes/bind-notes";
import { bindLeaves } from "@/flavors/nephele/components/spread/bind-leaves";
import { bindRegister } from "@/flavors/nephele/components/station/bind-register";
import { afterEach, describe, expect, test } from "vitest";

const mount = (html: string) => {
  const host = document.createElement("div");
  host.innerHTML = html;
  document.body.append(host);
  const first = host.firstElementChild;
  if (!(first instanceof HTMLElement)) throw new Error("no element");
  return first;
};

const click = (el: Element | null | undefined) =>
  el?.dispatchEvent(new MouseEvent("click", { bubbles: true }));

afterEach(() => {
  document.body.innerHTML = "";
});

describe("the register", () => {
  test("shows one entry's remark at a time and clears it on a second press", () => {
    const section = mount(`<section data-register>
      <button data-entry="0" aria-pressed="false">Go</button>
      <button data-entry="1" aria-pressed="false">Rust</button>
      <p data-remark="none"></p>
      <div data-remark="0" hidden></div>
      <div data-remark="1" hidden></div>
    </section>`);
    const off = bindRegister(section);
    const [go, rust] = section.querySelectorAll("button");
    click(go);
    expect(go?.getAttribute("aria-pressed")).toBe("true");
    expect(
      section.querySelector<HTMLElement>('[data-remark="0"]')?.hidden
    ).toBe(false);
    expect(
      section.querySelector<HTMLElement>('[data-remark="none"]')?.hidden
    ).toBe(true);
    click(rust);
    expect(go?.getAttribute("aria-pressed")).toBe("false");
    expect(
      section.querySelector<HTMLElement>('[data-remark="0"]')?.hidden
    ).toBe(true);
    click(rust);
    expect(
      section.querySelector<HTMLElement>('[data-remark="none"]')?.hidden
    ).toBe(false);
    off();
  });
});

describe("the field notes", () => {
  test("keeps entries of the pressed kinds and folds empty years", () => {
    const diary = mount(`<section data-notes>
      <p data-notes-count></p>
      <button data-kind="work" aria-pressed="false"></button>
      <button data-kind="life" aria-pressed="false"></button>
      <section data-year="2025"><ol><li data-category="work"></li></ol></section>
      <section data-year="2024"><ol><li data-category="life"></li><li data-category="site"></li></ol></section>
    </section>`);
    const off = bindNotes(diary);
    click(diary.querySelector('[data-kind="work"]'));
    const years = diary.querySelectorAll<HTMLElement>("[data-year]");
    expect(years[0]?.hidden).toBe(false);
    expect(years[1]?.hidden).toBe(true);
    expect(diary.querySelector("[data-notes-count]")?.textContent).toBe(
      "1 of 3 entries"
    );
    click(diary.querySelector('[data-kind="life"]'));
    expect(years[1]?.hidden).toBe(false);
    click(diary.querySelector('[data-kind="work"]'));
    click(diary.querySelector('[data-kind="life"]'));
    expect(diary.querySelector("[data-notes-count]")?.textContent).toBe(
      "All 3 entries"
    );
    off();
  });
});

describe("the barograph", () => {
  test("winds the drum to the range's month and lists what was held", () => {
    const baro =
      mount(`<div data-barograph data-start="${2023 * 12}" data-months="10">
      <div data-drum></div>
      <input type="range" min="0" max="10" value="10" data-baro-range />
      <p data-baro-when></p>
      <ul><li data-from="0" data-to="4"></li><li data-from="6" data-to="10"></li></ul>
      <p data-baro-none hidden></p>
    </div>`);
    const off = bindBarograph(baro);
    const range = baro.querySelector<HTMLInputElement>("[data-baro-range]");
    if (!range) throw new Error("no range");
    range.value = "2";
    range.dispatchEvent(new Event("input"));
    const items = baro.querySelectorAll<HTMLElement>("li");
    expect(baro.querySelector("[data-baro-when]")?.textContent).toBe(
      "March 2023"
    );
    expect(items[0]?.hidden).toBe(false);
    expect(items[1]?.hidden).toBe(true);
    expect(range.getAttribute("aria-valuetext")).toBe(
      "March 2023, one role held"
    );
    range.value = "5";
    range.dispatchEvent(new Event("input"));
    expect(baro.querySelector<HTMLElement>("[data-baro-none]")?.hidden).toBe(
      false
    );
    expect(baro.style.getPropertyValue("--turn")).toMatch(/deg$/);
    off();
    expect(baro.hasAttribute("data-bound")).toBe(false);
  });
});

describe("the leaves", () => {
  test("counts the leaves and disables the turn at either end", () => {
    const article = mount(`<article>
      <div data-leaves><section data-leaf></section><section data-leaf></section></div>
      <button data-leaf-turn="-1"></button>
      <span data-leaf-count></span>
      <button data-leaf-turn="1"></button>
    </article>`);
    const scroller = article.querySelector<HTMLElement>("[data-leaves]");
    if (!scroller) throw new Error("no leaves");
    const off = bindLeaves(scroller);
    expect(article.querySelector("[data-leaf-count]")?.textContent).toMatch(
      /1 of 2/
    );
    expect(
      article.querySelector<HTMLButtonElement>('[data-leaf-turn="-1"]')
        ?.disabled
    ).toBe(true);
    off();
  });
});
