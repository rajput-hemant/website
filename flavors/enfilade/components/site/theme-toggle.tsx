"use client";

import { setPrefs } from "@/flavors/enfilade/lib/prefs-store";
import { cn } from "@/flavors/enfilade/lib/utils";

import { useRootData } from "@/components/semantic/use-root-data";

/**
 * The house lights: up for the daylit galleries, down for after hours, when
 * only the works keep their spotlights. The label names where it takes you;
 * the choice is saved and wins over the OS.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useRootData("theme", "dark") === "dark";
  return (
    <button
      data-haptic-switch
      type="button"
      data-voice="latch"
      aria-label={
        dark
          ? "Raise the house lights (light theme)"
          : "Dim the galleries (dark theme)"
      }
      title={dark ? "House lights up" : "After hours"}
      onClick={() => setPrefs({ theme: dark ? "light" : "dark" })}
      className={cn(
        "group/toggle press inline-flex min-h-11 min-w-11 items-center justify-center gap-2 px-2 text-soft transition-[color,scale] duration-(--duration-ui) fine:hover:text-ink",
        className
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 20 20"
        className="size-5 fill-none stroke-current stroke-[1.3]"
      >
        <path d="M7 2.5h6l-1 4H8z" />
        <path
          d="M8 6.5 3.5 17.5h13L12 6.5"
          className={cn(
            "stroke-none transition-opacity duration-(--duration-ui)",
            dark ? "fill-current opacity-25" : "fill-current opacity-0"
          )}
        />
        <path d="M3.5 17.5h13" />
      </svg>
      <span
        aria-hidden
        className="smallcaps whitespace-nowrap text-inherit max-xl:hidden"
      >
        {dark ? "Lights up" : "After hours"}
      </span>
    </button>
  );
}
