import { cn } from "@/flavors/calibre/lib/utils";

import { SiteIdentityText } from "@/components/semantic/identity/site-identity";

/**
 * The word on the bench, in Calibre's own finish: the name set in Bodoni
 * and grained with perlage (the dots the particles become), cut into a
 * guilloché caseback, with the loupe resting on its first letters. Shown
 * while the scene loads, without WebGL, and with motion paused.
 */
export function SignatureFieldFallback({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "lab-caseback @container relative grid size-full place-items-center overflow-hidden",
        className
      )}
    >
      <span className="lab-perlage font-display text-[24cqw] leading-none select-none">
        <SiteIdentityText field="shortName" />
      </span>
      <span aria-hidden className="lab-loupe" />
    </div>
  );
}
