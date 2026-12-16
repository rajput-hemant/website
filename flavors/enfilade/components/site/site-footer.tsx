import Link from "next/link";
import { VisitorCounter } from "@/flavors/enfilade/components/visitor-counter/visitor-counter";
import { more } from "@/flavors/enfilade/content";

import { getProfile, getSiteIdentity } from "@/lib/data";
import { isSanityConfigured } from "@/lib/env";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { EditionChoice } from "@/components/semantic/edition-choice";

import { CopyEmail } from "./copy-email";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);

const linkClass =
  "inline-flex min-h-11 items-center text-[0.9375rem] font-medium text-ink transition-colors duration-(--duration-ui) fine:hover:text-patina";

/** The catalogue's back page: the address, the other rooms, and the colophon. */
export async function SiteFooter() {
  const site = await getSiteIdentity();
  const profile = await getProfile();
  const social = profile.links.filter((link) => SOCIAL.has(link.label));
  const town = profile.location.split(",")[0];

  return (
    <footer data-print="hide" className="mt-section border-t border-line">
      <div className="mx-auto grid max-w-[100rem] gap-x-10 gap-y-6 px-gutter pt-10 pb-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div>
          <p className="smallcaps">Enquiries</p>
          <div className="mt-2 flex flex-wrap items-center gap-x-6">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-11 items-center font-display text-[clamp(1.5rem,1.1rem+1.4vw,2.375rem)] leading-none break-all transition-colors duration-(--duration-ui) fine:hover:text-patina"
            >
              {profile.email}
            </a>
            <CopyEmail
              email={profile.email}
              className="inline-flex min-h-11 items-center smallcaps text-soft transition-colors duration-(--duration-ui) fine:hover:text-ink"
            />
          </div>
        </div>
        <nav aria-label="More pages">
          <ul className="flex flex-wrap gap-x-6">
            {more.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={linkClass}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a href="/ask/feed.xml" className={linkClass}>
                RSS
              </a>
            </li>
            {social.map((link) => (
              <li key={link.url}>
                <a
                  href={safeHref(link.url)}
                  target="_blank"
                  rel={EXTERNAL_REL}
                  className={linkClass}
                >
                  {link.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-line pt-4 text-sm text-soft lg:col-span-2">
          <p>
            © {new Date().getFullYear()} {site.name}. Enfilade, hung in {town}.
            Set in Instrument Serif and Instrument Sans.
          </p>
          <div className="flex flex-wrap items-center gap-x-8">
            <VisitorCounter enabled={isSanityConfigured} />
            <EditionChoice>
              {/* Another root layout: a full page load, so prefetching it only preloads unused CSS and fonts. */}
              <Link
                href="/flavors"
                prefetch={false}
                className="inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-[0.3em] fine:hover:text-ink"
              >
                Change edition
              </Link>
            </EditionChoice>
          </div>
        </div>
      </div>
    </footer>
  );
}
