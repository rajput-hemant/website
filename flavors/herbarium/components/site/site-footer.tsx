import Link from "next/link";
import { VisitorCounter } from "@/flavors/herbarium/components/visitor-counter/visitor-counter";
import { more } from "@/flavors/herbarium/content";
import { floraOf } from "@/flavors/herbarium/lib/herbarium";

import { getProfile, getSiteIdentity } from "@/lib/data";
import { isSanityConfigured } from "@/lib/env";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { EditionChoice } from "@/components/semantic/edition-choice";

import { CopyEmail } from "./copy-email";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);

const linkClass =
  "inline-flex min-h-11 items-center text-ink transition-colors duration-(--duration-ui) fine:hover:text-accent";

/** The back of the folder: the address for correspondence, the other pages, and the colophon. */
export async function SiteFooter() {
  const site = await getSiteIdentity();
  const profile = await getProfile();
  const social = profile.links.filter((link) => SOCIAL.has(link.label));

  return (
    <footer data-print="hide" className="mt-section border-t border-line">
      <div className="mx-auto grid max-w-[96rem] gap-x-8 gap-y-6 px-gutter pt-8 pb-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="label">Correspondence</p>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-5">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-11 items-center text-h3 break-all fine:hover:text-accent"
            >
              {profile.email}
            </a>
            <CopyEmail
              email={profile.email}
              className="inline-flex min-h-11 items-center label text-soft fine:hover:text-accent"
            />
          </div>
        </div>
        <nav
          aria-label="More pages"
          className="lg:col-span-6 lg:justify-self-end"
        >
          <ul className="flex flex-wrap gap-x-6 lg:pt-5">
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
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-line pt-4 text-sm text-soft lg:col-span-12">
          <p>
            © {new Date().getFullYear()} {site.name}. Herb. {site.initials},{" "}
            {floraOf(profile.location).toLowerCase()}. Set in Source Serif and
            IBM Plex Mono; every plant grown from its project&rsquo;s data.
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
