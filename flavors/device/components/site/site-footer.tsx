import Link from "next/link";
import { VisitorCounter } from "@/flavors/device/components/visitor-counter/visitor-counter";
import { more } from "@/flavors/device/content";
import { designation } from "@/flavors/device/lib/product";

import { getProfile, getSiteIdentity } from "@/lib/data";
import { isSanityConfigured } from "@/lib/env";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { EditionChoice } from "@/components/semantic/edition-choice";

import { CopyEmail } from "./copy-email";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);

const linkClass =
  "inline-flex min-h-11 items-center font-mono text-label-lg uppercase tracking-[0.06em] text-ink transition-colors duration-(--duration-ui) fine:hover:text-signal-ink";

/**
 * The underside of the unit: the contact address, the rest of the manual,
 * and the rating plate with the model, the year and the typefaces.
 */
export async function SiteFooter() {
  const site = await getSiteIdentity();
  const profile = await getProfile();
  const social = profile.links.filter((link) => SOCIAL.has(link.label));
  const town = profile.location.split(",")[0];

  return (
    <footer data-print="hide" className="mt-section border-t border-line">
      <div className="mx-auto grid max-w-[96rem] gap-x-8 gap-y-4 px-gutter pt-8 pb-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="flex flex-wrap items-center gap-x-5">
          <a
            href={`mailto:${profile.email}`}
            className="inline-flex min-h-11 items-center text-h3 break-all fine:hover:text-signal-ink"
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
        <div className="grid gap-x-8 gap-y-2 border-t border-line pt-4 text-sm text-soft sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center lg:col-span-2">
          <p className="flex flex-wrap gap-x-4 gap-y-1 label">
            <span>
              © {new Date().getFullYear()} {site.name}
            </span>
            <span>Model {designation(site.initials)}</span>
            <span>Designed in {town}</span>
            <span>Set in Instrument Sans and Geist Mono</span>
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
