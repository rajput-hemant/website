import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** What the page is in the label's catalogue, set above its title. */
  job: string;
};

/**
 * The label, page by page. The header lists the first four after home; the
 * rest are reached from the footer and ⌘K.
 */
export const pages: readonly Page[] = [
  { href: "/", label: "Home", key: "h", job: "The label" },
  { href: "/projects", label: "Projects", key: "1", job: "Catalogue" },
  { href: "/work", label: "Experience", key: "2", job: "Discography" },
  { href: "/lab", label: "Lab", key: "3", job: "Outtakes" },
  { href: "/about", label: "About", key: "4", job: "Liner notes" },
  { href: "/now", label: "Now", key: "5", job: "Now playing" },
  { href: "/ask", label: "Ask", key: "6", job: "Correspondence" },
  { href: "/resume", label: "Resume", key: "7", job: "One-sheet" },
];

/** Primary navigation, in display order. */
export const nav = pages.slice(1, 5);

/** The footer's other pages. */
export const more = pages.slice(5);

/** The kicker a page sets above its title: "Catalogue", "Discography". */
export function jobOf(href: string): string {
  return pages.find((page) => page.href === href)?.job ?? "";
}
