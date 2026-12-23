"use client";

import Link from "next/link";
import { orbit } from "@/flavors/device/lib/scene/orbit";
import { select, unitStore } from "@/flavors/device/lib/unit-store";

/**
 * A link to a program that also tunes the unit to it: pointing at the row
 * or focusing it turns the dial there, so the display and faders preview
 * the program before it is opened.
 */
export function ProgramLink({
  href,
  slug,
  className,
  children,
}: {
  href: string;
  slug: string;
  className?: string;
  children: React.ReactNode;
}) {
  const tune = () => {
    const index = unitStore
      .getState()
      .programs.findIndex((program) => program.slug === slug);
    if (index >= 0) select(index);
  };
  return (
    <Link
      href={href}
      onPointerEnter={(event) => {
        if (event.pointerType !== "mouse" || orbit.dragging) return;
        // A turn of the unit let go over this row is not a point at it.
        const landed = orbit.landed;
        if (landed && event.currentTarget.contains(landed)) return;
        tune();
      }}
      onPointerLeave={(event) => {
        const landed = orbit.landed;
        if (landed && event.currentTarget.contains(landed)) orbit.landed = null;
      }}
      onFocus={tune}
      className={className}
    >
      {children}
    </Link>
  );
}
