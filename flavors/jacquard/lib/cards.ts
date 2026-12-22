import { cards } from "@/flavors/jacquard/content";

/**
 * Whether `pathname` is `href` or under it. The same test as
 * `isActivePath` in lib/public-pathname, kept here because that module
 * pulls in a client hook and this one runs in server components too.
 */
const under = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** The four holes a card is punched with: its number in binary, high bit first. */
export function holes(n: number): boolean[] {
  return [8, 4, 2, 1].map((bit) => (n & bit) !== 0);
}

/** The card a path belongs to: its own page, or the section it sits under; -1 for none. */
export function cardIndexFor(pathname: string): number {
  // Home only matches itself; every other card matches its pages below it.
  for (let i = cards.length - 1; i >= 0; i--) {
    const card = cards[i];
    if (card && under(pathname, card.href)) return i;
  }
  return -1;
}
