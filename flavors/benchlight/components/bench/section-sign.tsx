import { signFor, type SignSource } from "@/flavors/benchlight/lib/neon/sign";
import { cn } from "@/flavors/benchlight/lib/utils";

import { SignDrawing } from "./sign-drawing";

/**
 * Each section of the shop has its own small sign over the door: a word
 * bent like any job, in its own gas, from the same model.
 */
const SECTIONS = {
  about: { name: "about", status: "maintained", stack: 2, featured: false },
  ask: { name: "ask", status: "active", stack: 3, featured: false },
  lab: { name: "lab", status: "archived", stack: 3, featured: false },
  now: { name: "now", status: "wip", stack: 5, featured: false },
  work: { name: "work", status: "active", stack: 2, featured: true },
  lost: { name: "404", status: "active", stack: 3, featured: false },
} satisfies Record<string, Omit<SignSource, "slug">>;

export type Section = keyof typeof SECTIONS;

export function SectionSign({
  section,
  className,
}: {
  section: Section;
  className?: string;
}) {
  const sign = signFor({ ...SECTIONS[section], slug: `section-${section}` }, 0);
  return (
    <figure aria-hidden className={cn("bn-section-sign", className)}>
      <span className="bn-plate relative block aspect-[5/2]">
        <SignDrawing
          sign={sign}
          uid={`section-${section}`}
          className="absolute top-[8%] left-[8%] h-[78%] w-[84%]"
        />
        <span className="bn-plate-no">
          {sign.fill.gas}, {sign.diameter} mm
        </span>
      </span>
    </figure>
  );
}
