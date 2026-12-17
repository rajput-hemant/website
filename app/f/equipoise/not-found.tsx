import type { Metadata } from "next";
import Link from "next/link";
import { Page } from "@/flavors/equipoise/components/site/page";
import { Container } from "@/flavors/equipoise/components/ui/container";
import { pages } from "@/flavors/equipoise/content";

export const metadata: Metadata = {
  title: "Not found",
  robots: { index: false },
};

/**
 * A 404 as an empty hook: one wire from the ceiling, the hook at its end,
 * and nothing hanging from it. Static, so it needs no scene and prints.
 */
function EmptyHook() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 200 320"
      className="mx-auto block h-auto w-full max-w-[14rem]"
    >
      <g fill="none" strokeLinecap="round">
        <path
          className="stroke-scene-shadow opacity-20"
          strokeWidth="1.1"
          d="M131 18 V214 q0 14 -9 14 q-9 0 -9 -9"
        />
        <path
          className="stroke-ink"
          strokeWidth="1.1"
          d="M100 0 V210 q0 14 -9 14 q-9 0 -9 -9"
        />
      </g>
      <ellipse className="fill-paint-red" cx="150" cy="306" rx="34" ry="5" />
    </svg>
  );
}

export default function NotFound() {
  return (
    <Page>
      <Container className="grid gap-x-12 gap-y-12 pt-[clamp(2.5rem,1rem+4vw,5rem)] lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-7">
          <p className="label">Not found · 404</p>
          <h1 className="mt-5 text-title">Nothing hangs here</h1>
          <p className="mt-7 max-w-[36ch] text-lead text-soft">
            The hook at this address is empty; whatever hung from it has come
            down. Every page that still balances is below.
          </p>
          <nav aria-label="Pages" className="mt-10">
            <ul className="grid border-t border-line-strong sm:grid-cols-2 sm:gap-x-6">
              {pages.map((entry) => (
                <li key={entry.href}>
                  <Link
                    href={entry.href}
                    className="flex min-h-12 items-center justify-between gap-3 border-b border-line text-lead font-medium transition-colors duration-(--duration-ui) fine:hover:text-red"
                  >
                    {entry.label}
                    <span aria-hidden className="caption text-sm text-soft">
                      {entry.part}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="lg:col-span-4 lg:col-start-9">
          <EmptyHook />
        </div>
      </Container>
    </Page>
  );
}
