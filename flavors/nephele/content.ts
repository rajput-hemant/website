import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** The page's part in the register, set above its title. */
  part: string;
  /** In the header's primary nav. */
  primary: boolean;
  /** Where the page sits on the altitude ladder, km above the station. */
  km: number;
};

/**
 * The register, page by page: the four primary pages in the header, the
 * rest from the footer and ⌘K.
 */
export const pages: readonly Page[] = [
  {
    href: "/",
    label: "Home",
    key: "h",
    part: "Title page",
    primary: false,
    km: 0,
  },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    part: "The plates",
    primary: true,
    km: 1,
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    part: "The observer",
    primary: true,
    km: 2.5,
  },
  {
    href: "/lab",
    label: "Lab",
    key: "3",
    part: "Experiments",
    primary: true,
    km: 9.5,
  },
  {
    href: "/about",
    label: "About",
    key: "4",
    part: "Biography",
    primary: true,
    km: 4,
  },
  {
    href: "/now",
    label: "Now",
    key: "5",
    part: "Field notes",
    primary: false,
    km: 5.5,
  },
  {
    href: "/ask",
    label: "Ask",
    key: "6",
    part: "Correspondence",
    primary: false,
    km: 7,
  },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    part: "Curriculum vitae",
    primary: false,
    km: 11.5,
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
