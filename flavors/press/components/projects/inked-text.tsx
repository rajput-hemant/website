import Link from "next/link";
import { ExternalLink } from "@/flavors/press/components/ui/external-link";
import type { Ink } from "@/flavors/press/lib/proof";
import {
  INK_MARK,
  inkBlocks,
  inkSegments,
} from "@/flavors/press/lib/separations";
import { cn } from "@/flavors/press/lib/utils";
import { PortableText, type PortableTextComponents } from "@portabletext/react";

import type { RichText as RichTextValue } from "@/lib/data/types";
import { isInternalHref, safeHref } from "@/lib/safe-href";

const linkHref = (value: unknown): string =>
  typeof value === "object" && value !== null && "href" in value
    ? (safeHref(value.href) ?? "")
    : "";

const word = (ink: Ink) =>
  function InkWord({ children }: { children: React.ReactNode }) {
    return (
      <span data-ink={ink} className="proof-word">
        {children}
      </span>
    );
  };

const components: PortableTextComponents = {
  marks: {
    [INK_MARK.p1]: word("p1"),
    [INK_MARK.p2]: word("p2"),
    [INK_MARK.both]: word("both"),
    link: ({ value, children }) => {
      const href = linkHref(value);
      if (!href) return <>{children}</>;
      return isInternalHref(href) ? (
        <Link
          href={href}
          className="underline decoration-pink decoration-2 underline-offset-[0.22em] fine:hover:decoration-blue"
        >
          {children}
        </Link>
      ) : (
        <ExternalLink href={href} arrow={false}>
          {children}
        </ExternalLink>
      );
    },
    code: ({ children }) => (
      <code className="bg-shade px-1 font-mono text-[0.85em] [font-stretch:75%]">
        {children}
      </code>
    ),
  },
};

/**
 * A note's copy as the proof prints it: the same text as `RichText`, with
 * every tool it names set in its plate's ink, so each plate key gives a
 * different reading of the same words.
 */
export function InkedText({
  value,
  stack,
  className,
}: {
  value: RichTextValue;
  stack: readonly string[];
  className?: string;
}) {
  if (value.length === 0) return null;
  return (
    <div className={cn("max-w-[62ch] [&_p+p]:mt-4", className)}>
      <PortableText value={inkBlocks(value, stack)} components={components} />
    </div>
  );
}

/** A plain line (a note's heading) with its named tools inked. */
export function InkedLine({
  text,
  stack,
}: {
  text: string;
  stack: readonly string[];
}) {
  return inkSegments(text, stack).map((part, i) =>
    part.ink ? (
      <span key={i} data-ink={part.ink} className="proof-word">
        {part.text}
      </span>
    ) : (
      part.text
    )
  );
}
