import type { Metadata } from "next";
import { ContactPatch } from "@/flavors/surface/components/about/contact-patch";
import { patchMap } from "@/flavors/surface/components/about/patch-map";
import { SkillPatch } from "@/flavors/surface/components/about/skill-patch";
import { CopyEmail } from "@/flavors/surface/components/home/copy-email";
import {
  ChannelBody,
  ChannelHead,
  KnobModule,
  Rail,
} from "@/flavors/surface/components/site/channel-page";
import { Page } from "@/flavors/surface/components/site/page";
import { KeyLink, Legend } from "@/flavors/surface/components/ui/primitives";
import { RichText } from "@/flavors/surface/components/ui/rich-text";
import { model, STACK } from "@/flavors/surface/content";
import { cn } from "@/flavors/surface/lib/utils";

import { sitePage } from "@/content/site";
import {
  getEducation,
  getExperience,
  getProfile,
  getProjects,
  getSiteIdentity,
  getSkills,
} from "@/lib/data";
import { formatYearRange } from "@/lib/format";
import { pageMetadata } from "@/lib/metadata";

const page = sitePage("/about");

export function generateMetadata(): Promise<Metadata> {
  return pageMetadata(page);
}

function ManualSection({
  n,
  id,
  title,
  children,
  className,
}: {
  n: number;
  id: string;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      id={id}
      data-knob-item={n - 1}
      aria-labelledby={`${id}-title`}
      className={cn("grid gap-6 md:grid-cols-[9rem_minmax(0,1fr)]", className)}
    >
      <div className="seam-b flex items-baseline gap-3 pb-3 md:block md:border-0 md:pb-0 md:shadow-none">
        <p
          aria-hidden
          className="font-display text-h2 leading-none text-ink-3 tabular-nums"
        >
          {n}
        </p>
        <h2 id={`${id}-title`} className="legend md:mt-3">
          {title}
        </h2>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** The rating plate expanded into an operating manual: numbered sections, because manuals are. */
export default async function AboutPage() {
  const site = await getSiteIdentity();
  const [profile, skills, education, projects, roles] = await Promise.all([
    getProfile(),
    getSkills(),
    getEducation(),
    getProjects(),
    getExperience(),
  ]);

  const sections = [
    { id: "general", title: "General" },
    ...(skills.length > 0 ? [{ id: "patch-bay", title: "Patch bay" }] : []),
    ...(education.length > 0 ? [{ id: "education", title: "Education" }] : []),
    { id: "contact", title: "Contact" },
  ];
  const n = (id: string) =>
    sections.findIndex((section) => section.id === id) + 1;
  const social = profile.links.filter((link) => /^https?:/.test(link.url));

  return (
    <Page className="px-4 md:px-6 lg:px-12">
      <ChannelHead
        ch="04"
        name="About"
        aside="Back panel"
        title="About"
        lede={page.description}
      />
      <ChannelBody>
        <div className="grid min-w-0 gap-16">
          <ManualSection n={n("general")} id="general" title="General">
            <RichText
              value={profile.bio}
              className="text-lead leading-[1.4] font-medium"
            />
          </ManualSection>

          {skills.length > 0 && (
            <ManualSection
              n={n("patch-bay")}
              id="patch-bay"
              title="Patch bay"
              className="md:grid-cols-1"
            >
              <p className="mb-5 max-w-[52ch] text-ink-2">
                Every skill is a jack. Plug one in and every project and role
                that used it lights on the output side.
              </p>
              <SkillPatch map={patchMap(skills, projects, roles)} />
            </ManualSection>
          )}

          {education.length > 0 && (
            <ManualSection n={n("education")} id="education" title="Education">
              <ol className="grid gap-3.5">
                {education.map((item) => (
                  <li
                    key={item.id}
                    className="mod grid gap-1 p-4 sm:grid-cols-[1fr_auto] sm:gap-6"
                  >
                    <div>
                      <p className="font-display text-xl leading-tight">
                        {item.institution}
                      </p>
                      <p className="mt-1">{item.degree}</p>
                      <p className="text-sm text-ink-2">
                        {item.location}
                        {item.score ? `, ${item.score}` : ""}
                      </p>
                    </div>
                    <p className="legend sm:text-right">
                      {formatYearRange(item.startYear, item.endYear).replace(
                        " – ",
                        " to "
                      )}
                    </p>
                  </li>
                ))}
              </ol>
            </ManualSection>
          )}

          <ManualSection n={n("contact")} id="contact" title="Contact">
            <div className="mod grid gap-5 p-5">
              <div>
                <Legend className="mb-2">Email</Legend>
                <CopyEmail email={profile.email} />
              </div>
              <ContactPatch email={profile.email} links={social} />
              <div>
                <Legend className="mb-2">Elsewhere</Legend>
                <ul className="flex flex-wrap gap-2">
                  {social.map((link) => (
                    <li key={link.url}>
                      <KeyLink href={link.url} size="sm">
                        {link.label}
                      </KeyLink>
                    </li>
                  ))}
                  <li>
                    <KeyLink href="/resume" size="sm">
                      Resume
                    </KeyLink>
                  </li>
                </ul>
              </div>
            </div>
          </ManualSection>
        </div>
        <Rail label="About control">
          <KnobModule
            items={sections.map((section, i) => ({
              label: `${i + 1} ${section.title}`,
              href: `#${section.id}`,
            }))}
            unit="Section"
            label="Section selector"
          />
          <div className="rating-plate px-[22px] py-3.5">
            <div className="flex items-baseline justify-between border-b border-black/25 pb-[7px]">
              <b className="font-display text-[1.0625rem] leading-none tracking-[0.06em]">
                {model(site.initials)}
              </b>
              <span className="font-display text-[0.6875rem] leading-none tracking-[0.14em] uppercase">
                {site.handle}
              </span>
            </div>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[0.8125rem] leading-[1.35]">
              {[
                ["Type", "Fullstack engineer"],
                ["Stack", STACK],
                ["Teams", "US and UK, remote"],
                ["Made in", profile.location],
                ...(profile.availability
                  ? [["Status", profile.availability]]
                  : []),
              ].map(([term, value]) => (
                <div key={term} className="contents">
                  <dt className="legend text-[0.6875rem] leading-[1.5]">
                    {term}
                  </dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Rail>
      </ChannelBody>
    </Page>
  );
}
