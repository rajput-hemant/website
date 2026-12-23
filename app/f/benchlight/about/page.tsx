import type { Metadata } from "next";
import Link from "next/link";
import { Bench } from "@/flavors/benchlight/components/bench/bench";
import { ShopHead } from "@/flavors/benchlight/components/shop/shop-head";
import { CopyEmail } from "@/flavors/benchlight/components/site/copy-email";
import { Page } from "@/flavors/benchlight/components/site/page";
import { ExternalLink } from "@/flavors/benchlight/components/ui/external-link";
import { RichText } from "@/flavors/benchlight/components/ui/rich-text";
import { signFor, type SignSource } from "@/flavors/benchlight/lib/neon/sign";

import { sitePage } from "@/content/site";
import { getEducation, getProfile, getSkills } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

const years = (start: number | undefined, end: number) =>
  start && start !== end ? `${start} to ${end}` : String(end);

/**
 * The bender, written up as a job ticket clipped to the bench: who and
 * where, the brief in their own words, the materials they work in, their
 * training, and a tear-off stub with where to send the next job.
 */
export default async function AboutPage() {
  const [profile, skills, education] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
  ]);
  const total = skills.reduce((sum, group) => sum + group.items.length, 0);
  // On the bench: the bender's own name, half bent, in neon (the trade's
  // first colour), in a bore chosen by the groups of materials worked in.
  const own: SignSource = {
    slug: "bender",
    name: profile.name,
    status: "active",
    stack: skills.length,
    featured: false,
  };

  return (
    <Page className="bn-bench-top">
      <div className="mx-auto grid w-full max-w-[96rem] items-end gap-x-12 gap-y-8 px-gutter pt-[clamp(2rem,1rem+3vw,4rem)] lg:grid-cols-12">
        <ShopHead
          sign="about"
          line={["About the bender", profile.location]}
          title={page.title}
          lede={page.description}
          className="px-0! pt-0! lg:col-span-5 lg:pb-6"
        />
        <Bench
          sources={[own]}
          signs={[signFor(own, 0)]}
          focus={0}
          route="about"
          number={1}
          bend="the name"
          className="lg:col-span-7"
        />
      </div>

      <div className="mx-auto mt-[clamp(2.5rem,2rem+2vw,4rem)] w-full max-w-[96rem] px-gutter">
        <article
          aria-labelledby="ticket-name"
          className="bn-ticket-sheet bn-job-ticket"
        >
          <div className="bn-ticket-main">
            <header className="bn-ticket-head">
              <p className="bn-ticket-kind">Job ticket</p>
              <h2 id="ticket-name" className="bn-ticket-who">
                {profile.name}
              </h2>
              <p className="bn-ticket-what">{profile.headline}</p>
            </header>

            <dl className="bn-ticket-fields">
              <div>
                <dt>Based in</dt>
                <dd>{profile.location}</dd>
              </div>
              <div>
                <dt>Materials</dt>
                <dd>
                  {total} in {skills.length} groups
                </dd>
              </div>
              {profile.availability ? (
                <div className="sm:col-span-2">
                  <dt>Taking work</dt>
                  <dd>{profile.availability}</dd>
                </div>
              ) : null}
            </dl>

            <section aria-labelledby="brief-heading" className="bn-ticket-part">
              <h3 id="brief-heading" className="bn-ticket-label">
                The brief
              </h3>
              <RichText value={profile.bio} className="bn-ticket-brief" />
            </section>

            {skills.length > 0 ? (
              <section
                aria-labelledby="materials-heading"
                className="bn-ticket-part"
              >
                <h3 id="materials-heading" className="bn-ticket-label">
                  Materials, ticked
                </h3>
                <dl className="bn-ticket-checks">
                  {skills.map((group) => (
                    <div key={group.id}>
                      <dt>{group.title}</dt>
                      <dd>
                        <ul>
                          {group.items.map((item) => (
                            <li key={item}>{item}</li>
                          ))}
                        </ul>
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            ) : null}

            {education.length > 0 ? (
              <section
                aria-labelledby="training-heading"
                className="bn-ticket-part"
              >
                <h3 id="training-heading" className="bn-ticket-label">
                  Training
                </h3>
                <ol className="bn-ticket-rows">
                  {education.map((entry) => (
                    <li key={entry.id}>
                      <span className="bn-ticket-when">
                        {years(entry.startYear, entry.endYear)}
                      </span>
                      <span>
                        <b className="font-medium">{entry.degree}</b>
                        <span className="block">
                          {entry.institution}, {entry.location}
                        </span>
                      </span>
                      {entry.score ? (
                        <span className="bn-ticket-when sm:text-right">
                          {entry.score}
                        </span>
                      ) : null}
                    </li>
                  ))}
                </ol>
              </section>
            ) : null}
          </div>

          <section aria-labelledby="stub-heading" className="bn-ticket-stub">
            <h3 id="stub-heading" className="bn-ticket-label">
              Stub: send the next job to
            </h3>
            <ul className="mt-3 grid gap-1">
              <li>
                <a
                  href={`mailto:${profile.email}`}
                  className="bn-ticket-link [overflow-wrap:anywhere]"
                >
                  {profile.email}
                </a>
                <div>
                  <CopyEmail
                    email={profile.email}
                    className="bn-ticket-link bn-ticket-quiet"
                  />
                </div>
              </li>
              {profile.links.map((link) => (
                <li key={link.url}>
                  <ExternalLink href={link.url} className="bn-ticket-link">
                    {link.label}
                  </ExternalLink>
                </li>
              ))}
              <li>
                <Link href="/resume" className="bn-ticket-link">
                  Resume
                </Link>
              </li>
              <li>
                <Link href="/ask" className="bn-ticket-link">
                  Ask in public
                </Link>
              </li>
            </ul>
          </section>
        </article>
      </div>
    </Page>
  );
}
