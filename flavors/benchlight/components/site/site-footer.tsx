import Link from "next/link";
import { VisitorCounter } from "@/flavors/benchlight/components/visitor-counter/visitor-counter";
import { more } from "@/flavors/benchlight/content";

import { getProfile, getSiteIdentity } from "@/lib/data";
import { isSanityConfigured } from "@/lib/env";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { EditionChoice } from "@/components/semantic/edition-choice";

import { CopyEmail } from "./copy-email";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);
const TARGET = "inline-flex min-h-11 min-w-11 items-center justify-center";

const linkClass =
  "inline-flex min-h-11 items-center text-sm font-medium text-ink transition-colors duration-(--duration-ui) fine:hover:text-accent";

/** The colophon: the address, the other pages, and how the edition is made. */
export async function SiteFooter() {
  const site = await getSiteIdentity();
  const profile = await getProfile();
  const social = profile.links.filter((link) => SOCIAL.has(link.label));

  return (
    <footer data-print="hide" className="mt-section border-t border-line">
      <div className="mx-auto grid max-w-[96rem] gap-x-8 gap-y-4 px-gutter pt-7 pb-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="flex flex-wrap items-center gap-x-5">
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex min-h-11 items-center text-[clamp(1.25rem,1rem+1vw,1.75rem)] tracking-[-0.025em] break-all fine:hover:text-accent"
          >
            {profile.email}
          </a>
          <CopyEmail
            email={profile.email}
            className={`${linkClass} text-soft`}
          />
        </div>
        <nav aria-label="More pages">
          {/* Each link at least 44px wide: a short word is still a fingertip. */}
          <ul className="flex flex-wrap gap-x-2 sm:gap-x-5">
            {more.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className={`${linkClass} ${TARGET}`}>
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a href="/ask/feed.xml" className={`${linkClass} ${TARGET}`}>
                RSS
              </a>
            </li>
            {social.map((link) => (
              <li key={link.url}>
                <a
                  href={safeHref(link.url)}
                  target="_blank"
                  rel={EXTERNAL_REL}
                  className={`${linkClass} ${TARGET}`}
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
            © {new Date().getFullYear()} {site.name}.{" "}
            <span className="caption">
              Benchlight: a neon bender&rsquo;s bench, every project a sign bent
              in glass. Set in Archivo and IBM Plex Mono.
            </span>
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
