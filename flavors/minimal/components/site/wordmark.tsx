"use client";

import * as React from "react";
import Link from "next/link";
import type { CssVars } from "@/flavors/minimal/lib/css-vars";
import { cn } from "@/flavors/minimal/lib/utils";

import { useSiteIdentity } from "@/components/semantic/identity/site-identity";

/**
 * The identity mark: the name in Fraunces with soft, wonky forms. Letters are
 * split so the once-per-session entrance (see globals.css) can stagger them.
 */
/** A letter's place in the wordmark's stagger. */
const letterVar = (index: number): CssVars => ({ "--i": index });

export function Wordmark({
  className,
  onClick,
}: {
  className?: string;
  onClick?: () => void;
}) {
  const site = useSiteIdentity();
  const letters = Array.from(site.name);
  return (
    <Link
      href="/"
      {...(onClick !== undefined && { onClick })}
      className={cn(
        "wordmark inline-flex items-baseline rounded-sm text-[1.3125rem] leading-none text-foreground",
        className
      )}
    >
      <span className="sr-only">{site.name}</span>
      <span aria-hidden>
        {letters.map((letter, index) => (
          <span
            key={index}
            className="wordmark-letter"
            style={letterVar(index)}
          >
            {letter}
          </span>
        ))}
        <span
          className="wordmark-letter text-accent"
          style={letterVar(letters.length)}
        >
          .
        </span>
      </span>
    </Link>
  );
}
