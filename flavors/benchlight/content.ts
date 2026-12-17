import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** The page's part in the shop, set above its title. */
  part: string;
  /** In the header's primary nav. */
  primary: boolean;
};

/**
 * The shop, page by page: the four primary pages in the header, the
 * rest from the footer and ⌘K.
 */
export const pages: readonly Page[] = [
  {
    href: "/",
    label: "Home",
    key: "h",
    part: "The shop front",
    primary: false,
  },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    part: "The signs",
    primary: true,
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    part: "The bender",
    primary: true,
  },
  { href: "/lab", label: "Lab", key: "3", part: "Test pieces", primary: true },
  {
    href: "/about",
    label: "About",
    key: "4",
    part: "About the bender",
    primary: true,
  },
  {
    href: "/now",
    label: "Now",
    key: "5",
    part: "In the works",
    primary: false,
  },
  {
    href: "/ask",
    label: "Ask",
    key: "6",
    part: "Correspondence",
    primary: false,
  },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    part: "Curriculum vitae",
    primary: false,
  },
];

/** Primary navigation, in display order. */
export const nav = pages.filter((page) => page.primary);

/** The footer's other pages. */
export const more = pages.filter((page) => !page.primary && page.href !== "/");

/** The page a path belongs to. */
export function pageFor(href: string): Page | undefined {
  return pages.find((page) => page.href === href);
}
