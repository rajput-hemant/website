import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/darkroom/components/site/page";
import { Container } from "@/flavors/darkroom/components/ui/container";
import { ExternalLink } from "@/flavors/darkroom/components/ui/external-link";
import { RichText } from "@/flavors/darkroom/components/ui/rich-text";
import { ROLL, STOCK } from "@/flavors/darkroom/lib/roll";
import { sleevePage, type SleeveFrame } from "@/flavors/darkroom/lib/sleeve";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getProfile,
  getProjects,
  getSkills,
} from "@/lib/data";
import { orderProjectsForCatalog } from "@/lib/data/project-order";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const KIND: Record<SleeveFrame["kind"], string> = {
  school: "School",
  role: "Role",
  frame: "Frame",
};

/**
 * A page from the negative file: the bio on the binder's index card, then a
 * glassine sleeve page with one pocket per period of life, its strip of
 * negatives filed inside and the period written on the pocket in pen.
 * Pointing at a strip draws it up out of its pocket. The skills are the
 * chemistry listed on the card, and the address is where to return the file.
 */
export default async function AboutPage() {
  const [profile, skills, education, experience, projects] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getExperience(),
    getProjects(),
  ]);
  const strips = sleevePage(
    education,
    experience,
    orderProjectsForCatalog(projects)
  );
  const [first = ""] = profile.name.split(" ");
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <Page>
      <Container className="pt-[clamp(1.5rem,1rem+2vw,3rem)]">
        <section
          aria-labelledby="about-title"
          className="index-card develop-in grid gap-x-12 gap-y-6 rounded-[2px] px-[clamp(1.25rem,0.6rem+3vw,3.5rem)] pt-6 pb-[clamp(1.75rem,1rem+2vw,3rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]"
        >
          <div>
            <p className="edge">
              Negative file <span aria-hidden>/</span> Roll {ROLL}{" "}
              <span aria-hidden>/</span> {STOCK}
            </p>
            <h1 id="about-title" className="mt-4 -ml-[0.04em] text-title">
              {page.title}
            </h1>
            <dl className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-line pt-4">
              <div>
                <dt className="edge">Printed in</dt>
                <dd className="mt-1 font-semibold">{profile.location}</dd>
              </div>
              <div>
                <dt className="edge">On the shelf</dt>
                <dd className="mt-1 font-semibold">{total} skills</dd>
              </div>
            </dl>
          </div>
          <div>
            <h2 className="edge">Written on the card</h2>
            <RichText
              value={profile.bio}
              className="mt-4 max-w-[44ch] text-[clamp(1.25rem,1rem+0.9vw,1.875rem)] leading-[1.25] font-medium tracking-[-0.02em]"
            />
            <p
              aria-hidden
              className="mt-6 -rotate-2 hand text-[1rem] leading-10"
            >
              {first}, roll {ROLL}
            </p>
          </div>
        </section>

        <section aria-labelledby="sleeve-heading" className="mt-section">
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5">
            <h2 id="sleeve-heading" className="text-h2">
              The sleeve page
            </h2>
            <p className="edge">{strips.length} pockets, filed oldest first</p>
          </div>
          <ol className="sleeve-page grid grid-cols-[minmax(0,1fr)] gap-3 rounded-[2px] p-[clamp(0.75rem,0.4rem+1.4vw,1.75rem)]">
            {strips.map((strip) => (
              <li
                key={strip.period}
                className="sleeve-pocket grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-2 md:grid-cols-[10rem_minmax(0,1fr)]"
              >
                <div className="pocket-label">
                  <h3 className="text-[clamp(1.5rem,1.2rem+1vw,2rem)] leading-none tracking-[-0.03em]">
                    {strip.period}
                  </h3>
                  <p className="mt-1.5 text-sm text-soft">{strip.note}</p>
                </div>
                <div className="pocket min-w-0">
                  {/* Focusable, so a strip wider than a phone scrolls from
                      the keyboard even when its frames are not links. */}
                  <ol
                    tabIndex={0}
                    aria-label={`The strip filed for ${strip.period}`}
                    className="pocket-strip perfs grid auto-cols-[minmax(10.5rem,13rem)] grid-flow-col gap-x-1.5 overflow-x-auto px-2 py-6.5 md:auto-cols-[minmax(0,13rem)]"
                  >
                    {strip.frames.map((frame) => {
                      const body = (
                        <>
                          <span className="edge text-[0.6875rem] text-img-hi opacity-80">
                            {KIND[frame.kind]}
                            <span className="sr-only">:</span>
                          </span>
                          <span className="grid gap-1">
                            <span className="text-[1.0625rem] leading-tight font-bold tracking-[-0.02em]">
                              {frame.title}
                            </span>
                            <span className="line-clamp-2 text-[0.8125rem] leading-snug">
                              {frame.detail}
                            </span>
                          </span>
                        </>
                      );
                      const cls =
                        "grid aspect-[3/2] min-h-28 content-between bg-img-lo p-3 text-img-hi";
                      return (
                        <li key={frame.key} className="min-w-0">
                          {frame.href ? (
                            <Link
                              href={frame.href}
                              className={`${cls} ring-grease transition-shadow duration-(--duration-ui) fine:hover:ring-2`}
                            >
                              {body}
                            </Link>
                          ) : (
                            <span className={cls}>{body}</span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                  <span aria-hidden className="glassine" />
                </div>
              </li>
            ))}
          </ol>
        </section>

        {skills.length > 0 ? (
          <section
            id="index-card"
            aria-labelledby="shelf-heading"
            className="mt-section grid gap-x-12 gap-y-6 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]"
          >
            <div>
              <p className="edge">On the shelf</p>
              <h2 id="shelf-heading" className="mt-3 text-h2">
                Chemistry
              </h2>
              <p className="mt-4 max-w-[30ch] text-soft">
                {total} bottles on {skills.length} shelves, every one in use.
              </p>
            </div>
            <dl className="shelf grid">
              {skills.map((group) => (
                <div
                  key={group.id}
                  className="grid gap-x-6 gap-y-1 border-b border-line py-4 md:grid-cols-[12rem_minmax(0,1fr)]"
                >
                  <dt className="text-lead font-semibold">{group.title}</dt>
                  <dd className="shelf-row">
                    {group.items.map((item) => (
                      <span key={item} className="bottle">
                        <span className="bottle-label">{item}</span>
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ) : null}

        <section
          aria-labelledby="return-heading"
          className="return-label mt-section grid gap-x-10 gap-y-4 rounded-[2px] px-[clamp(1.25rem,0.6rem+3vw,3rem)] py-7 md:grid-cols-[auto_minmax(0,1fr)] md:items-center"
        >
          <h2 id="return-heading" className="edge">
            If found, return to
          </h2>
          {/* An address, not a second copy of the footer's email: the mail
              link and Copy email sit at the foot of every page. On paper,
              where the footer is dropped, the address is written in. */}
          <div className="grid gap-x-8 gap-y-3 md:grid-cols-[auto_minmax(0,1fr)] md:items-center">
            <p className="grid leading-tight">
              <span className="text-[clamp(1.25rem,1rem+0.8vw,1.625rem)] font-semibold">
                {profile.name}
              </span>
              <span className="text-soft">{profile.location}</span>
              <span className="hidden print:block">{profile.email}</span>
            </p>
            <ul className="flex flex-wrap items-center gap-x-8 gap-y-1">
              {profile.links.map((link) => (
                <li key={link.url}>
                  <ExternalLink
                    href={link.url}
                    className="inline-flex min-h-11 items-center gap-1 font-semibold"
                  >
                    {link.label}
                  </ExternalLink>
                </li>
              ))}
              <li>
                <Link
                  href="/resume"
                  className="inline-flex min-h-11 items-center font-semibold underline decoration-line-strong underline-offset-[0.2em] fine:hover:decoration-grease"
                >
                  The fibre print (resume)
                </Link>
              </li>
            </ul>
          </div>
        </section>
      </Container>
    </Page>
  );
}
