import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** What the page is in the product's documentation, set above its title. */
  part: string;
  /** Section number in the manual, shown before the label. */
  section: string;
};

/**
 * The product's documentation, page by page. The header lists the first
 * four after the overview; the rest are reached from the footer and ⌘K.
 */
export const pages = [
  { href: "/", label: "Overview", key: "h", part: "Overview", section: "00" },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    part: "Programs",
    section: "01",
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    part: "Revision history",
    section: "02",
  },
  { href: "/lab", label: "Lab", key: "3", part: "Prototypes", section: "03" },
  {
    href: "/about",
    label: "About",
    key: "4",
    part: "Datasheet",
    section: "04",
  },
  { href: "/now", label: "Now", key: "5", part: "Firmware", section: "05" },
  { href: "/ask", label: "Ask", key: "6", part: "Support", section: "06" },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    part: "Spec sheet",
    section: "07",
  },
] satisfies readonly Page[];

/** Primary navigation, in display order. */
export const nav = pages.slice(1, 5);

/** The footer's other pages. */
export const more = pages.slice(5);
