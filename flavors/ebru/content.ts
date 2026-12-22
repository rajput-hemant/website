import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** The page's part in the sample book, set above its title. */
  part: string;
  /** In the header's primary nav. */
  primary: boolean;
  /** The pot on the rack this page is kept in: its ink, and a short word under it. */
  pot: { ink: string; word: string };
};

/**
 * The sample book, page by page: the four primary pages in the header, the
 * rest from the footer and ⌘K.
 */
export const pages: readonly Page[] = [
  {
    href: "/",
    label: "Home",
    key: "h",
    part: "Title leaf",
    primary: false,
    pot: { ink: "#1c1c1f", word: "Home" },
  },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    part: "The samples",
    primary: true,
    pot: { ink: "#9c2f37", word: "Projects" },
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    part: "The marbler",
    primary: true,
    pot: { ink: "#26385c", word: "Work" },
  },
  {
    href: "/lab",
    label: "Lab",
    key: "3",
    part: "Trials",
    primary: true,
    pot: { ink: "#4c8577", word: "Lab" },
  },
  {
    href: "/about",
    label: "About",
    key: "4",
    part: "About the marbler",
    primary: true,
    pot: { ink: "#c8963f", word: "About" },
  },
  {
    href: "/now",
    label: "Now",
    key: "5",
    part: "On the bench",
    primary: false,
    pot: { ink: "#5d6a35", word: "Now" },
  },
  {
    href: "/ask",
    label: "Ask",
    key: "6",
    part: "Correspondence",
    primary: false,
    pot: { ink: "#a8553a", word: "Ask" },
  },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    part: "Curriculum vitae",
    primary: false,
    pot: { ink: "#4a5563", word: "Resume" },
  },
];

/** Primary navigation, in display order. */
export const nav = pages.filter((page) => page.primary);

/** The rack of pots across the top: every page but the title leaf. */
export const rack = pages.filter((page) => page.href !== "/");

/** The footer's other pages. */
export const more = pages.filter((page) => !page.primary && page.href !== "/");

/** The page a path belongs to. */
export function pageFor(href: string): Page | undefined {
  return pages.find((page) => page.href === href);
}
