import Link from "next/link";
import { cn } from "@/flavors/broadside/lib/utils";

/**
 * One half of a case study's foot: the previous project on the ground, the
 * next on a lime block. Without a neighbour it points back to the index.
 */
export function SiblingLink({
  direction,
  href,
  kicker,
  title,
}: {
  direction: "previous" | "next";
  href: string;
  kicker: string;
  title: string;
}) {
  const next = direction === "next";
  return (
    <Link
      href={href}
      data-cursor={next ? "Next" : "Back"}
      className={cn(
        "group grid min-h-40 content-between gap-6 py-6",
        next
          ? "bg-signal text-on-signal max-sm:px-4 sm:px-8 sm:text-right"
          : "sm:pr-8"
      )}
    >
      <span className={cn("meta", next && "text-on-signal")}>
        {next ? `${kicker} →` : `← ${kicker}`}
      </span>
      <span
        className={cn(
          "min-w-0 font-display text-h2 leading-[0.95] font-extrabold tracking-[-0.035em] [overflow-wrap:anywhere] underline decoration-transparent decoration-[0.06em] underline-offset-[0.12em] transition-[text-decoration-color] duration-(--duration-ui)",
          next
            ? "fine:group-hover:decoration-on-signal"
            : "fine:group-hover:decoration-signal-ink"
        )}
      >
        {title}
      </span>
    </Link>
  );
}
