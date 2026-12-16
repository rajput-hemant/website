import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** The plate number set above the page title, or null for the index. */
  plate: number | null;
  /** The page's quiet second name, in the micro type above its title. */
  note: string;
  /** In the header's primary navigation. */
  primary: boolean;
};

/**
 * The edition, page by page. Each page is a plate on the bench; the header
 * lists the four primary plates, and the footer and ⌘K reach the rest.
 */
export const pages: readonly Page[] = [
  {
    href: "/",
    label: "Index",
    key: "h",
    plate: null,
    note: "Index",
    primary: false,
  },
  {
    href: "/projects",
    label: "Projects",
    key: "1",
    plate: 1,
    note: "Plates",
    primary: true,
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    plate: 2,
    note: "Prescription",
    primary: true,
  },
  {
    href: "/lab",
    label: "Lab",
    key: "3",
    plate: 3,
    note: "Bench",
    primary: true,
  },
  {
    href: "/about",
    label: "About",
    key: "4",
    plate: 4,
    note: "Colophon",
    primary: true,
  },
  {
    href: "/now",
    label: "Now",
    key: "5",
    plate: 5,
    note: "Log",
    primary: false,
  },
  {
    href: "/ask",
    label: "Ask",
    key: "6",
    plate: 6,
    note: "Correspondence",
    primary: false,
  },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    plate: 7,
    note: "Data sheet",
    primary: false,
  },
];

/** Primary navigation, in display order. */
export const nav = pages.filter((page) => page.primary);

/** The footer's other pages. */
export const more = pages.filter(
  (page) => !page.primary && page.plate !== null
);
