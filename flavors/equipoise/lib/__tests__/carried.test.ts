import { describe, expect, it } from "vitest";

import { sentenceNaming, sentences } from "../carried";

const text =
  "A music app in the spirit of JioSaavn. It is built with Next.js 14 and TypeScript, styled with Tailwind CSS! Does it use React? Postgres runs through Supabase.";

describe("sentenceNaming", () => {
  it("quotes the first sentence that names the tool, whole", () => {
    expect(sentenceNaming(text, "Next.js")).toBe(
      "It is built with Next.js 14 and TypeScript, styled with Tailwind CSS!"
    );
    expect(sentenceNaming(text, "typescript")).toContain("TypeScript");
    expect(sentenceNaming(text, "React")).toBe("Does it use React?");
  });

  it("never matches inside a longer word, and finds nothing for what is not named", () => {
    expect(sentenceNaming(text, "Saavn")).toBeNull();
    expect(sentenceNaming(text, "Go")).toBeNull();
    expect(sentenceNaming(text, "Drizzle")).toBeNull();
    expect(sentenceNaming(text, "  ")).toBeNull();
    expect(sentenceNaming("", "React")).toBeNull();
  });

  it("treats regex characters in a tool's name literally", () => {
    expect(sentenceNaming("Written in C++ for speed.", "C++")).toBe(
      "Written in C++ for speed."
    );
    expect(sentenceNaming("Written in C for speed.", "C++")).toBeNull();
  });

  it("cuts sentences at end punctuation followed by a space", () => {
    expect(sentences("One. Two! Three? Four")).toEqual([
      "One.",
      "Two!",
      "Three?",
      "Four",
    ]);
  });
});
