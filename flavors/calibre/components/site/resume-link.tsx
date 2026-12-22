"use client";

import Link from "next/link";
import { cn } from "@/flavors/calibre/lib/utils";

import { isActivePath, usePublicPathname } from "@/lib/public-pathname";

/** The header's Resume link: current on /resume, underlined in blued steel as the nav is. */
export function ResumeLink({ className }: { className?: string }) {
  const pathname = usePublicPathname();
  return (
    <Link
      href="/resume"
      aria-current={isActivePath(pathname, "/resume") ? "page" : undefined}
      className={cn(
        "min-h-11 items-center px-2 spec text-spec-lg text-ink underline decoration-transparent decoration-1 underline-offset-[0.55em] transition-[color,text-decoration-color] duration-(--duration-ui) aria-[current=page]:decoration-steel fine:hover:text-steel",
        className
      )}
    >
      Resume
    </Link>
  );
}
