import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** What the page is in the herbarium: the word on its cabinet tab. */
  job: string;
};

/**
 * The herbarium, page by page, in the order the cabinet's index tabs run
 * down its edge. Every page has a tab; ⌘K and `g` reach them too.
 */
export const pages: readonly Page[] = [
  { href: "/", label: "Home", key: "h", job: "Flora" },
  { href: "/projects", label: "Projects", key: "1", job: "The key" },
  { href: "/work", label: "Experience", key: "2", job: "Field record" },
  { href: "/lab", label: "Lab", key: "3", job: "Glasshouse" },
  { href: "/about", label: "About", key: "4", job: "The collector" },
  { href: "/now", label: "Now", key: "5", job: "This season" },
  { href: "/ask", label: "Ask", key: "6", job: "Letters" },
  { href: "/resume", label: "Resume", key: "7", job: "Vitae" },
];

/** The word on a page's tab, by its path. */
export const jobOf = (href: string) =>
  pages.find((page) => page.href === href)?.job ?? "";
