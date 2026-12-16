import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

const ROOT = join(import.meta.dirname, "../..");

/** Where the site's own code lives; generated and vendored trees are not scanned. */
const DIRS = [
  "app",
  "components",
  "content",
  "e2e",
  "flavors",
  "lib",
  "sanity",
  "scripts",
];

/** Minimal is maintained on its own and keeps its suppressions for now. */
const EXEMPT = ["app/f/minimal/", "flavors/minimal/"];

const SOURCE = /\.(?:[cm]?[jt]sx?)$/;

/**
 * Comments that switch a check off instead of fixing what it found. Spelled
 * in pieces so this file does not match itself.
 */
const SUPPRESSION = new RegExp(
  [
    String.raw`eslint-dis` + "able",
    String.raw`eslint-en` + "able",
    String.raw`/\*\s*eslint\s`,
    String.raw`@ts-ig` + "nore",
    String.raw`@ts-expect-` + "error",
    String.raw`@ts-no` + "check",
  ].join("|")
);

function sources(dir: string): string[] {
  return readdirSync(join(ROOT, dir), { withFileTypes: true }).flatMap(
    (entry) => {
      const path = `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        return entry.name === "node_modules" ? [] : sources(path);
      }
      return SOURCE.test(entry.name) ? [path] : [];
    }
  );
}

/** The config files at the root (eslint, next, vitest, playwright, proxy...). */
const rootFiles = readdirSync(ROOT, { withFileTypes: true })
  .filter((entry) => entry.isFile() && SOURCE.test(entry.name))
  .map((entry) => entry.name);

const files = [...rootFiles, ...DIRS.flatMap(sources)].filter(
  (path) => !EXEMPT.some((prefix) => path.startsWith(prefix))
);

describe("no lint or type suppressions outside Minimal", () => {
  test("the scan covers the editions and shared code", () => {
    expect(files.length).toBeGreaterThan(100);
    expect(files).toContain("components/semantic/image/plain-image.tsx");
    expect(files).toContain("eslint.config.mjs");
    expect(files.some((path) => path.startsWith("flavors/minimal/"))).toBe(
      false
    );
  });

  test("no file silences a lint rule or a type error", () => {
    const found = files.flatMap((path) =>
      readFileSync(join(ROOT, path), "utf8")
        .split("\n")
        .flatMap((line, index) =>
          SUPPRESSION.test(line) ? [`${path}:${index + 1}: ${line.trim()}`] : []
        )
    );
    expect(found).toEqual([]);
  });
});
