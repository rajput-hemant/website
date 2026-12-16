import Link from "next/link";
import { VisitorCounter } from "@/flavors/runout/components/visitor-counter/visitor-counter";
import { more } from "@/flavors/runout/content";
import { imprint } from "@/flavors/runout/lib/release";

import { getProfile, getSiteIdentity } from "@/lib/data";
import { isSanityConfigured } from "@/lib/env";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { EditionChoice } from "@/components/semantic/edition-choice";

import { CopyEmail } from "./copy-email";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);

const linkClass =
  "inline-flex min-h-11 items-center text-sm text-soft transition-colors duration-(--duration-ui) fine:hover:text-ink";

/** The back of the sleeve: the address, the other pages, and the imprint's small print. */
export async function SiteFooter() {
  const site = await getSiteIdentity();
  const profile = await getProfile();
  const social = profile.links.filter((link) => SOCIAL.has(link.label));
  const town = profile.location.split(",")[0]?.trim() || profile.location;

  return (
    <footer data-print="hide" className="mt-section border-t border-line">
      <div className="mx-auto grid max-w-[100rem] gap-x-10 gap-y-6 px-gutter pt-10 pb-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <p className="mono">Correspondence</p>
          <a
            href={`mailto:${profile.email}`}
            className="mt-2 inline-flex min-h-11 items-center text-[clamp(1.375rem,1rem+1.2vw,2rem)] font-light tracking-[-0.02em] break-all transition-colors duration-(--duration-ui) fine:hover:text-accent"
          >
            {profile.email}
          </a>
          <div>
            <CopyEmail email={profile.email} className={linkClass} />
          </div>
        </div>
        <nav
          aria-label="More pages"
          className="lg:col-span-6 lg:justify-self-end"
        >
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
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 border-t border-line pt-5 lg:col-span-12">
          <p className="mono">
            © {new Date().getFullYear()} {site.name} · {imprint(site.initials)}{" "}
            Records, {town} · Set in Inter Tight and DM Mono
          </p>
          <div className="flex flex-wrap items-center gap-x-8 mono">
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
