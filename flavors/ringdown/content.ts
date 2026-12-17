import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** The page's part in the catalogue, set above its title. */
  part: string;
  /** In the header's primary nav. */
  primary: boolean;
};

/**
 * The catalogue, page by page: the four primary pages in the header, the
 * rest from the footer and ⌘K.
 */
export const pages: readonly Page[] = [
  { href: "/", label: "Home", key: "h", part: "Title page", primary: false },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    part: "The plates",
    primary: true,
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    part: "Particulars",
    primary: true,
  },
  { href: "/lab", label: "Lab", key: "3", part: "Experiments", primary: true },
  {
    href: "/about",
    label: "About",
    key: "4",
    part: "Biography",
    primary: true,
  },
  {
    href: "/now",
    label: "Now",
    key: "5",
    part: "On the bench",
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
