"use client";

import type * as React from "react";
import Link from "next/link";
import { frameOf, nav } from "@/flavors/fiducial/content";
import { pad2 } from "@/flavors/fiducial/lib/collection";
import { cn, cssVars } from "@/flavors/fiducial/lib/utils";

import { usePublicPathname } from "@/lib/public-pathname";
import { forwardTypes } from "@/lib/showcase/view-transition";

export const isActive = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** Where each primary page sits on the gate: top left, top right, bottom left, bottom right. */
const CORNERS: readonly string[] = ["tl", "tr", "bl", "br"];

/** A fiducial cross, as etched on the chamber glass. */
function Cross({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden
      focusable="false"
      className={cn("fd-cross", className)}
    >
      <path d="M8 1v14M1 8h14" />
      <circle cx="8" cy="8" r="2.6" />
    </svg>
  );
}

const DIGITS = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];

/** Two figures on wheels, as a frame counter turns them. */
function Counter({ value }: { value: number }) {
  return (
    <span aria-hidden className="fd-counter">
      {pad2(value)
        .split("")
        .map((digit, i) => (
          <span key={i} className="fd-counter-wheel">
            <span
              className="fd-counter-strip"
              style={cssVars({ "--digit": digit })}
            >
              {DIGITS.map((d) => (
                <span key={d}>{d}</span>
              ))}
            </span>
          </span>
        ))}
    </span>
  );
}

/**
 * The gate the film runs through: the four primary pages at its four
 * fiducial crosses (the current one ringed in pencil), the roll and frame
 * the reader is on in the middle, and the lever that pulls the film on to
 * the next page. A plain `<nav>` landmark holds the links.
 */
export function NavGate({
  roll,
  className,
  children,
}: {
  roll: number;
  className?: string;
  /** The tools that ride in the gate's middle on wide screens. */
  children?: React.ReactNode;
}) {
  const pathname = usePublicPathname();
  const { frame, next } = frameOf(pathname);
  return (
    <div className={cn("fd-gate", className)}>
      <nav aria-label="Primary" className="fd-gate-nav">
        <ul>
          {nav.map((item, i) => {
            const current = isActive(pathname, item.href);
            return (
              <li key={item.href} data-corner={CORNERS[i] ?? "tl"}>
                <Link
                  href={item.href}
                  aria-current={current ? "page" : undefined}
                  className="fd-gate-link"
                >
                  <Cross />
                  <span className="fd-gate-label">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="fd-gate-middle">
        <p className="fd-gate-count">
          <span className="sr-only">
            Roll {roll}, frame {frame}
          </span>
          <span aria-hidden>R{roll}</span>
          <span aria-hidden className="fd-gate-frame">
            Fr <Counter value={frame} />
          </span>
        </p>
        <Link
          href={next.href}
          transitionTypes={forwardTypes()}
          data-voice="draught"
          className="fd-lever"
          title={`Advance the film to ${next.label}`}
        >
          <span className="sr-only">Advance the film to {next.label}</span>
          <svg viewBox="0 0 28 28" aria-hidden focusable="false">
            <circle cx="6" cy="20" r="3.2" className="fd-lever-hub" />
            <path d="M6 20 22 8" className="fd-lever-arm" />
            <circle cx="22" cy="8" r="3.6" className="fd-lever-knob" />
          </svg>
          <span aria-hidden className="fd-lever-next">
            {next.label}
          </span>
        </Link>
        {children}
      </div>
    </div>
  );
}
