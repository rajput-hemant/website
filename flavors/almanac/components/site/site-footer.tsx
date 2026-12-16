import Link from "next/link";
import { VisitorCounter } from "@/flavors/almanac/components/visitor-counter/visitor-counter";
import { more } from "@/flavors/almanac/content";
import { epoch } from "@/flavors/almanac/lib/sky";

import { getProfile, getSiteIdentity } from "@/lib/data";
import { isSanityConfigured } from "@/lib/env";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { EditionChoice } from "@/components/semantic/edition-choice";

import { CopyEmail } from "./copy-email";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);

const linkClass =
  "inline-flex min-h-11 items-center caps text-[1.0625rem] text-ink transition-colors duration-(--duration-ui) fine:hover:text-accent";

/** The colophon: the address, the other plates, and where and when the sky was computed. */
export async function SiteFooter() {
  const site = await getSiteIdentity();
  const profile = await getProfile();
  const social = profile.links.filter((link) => SOCIAL.has(link.label));
  const place = profile.location.split(",")[0]?.trim() || profile.location;

  return (
    <footer data-print="hide" className="mt-section">
      <div className="mx-auto max-w-[90rem] px-gutter">
        <div className="rule-double grid gap-x-8 gap-y-4 pb-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="flex flex-wrap items-center gap-x-5">
            <a
              href={`mailto:${profile.email}`}
              className="inline-flex min-h-11 items-center text-[1.5rem] break-all fine:hover:text-accent"
            >
              {profile.email}
            </a>
            <CopyEmail
              email={profile.email}
              className={`${linkClass} text-soft`}
            />
          </div>
          <nav aria-label="More pages">
            <ul className="flex flex-wrap gap-x-7">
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
          <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-line pt-4 text-[0.9375rem] text-soft lg:col-span-2">
            <p className="italic-serif">
              © {new Date().getFullYear()} {site.name}. Computed for epoch{" "}
              {epoch(new Date())} at {place}; set in EB Garamond and Fragment
              Mono.
            </p>
            <div className="flex flex-wrap items-center gap-x-8">
              <VisitorCounter enabled={isSanityConfigured} />
              <EditionChoice>
                {/* Another root layout: a full page load, so prefetching it only preloads unused CSS and fonts. */}
                <Link
                  href="/flavors"
                  prefetch={false}
                  className="inline-flex min-h-11 items-center underline decoration-line-strong underline-offset-[0.25em] fine:hover:text-ink"
                >
                  Change edition
                </Link>
              </EditionChoice>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
