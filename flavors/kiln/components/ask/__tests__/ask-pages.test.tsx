import { prerender } from "react-dom/static";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Question } from "@/lib/data/types";

/**
 * The fallback content has no published threads, so the thread page and
 * the earlier leaves of the book are rendered here against a fixture.
 */

const thread = (n: number): Question => ({
  id: `q${n}`,
  slug: `question-${n}`,
  by: "visitor",
  authorName: n % 2 ? "Ana" : undefined,
  body: `Fixture question number ${n}, about the glazes.`,
  status: "published",
  replies:
    n === 1
      ? [
          {
            key: "r1",
            by: "owner",
            body: "A fixture answer from the maker.",
            createdAt: "2026-03-02T10:00:00.000Z",
            status: "published",
          },
        ]
      : [],
  submittedAt: `2026-03-0${(n % 9) + 1}T09:00:00.000Z`,
  lastActivityAt: `2026-03-0${(n % 9) + 1}T09:00:00.000Z`,
});

const questions = Array.from({ length: 25 }, (_, i) => thread(25 - i));

vi.mock("@/lib/data", () => ({
  getSiteIdentity: () =>
    Promise.resolve({
      name: "Fixture Maker",
      firstName: "Fixture",
      shortName: "fixture",
      handle: "fixture-handle",
      initials: "FM",
      description: "A fixture.",
    }),
}));

vi.mock("@/lib/markdown/questions", () => ({
  findPublishedQuestion: (slug: string) =>
    Promise.resolve(questions.find((q) => q.slug === slug)),
  getAllPublishedQuestions: () => Promise.resolve(questions),
}));

vi.mock("@/lib/ask/pages/load", () => ({
  loadAskList: (page: number) =>
    Promise.resolve({
      items: questions.slice((page - 1) * 10, page * 10),
      total: questions.length,
      pageCount: 3,
    }),
  resolveAskPage: (segment: string) => {
    const page = Number(segment);
    return Promise.resolve(
      page >= 2 && page <= 3 ? { page, pageCount: 3 } : null
    );
  },
  askListStaticParams: () => Promise.resolve([{ page: "2" }, { page: "3" }]),
  askListMetadata: () => Promise.resolve({}),
  questionStaticParams: () => Promise.resolve([]),
  questionMetadata: () => Promise.resolve({}),
}));

vi.mock("@/lib/ask/pages/pagination", async (original) => ({
  ...(await original<typeof import("@/lib/ask/pages/pagination")>()),
  ASK_PAGE_SIZE: 10,
}));

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
  usePathname: () => "/ask",
  useRouter: () => ({ push() {}, replace() {}, refresh() {}, prefetch() {} }),
}));

const { default: QuestionPage } = await import("@/app/f/kiln/ask/[slug]/page");
const { default: AskListPage } =
  await import("@/app/f/kiln/ask/page/[page]/page");

/** Renders the page, waiting for every async child, to plain HTML. */
async function markup(node: Promise<React.ReactNode>) {
  const { prelude } = await prerender(await node);
  return new Response(prelude).text();
}

describe("the visitors' book, leaf 2", () => {
  let html = "";
  beforeEach(async () => {
    html = await markup(
      AskListPage({
        params: Promise.resolve({ page: "2" }),
        searchParams: Promise.resolve({}),
      })
    );
  });

  it("is its own layout: the leaf number, a running head and the entries", () => {
    expect(html).toContain("leaf-number");
    const text = html.replaceAll("<!-- -->", "");
    expect(text).toMatch(
      /<h1[^>]*>The visitors(&#x27;|')? book, <em>leaf 2<\/em>/
    );
    expect(text).toContain("Entries 15 to 6");
    expect(html).not.toContain("page-header");
  });

  it("lists that leaf's ten entries and links the others", () => {
    expect(html).toContain("Fixture question number 15");
    expect(html).toContain("Fixture question number 6");
    expect(html).not.toContain("Fixture question number 16,");
    expect(html).toContain('href="/ask/page/3"');
  });

  it("refuses a leaf that is not in the book", async () => {
    await expect(
      AskListPage({
        params: Promise.resolve({ page: "9" }),
        searchParams: Promise.resolve({}),
      })
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});

describe("one entry as correspondence", () => {
  it("names the writer and the maker by name, with its postmark and replies", async () => {
    const html = await markup(
      QuestionPage({
        params: Promise.resolve({ slug: "question-1" }),
        searchParams: Promise.resolve({}),
      })
    );
    expect(html).toContain("postmark");
    expect(html).toMatch(/A question from <em>Ana<\/em>/);
    expect(html).toContain("Fixture Maker");
    expect(html).not.toContain("fixture-handle");
    expect(html).toContain("1 reply");
    expect(html).toContain("A fixture answer from the maker.");
    expect(html).toContain('href="/ask"');
  });

  it("refuses a slug with no published thread", async () => {
    await expect(
      QuestionPage({
        params: Promise.resolve({ slug: "nope" }),
        searchParams: Promise.resolve({}),
      })
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });
});
