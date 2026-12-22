import type { Metadata } from "next";
import Link from "next/link";
import { Hero } from "@/flavors/press/components/home/hero";
import { LatestProof } from "@/flavors/press/components/home/latest-proof";
import { ProofCard } from "@/flavors/press/components/projects/proof-card";
import { SheetRule } from "@/flavors/press/components/sheet/sheet-rule";
import { Page } from "@/flavors/press/components/site/page";
import { Container } from "@/flavors/press/components/ui/container";
import { PressLog } from "@/flavors/press/components/work/press-log";
import { pressLog, signatureOf } from "@/flavors/press/lib/proof";

import {
  getExperience,
  getNow,
  getProfile,
  getProjects,
  getQuestions,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSiteIdentity();
  return pageMetadata({
    description: site.description,
    path: "/",
  });
}

const SELECTED = 4;

/**
 * Sheet 1, the title sheet: the headline in two plates and the press, then
 * the parts of the run set on rules like every inner sheet (the press log,
 * four signatures, the latest proof), each naming the sheet it comes from.
 */
export default async function HomePage() {
  const [profile, experience, projects, now, questions, skills] =
    await Promise.all([
      getProfile(),
      getExperience(),
      getProjects(),
      getNow(),
      getQuestions({ page: 1, pageSize: 1 }),
      getSkills(),
    ]);
  const log = pressLog(experience, new Date());
  const selected = projects.filter((p) => p.featured).slice(0, SELECTED);
  const current = experience.find((role) => !role.endDate);

  return (
    <Page>
      <Hero profile={profile} current={current} skills={skills} />

      <Container className="mt-part">
        <section aria-labelledby="log-heading">
          <SheetRule
            id="log-heading"
            title="Experience"
            note="Sheet 03 / Press log"
            action={
              <Link
                href="/work"
                className="inline-flex min-h-11 items-center font-bold underline decoration-pink decoration-2 underline-offset-[0.3em] fine:hover:decoration-blue"
              >
                The full press log
              </Link>
            }
          />
          <PressLog
            className="mt-6"
            log={log}
            hrefFor={(id) => `/work#${id}`}
          />
        </section>
      </Container>

      <Container className="mt-part">
        <section aria-labelledby="projects-heading">
          <SheetRule
            id="projects-heading"
            title="Selected projects"
            note={
              <>
                Sheet 02 / Signatures &nbsp;&nbsp;
                <b className="font-semibold text-ink">
                  {selected.length} of {projects.length}
                </b>{" "}
                on this sheet
              </>
            }
          />
          <p className="mt-3 slug">
            In print = maintained &nbsp;/&nbsp; Proofing = in progress
            &nbsp;/&nbsp; Out of print = archived
          </p>
          <ul className="mt-12 grid gap-x-16 gap-y-16 px-3.5 md:grid-cols-2">
            {selected.map((project) => (
              <li key={project.id}>
                <ProofCard
                  project={project}
                  sig={signatureOf(projects, project.slug)}
                />
              </li>
            ))}
          </ul>
          <div className="mt-20 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-4">
            <span className="slug">
              Each signature opens as its separations: P1, P2, both in register
            </span>
            <Link
              href="/projects"
              className="inline-flex min-h-11 items-center font-bold underline decoration-pink decoration-2 underline-offset-[0.3em] fine:hover:decoration-blue"
            >
              All {projects.length} projects
            </Link>
          </div>
        </section>
      </Container>

      <Container className="mt-part">
        <LatestProof
          now={now}
          question={questions.items[0] ?? null}
          number={questions.total}
        />
      </Container>
    </Page>
  );
}
