import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** What the page is in the herbarium, set above its title as a label. */
  job: string;
  /** In the header's four, or reached from the footer and the command menu. */
  primary: boolean;
};

/**
 * The herbarium, page by page. The header prints the four primary pages;
 * the rest are reached from the footer and the command menu.
 */
export const pages: readonly Page[] = [
  { href: "/", label: "Home", key: "h", job: "The herbarium", primary: false },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    job: "The collection",
    primary: true,
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    job: "Field record",
    primary: true,
  },
  { href: "/lab", label: "Lab", key: "3", job: "Glasshouse", primary: true },
  {
    href: "/about",
    label: "About",
    key: "4",
    job: "The collector",
    primary: true,
  },
  { href: "/now", label: "Now", key: "5", job: "This season", primary: false },
  {
    href: "/ask",
    label: "Ask",
    key: "6",
    job: "Correspondence",
    primary: false,
  },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    job: "Curriculum vitae",
    primary: false,
  },
];

/** Primary navigation, in display order. */
export const nav = pages.filter((page) => page.primary);

/** The footer's other pages. */
export const more = pages.filter((page) => !page.primary && page.href !== "/");

/** The label above a page's title, by its path. */
export const jobOf = (href: string) =>
  pages.find((page) => page.href === href)?.job ?? "";
