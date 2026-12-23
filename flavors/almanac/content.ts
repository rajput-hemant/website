import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** What the page is in the almanac, set as its running head. */
  part: string;
  /** The page's plate number, printed in Roman. */
  plate: number;
  /** In the header's primary navigation. */
  primary: boolean;
};

/**
 * The almanac, plate by plate. The header's date-ring scale prints every
 * plate, I to VII; the four primary ones also keep their place in the
 * footer's order and ⌘K.
 */
export const pages: readonly Page[] = [
  {
    href: "/",
    label: "Home",
    key: "h",
    part: "Frontispiece",
    plate: 0,
    primary: false,
  },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    part: "Catalogue of figures",
    plate: 1,
    primary: true,
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    part: "Ephemeris",
    plate: 2,
    primary: true,
  },
  {
    href: "/lab",
    label: "Lab",
    key: "3",
    part: "Instruments on trial",
    plate: 3,
    primary: true,
  },
  {
    href: "/about",
    label: "About",
    key: "4",
    part: "The observer",
    plate: 4,
    primary: true,
  },
  {
    href: "/now",
    label: "Now",
    key: "5",
    part: "Observing log",
    plate: 5,
    primary: false,
  },
  {
    href: "/ask",
    label: "Ask",
    key: "6",
    part: "Correspondence",
    plate: 6,
    primary: false,
  },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    part: "Abstract",
    plate: 7,
    primary: false,
  },
];

/** The header's scale: every plate, I to VII, in order. */
export const nav = pages.filter((page) => page.plate > 0);

/** The footer's other pages. */
export const more = pages.filter((page) => !page.primary && page.href !== "/");

/** A page's entry by its href; home when unknown. */
export function pageFor(href: string): Page {
  return (
    pages.find((page) => page.href === href) ?? {
      href,
      label: "",
      key: "",
      part: "",
      plate: 0,
      primary: false,
    }
  );
}
