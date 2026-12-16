import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** The sheet number, printed beside the label. */
  n: string;
};

/**
 * The sheets of the broadside, in order. The header prints the four with a
 * number; the rest are reached from the footer and ⌘K.
 */
export const pages = [
  { href: "/", label: "Home", key: "h", n: "00" },
  { href: "/projects", label: "Projects", key: "1", n: "01" },
  { href: "/work", label: "Experience", key: "2", n: "02" },
  { href: "/lab", label: "Lab", key: "3", n: "03" },
  { href: "/about", label: "About", key: "4", n: "04" },
  { href: "/now", label: "Now", key: "5", n: "05" },
  { href: "/ask", label: "Ask", key: "6", n: "06" },
  { href: "/resume", label: "Resume", key: "7", n: "07" },
] as const satisfies readonly Page[];

/** Primary navigation, in display order. */
export const nav = pages.slice(1, 5);

/** The footer's other pages. */
export const more = pages.slice(5);
