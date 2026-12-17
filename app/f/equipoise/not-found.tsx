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
 * A 404 as a mobile out of balance: one arm with its blue sheet still on,
 * the other end tipped up with an empty hook, and the red sheet that hung
 * there lying on the floor. Static, so it needs no scene and prints.
 */
function EmptyHook() {
  return (
    <svg
      aria-hidden
      focusable="false"
      viewBox="0 0 320 400"
      className="mx-auto block h-auto w-full max-w-[20rem]"
    >
      <g
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-ink"
      >
        <path strokeWidth="1.2" d="M150 0 V96" />
        <path strokeWidth="2.4" d="M46 150 Q150 104 282 58" />
        <path strokeWidth="1.2" d="M46 150 V196" />
        <path strokeWidth="1.2" d="M282 58 V92 q0 10 -7 10 q-7 0 -7 -7" />
      </g>
      <circle cx="150" cy="99" r="3" className="fill-ink" />
      <path
        className="fill-paint-blue"
        d="M46 196 C86 192 104 230 92 262 C80 292 30 300 14 270 C-2 240 12 199 46 196 Z"
      />
      <path className="stroke-line-strong" strokeWidth="1" d="M0 380 H320" />
      <ellipse className="fill-paint-red" cx="236" cy="376" rx="46" ry="5" />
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
