import type { NavItem } from "@/content/site";

export type Page = NavItem & {
  /** `g` then this key jumps to the page. */
  key: string;
  /** What the page is in the exhibition, set above its title. */
  room: string;
  /** Its gallery numeral on the floor plan, or null for a page off the plan. */
  gallery: string | null;
};

/**
 * The exhibition, room by room. The header hangs the four galleries with
 * their numerals; the rest are reached from the footer and ⌘K.
 */
export const pages = [
  { href: "/", label: "Home", key: "h", room: "Entrance", gallery: null },
  {
    href: "/projects",
    label: "Works",
    key: "1",
    room: "Catalogue of works",
    gallery: "I",
  },
  {
    href: "/work",
    label: "Experience",
    key: "2",
    room: "Chronology",
    gallery: "II",
  },
  {
    href: "/lab",
    label: "Lab",
    key: "3",
    room: "Project space",
    gallery: "III",
  },
  {
    href: "/about",
    label: "About",
    key: "4",
    room: "Statement",
    gallery: "IV",
  },
  {
    href: "/now",
    label: "Now",
    key: "5",
    room: "Currently on view",
    gallery: null,
  },
  { href: "/ask", label: "Ask", key: "6", room: "Visitor book", gallery: null },
  {
    href: "/resume",
    label: "Resume",
    key: "7",
    room: "Curriculum vitae",
    gallery: null,
  },
] as const satisfies readonly Page[];

type OnThePlan = (typeof pages)[number] & { gallery: string };

/** Primary navigation, in display order: the four galleries. */
export const nav = pages.filter(
  (page): page is OnThePlan => page.gallery !== null
);

/** The footer's other pages. */
export const more = pages.slice(5);
