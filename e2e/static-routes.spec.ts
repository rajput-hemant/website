import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { liveFlavors } from "@/flavors/registry";
import { expect, test } from "@playwright/test";

import { isRecord } from "@/lib/guards";

import { markdownPathFor, pages, publicPaths } from "./support/site";

/**
 * Reads what `next build` wrote. A route in `prerender-manifest.json` `routes`
 * was rendered at build time (○ / ●); a dynamic segment listed under
 * `dynamicRoutes` is ISR (●). A route in neither is rendered per request (ƒ).
 */
type PrerenderManifest = {
  routes: Record<string, unknown>;
  dynamicRoutes: Record<string, unknown>;
};

const nextDir = fileURLToPath(new URL("../.next/", import.meta.url));

function readJson(name: string): unknown {
  return JSON.parse(readFileSync(`${nextDir}${name}`, "utf8"));
}

function readPrerenderManifest(): PrerenderManifest {
  const manifest = readJson("prerender-manifest.json");
  if (
    !isRecord(manifest) ||
    !isRecord(manifest.routes) ||
    !isRecord(manifest.dynamicRoutes)
  ) {
    throw new Error("prerender-manifest.json: unexpected shape");
  }
  return { routes: manifest.routes, dynamicRoutes: manifest.dynamicRoutes };
}

/** The app routes `next build` lists, as paths. */
function readAppRoutes(): string[] {
  const manifest = readJson("app-path-routes-manifest.json");
  if (!isRecord(manifest)) {
    throw new Error("app-path-routes-manifest.json: unexpected shape");
  }
  return Object.values(manifest).filter(
    (route): route is string => typeof route === "string"
  );
}

/** App routes that are not public pages: request-time by design. */
const NON_PUBLIC = [
  /^\/api\//,
  /^\/studio/,
  /^\/_global-error$/,
  /^\/_global-not-found$/,
  // Each edition's 404 for paths it doesn't have.
  /\/\[\.\.\.missing\]$/,
];

/** Every edition serves every public path from its own static tree. */
const editionPaths = liveFlavors.flatMap((flavor) =>
  publicPaths.map((path) => `/f/${flavor}${path === "/" ? "" : path}`)
);

test.describe("build output", () => {
  const manifest = readPrerenderManifest();
  const appRoutes = readAppRoutes();

  const metadataRoutes = ["/sitemap.xml", "/robots.txt", "/llms.txt"];
  const mirrorRoutes = pages.map(
    (page) => `/md${markdownPathFor(page.path).replace(/\.md$/, "")}`
  );

  for (const path of [
    "/flavors",
    ...editionPaths,
    ...metadataRoutes,
    ...mirrorRoutes,
  ]) {
    test(`${path} is prerendered with no time-based revalidation`, () => {
      const route = manifest.routes[path];
      expect(
        route,
        `${path} missing from prerender-manifest routes`
      ).toBeDefined();
      // Freshness comes from revalidateTag only (brief override 2).
      expect(route).toHaveProperty("initialRevalidateSeconds", false);
    });
  }

  test("no public app route is rendered per request", () => {
    const perRequest = appRoutes.filter(
      (route) =>
        !NON_PUBLIC.some((pattern) => pattern.test(route)) &&
        !(route in manifest.routes) &&
        !(route in manifest.dynamicRoutes)
    );
    expect(perRequest).toEqual([]);
  });
});
