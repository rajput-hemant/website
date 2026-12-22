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
const HOME: Page = {
  href: "/",
  label: "Home",
  key: "h",
  part: "The plate",
  primary: false,
};

export const pages: readonly Page[] = [
  HOME,
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    part: "The events",
    primary: true,
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    part: "Chronology",
    primary: true,
  },
  { href: "/lab", label: "Lab", key: "3", part: "Studies", primary: true },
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
    part: "In the studio",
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

/** The page a path is on: itself, or the page it sits under. */
export function pageOf(pathname: string): Page | undefined {
  return (
    pageFor(pathname) ??
    pages.find(
      (page) => page.href !== "/" && pathname.startsWith(`${page.href}/`)
    )
  );
}

/**
 * The film's frame for a path, counted from 1 in catalogue order, and the
 * page the lever advances to: the next in the catalogue, round to Home.
 */
export function frameOf(pathname: string): {
  frame: number;
  page: Page | undefined;
  next: Page;
} {
  const page = pageOf(pathname);
  const index = page ? pages.indexOf(page) : -1;
  return {
    frame: index + 1,
    page,
    next: pages[(index + 1) % pages.length] ?? HOME,
  };
}
