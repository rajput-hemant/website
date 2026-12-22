import type { NavItem } from "@/content/site";

export type Channel = NavItem & {
  ch: string;
  /** The legend on the select bank's key, where the label is too long for a phone. */
  short: string;
};

/** The instrument's model plate: the owner's initials and the revision year. */
export function model(initials: string): string {
  return `${initials}-26`;
}

/**
 * Every page is a channel. 00 to 04 sit on the selector knob's five detents;
 * 05 to 07 are auxiliary channels reached from the footer and ⌘K.
 */
export const channels: readonly Channel[] = [
  { href: "/", label: "Home", ch: "00", short: "Home" },
  { href: "/projects", label: "Projects", ch: "01", short: "Projects" },
  { href: "/work", label: "Experience", ch: "02", short: "Work" },
  { href: "/lab", label: "Lab", ch: "03", short: "Lab" },
  { href: "/about", label: "About", ch: "04", short: "About" },
  { href: "/now", label: "Now", ch: "05", short: "Now" },
  { href: "/ask", label: "Ask", ch: "06", short: "Ask" },
  { href: "/resume", label: "Resume", ch: "07", short: "Resume" },
];

/** The selector's detents, in order: Home then the four primary channels. */
export const selector = channels.slice(0, 5);

/** Primary navigation keys in the header (01 to 04). */
export const nav = channels.slice(1, 5);

/** The channel a path belongs to (`/projects/x` is on 01), if any. */
export function channelFor(pathname: string): Channel | undefined {
  return channels.find(
    (entry) =>
      pathname === entry.href ||
      (entry.href !== "/" && pathname.startsWith(`${entry.href}/`))
  );
}

/** The rating plate's stack line: the tools the headline is built on. */
export const STACK = "TypeScript, React, Next.js, Node, React Native";
