import { indexCards } from "@/flavors/herbarium/lib/card-index";

import { formatMonthYear } from "@/lib/format";
import type { ResumeData } from "@/lib/resume/load";

import { CardDrawer } from "./card-drawer";

/**
 * The card index beside the fair copy: every line of the vitae on its own
 * card in a drawer (`lib/card-index.ts`), flicked through by `CardDrawer`.
 * Server built; the drawer is the only script. Screen only: the vitae is
 * what prints.
 */
export function CardIndex({
  experience,
  projects,
  skills,
  education,
}: Pick<ResumeData, "experience" | "projects" | "skills" | "education">) {
  const cards = indexCards({
    experience: experience.map((role) => ({
      id: role.id,
      company: role.company,
      title: role.title,
      dates: {
        start: formatMonthYear(role.startDate),
        end: role.endDate ? formatMonthYear(role.endDate) : "now",
      },
    })),
    projects,
    skills,
    education,
  });
  if (cards.length === 0) return null;
  return <CardDrawer cards={cards} />;
}
