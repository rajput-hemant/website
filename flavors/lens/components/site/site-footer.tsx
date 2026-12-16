import Link from "next/link";
import { VisitorCounter } from "@/flavors/lens/components/visitor-counter/visitor-counter";
import { more } from "@/flavors/lens/content";
import { glasses } from "@/flavors/lens/lib/optics";

import { getProfile, getSiteIdentity } from "@/lib/data";
import { isSanityConfigured } from "@/lib/env";
import { EXTERNAL_REL, safeHref } from "@/lib/safe-href";
import { EditionChoice } from "@/components/semantic/edition-choice";

import { CopyEmail } from "./copy-email";

const SOCIAL = new Set(["GitHub", "LinkedIn"]);

const linkClass =
  "inline-flex min-h-11 items-center text-[0.9375rem] text-soft transition-colors duration-(--duration-ui) fine:hover:text-ink";

/** The bench's colophon: the address, the other plates, and what the glass is cut from. */
export async function SiteFooter() {
  const site = await getSiteIdentity();
  const profile = await getProfile();
  const social = profile.links.filter((link) => SOCIAL.has(link.label));
  const cut = [...new Set(Object.values(glasses).map((g) => g.name))];

  return (
    <footer data-print="hide" className="mt-section">
      <div className="mx-auto max-w-[100rem] px-gutter">
        <div className="grid gap-x-10 gap-y-10 border-t border-line pt-10 pb-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="micro">Correspondence</p>
            <a
              href={`mailto:${profile.email}`}
              className="mt-4 inline-block text-[clamp(1.75rem,1.1rem+2.6vw,3.5rem)] leading-[1.05] font-light tracking-[-0.035em] break-all decoration-line-strong decoration-1 underline-offset-[0.18em] fine:hover:underline"
            >
              {profile.email}
            </a>
            <div className="mt-2">
              <CopyEmail
                email={profile.email}
                className="inline-flex min-h-11 items-center micro text-soft fine:hover:text-ink"
              />
            </div>
          </div>
          <nav aria-label="More pages" className="lg:col-span-4 lg:col-start-9">
            <p className="micro">Elsewhere</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-8">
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
                    <span aria-hidden className="ml-1.5 text-faint">
                      ↗
                    </span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-line py-5 micro">
          <p>
            © {new Date().getFullYear()} {site.name} · Set in Geist and Geist
            Mono · Glass {cut.join(", ")}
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
