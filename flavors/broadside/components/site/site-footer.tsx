import Link from "next/link";
import { VisitorCounter } from "@/flavors/broadside/components/visitor-counter/visitor-counter";
import { more } from "@/flavors/broadside/content";
import { cssVars } from "@/flavors/broadside/lib/utils";

import { getProfile, getSiteIdentity } from "@/lib/data";
import { isSanityConfigured } from "@/lib/env";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { EditionChoice } from "@/components/semantic/edition-choice";

import { CopyEmail } from "./copy-email";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);

const linkClass =
  "inline-flex min-h-11 items-center meta text-meta-lg text-ground transition-colors duration-(--duration-ui) fine:hover:text-signal";

/**
 * The foot of the sheet, printed in reverse: the address set as large as it
 * fits, the other pages, and the name cropped at the trim like a masthead.
 */
export async function SiteFooter() {
  const site = await getSiteIdentity();
  const profile = await getProfile();
  const social = profile.links.filter((link) => SOCIAL.has(link.label));
  const at = profile.email.indexOf("@");

  return (
    <footer
      data-print="hide"
      className="relative z-20 mt-section overflow-hidden bg-ink text-ground [&_:focus-visible]:outline-signal"
    >
      <div className="mx-auto max-w-[110rem] px-gutter pt-[clamp(3rem,2rem+4vw,6rem)]">
        <p className="meta text-ground/65">Say hello</p>
        <a
          href={`mailto:${profile.email}`}
          data-cursor="Write"
          className="mt-4 block figure text-[length:clamp(1.75rem,0.5rem+5.6vw,6.75rem)] leading-[0.95] tracking-[-0.04em] [overflow-wrap:anywhere] transition-colors duration-(--duration-ui) fine:hover:text-signal"
        >
          {/* A phone breaks the address after the @, never inside a word. */}
          {at > 0 ? (
            <>
              {profile.email.slice(0, at + 1)}
              <wbr />
              {profile.email.slice(at + 1)}
            </>
          ) : (
            profile.email
          )}
        </a>
        <div className="mt-6 flex flex-wrap items-center gap-x-6">
          <CopyEmail email={profile.email} className={linkClass} />
          <Link href="/ask" className={linkClass}>
            Or ask in public
          </Link>
        </div>

        <div className="mt-[clamp(3rem,2rem+4vw,6rem)] grid gap-x-10 gap-y-8 border-t border-ground/25 pt-6 lg:grid-cols-[minmax(0,1fr)_auto]">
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
          <div className="flex flex-wrap items-center gap-x-8">
            <VisitorCounter enabled={isSanityConfigured} />
            <EditionChoice>
              {/* Another root layout: a full page load, so prefetching it only preloads unused CSS and fonts. */}
              <Link
                href="/flavors"
                prefetch={false}
                className="inline-flex min-h-11 items-center text-sm text-ground underline decoration-ground/45 underline-offset-[0.3em] fine:hover:decoration-signal"
              >
                Change edition
              </Link>
            </EditionChoice>
          </div>
        </div>
        <p className="mt-4 pb-4 text-sm text-ground/65">
          © {new Date().getFullYear()} {site.name}. Set in Anybody, Instrument
          Sans and Instrument Serif, on bone or ink stock.
        </p>
      </div>
      <p
        aria-hidden
        data-text={site.name}
        style={cssVars({ "--chars": String(Math.max(6, site.name.length)) })}
        className="scroll-wide pointer-events-none -mb-[0.2em] px-gutter text-center figure text-[length:min(24rem,calc((100vw-2*var(--spacing-gutter))/(var(--chars)*0.68)))] leading-[0.8] tracking-[-0.05em] whitespace-nowrap text-ground/12 select-none before:content-[attr(data-text)]"
      />
    </footer>
  );
}
