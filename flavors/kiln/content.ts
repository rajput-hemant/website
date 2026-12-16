import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** What the page is in the studio, set above its title. */
  room: string;
  /** In the header's four, or reached from the footer and ⌘K. */
  primary: boolean;
};

/**
 * The studio, page by page. The header shows the four primary pages; the
 * rest are reached from the footer and ⌘K.
 */
export const pages: readonly Page[] = [
  { href: "/", label: "Home", key: "h", room: "The catalogue", primary: false },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    room: "The pieces",
    primary: true,
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    room: "Kiln log",
    primary: true,
  },
  { href: "/lab", label: "Lab", key: "3", room: "Test tiles", primary: true },
  {
    href: "/about",
    label: "About",
    key: "4",
    room: "The studio",
    primary: true,
  },
  {
    href: "/now",
    label: "Now",
    key: "5",
    room: "On the wheel",
    primary: false,
  },
  { href: "/ask", label: "Ask", key: "6", room: "Enquiries", primary: false },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    room: "Curriculum",
    primary: false,
  },
];

/** Primary navigation, in display order. */
export const nav = pages.filter((page) => page.primary);

/** The footer's other pages. */
export const more = pages.filter((page) => !page.primary && page.href !== "/");

/** The room name for a path, for page headers. */
export const roomOf = (href: string) =>
  pages.find((page) => page.href === href)?.room ?? "";
