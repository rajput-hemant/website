import { readFileSync } from "node:fs";
import { join } from "node:path";
import { liveFlavors } from "@/flavors/registry";
import { describe, expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "../..");

/**
 * Detail routes whose entries come from Sanity. Each must prerender what
 * exists at build time and still serve an entry published later: that entry
 * renders on its first request after the webhook or the owner's refresh
 * expires its tag. `dynamicParams = false` (or a per-request or timed config)
 * would break that promise, so each route declares it literally (segment
 * config is read statically, it cannot come from a shared module).
 */
const ROUTES = [
  { route: "projects/[slug]", params: "projectStaticParams" },
  { route: "ask/[slug]", params: "questionStaticParams" },
  { route: "ask/page/[page]", params: "askListStaticParams" },
];

const FORBIDDEN = [
  /dynamicParams\s*=\s*false/,
  /export\s+const\s+dynamic\s*=/,
  /export\s+const\s+revalidate\s*=/,
  /export\s+const\s+fetchCache\s*=/,
];

// Minimal has no case-study pages (its project route redirects to /projects)
// and is maintained on its own, so it is not held to this contract.
const editions = liveFlavors.filter((id) => id !== "minimal");

const cases = editions.flatMap((edition) =>
  ROUTES.map(({ route, params }) => ({
    file: `app/f/${edition}/${route}/page.tsx`,
    params,
  }))
);

describe("edition detail routes serve entries published after the build", () => {
  test("every edition but Minimal is covered", () => {
    expect(editions.length).toBeGreaterThan(0);
    expect(cases.length).toBe(editions.length * ROUTES.length);
  });

  test.each(cases)("$file", ({ file, params }) => {
    const source = readFileSync(join(ROOT, file), "utf8");
    expect(source).toMatch(/^export const dynamicParams = true;$/m);
    expect(source).toMatch(/generateStaticParams/);
    expect(source).toContain(params);
    for (const pattern of FORBIDDEN) expect(source).not.toMatch(pattern);
  });
});
