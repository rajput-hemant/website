import { beforeEach, describe, expect, it, vi } from "vitest";

import { findPublishedQuestion } from "@/lib/markdown/questions";

import { renderAskQuestionImage } from "../ask";
import { renderOgImage, renderPageOgImage } from "../render";

vi.mock("@/lib/data", () => ({ getSiteIdentity: vi.fn() }));
vi.mock("@/lib/markdown/questions", () => ({
  findPublishedQuestion: vi.fn(),
  getAllPublishedQuestions: vi.fn(),
  questionDate: vi.fn(),
}));
vi.mock("../render", () => ({
  ogDisplayUrl: vi.fn(),
  renderOgImage: vi.fn(),
  renderPageOgImage: vi.fn(),
}));

describe("renderAskQuestionImage", () => {
  beforeEach(() => {
    vi.mocked(findPublishedQuestion).mockResolvedValue(null);
  });

  it("answers 404 for a slug with no published question", async () => {
    await expect(
      renderAskQuestionImage("no-such-question")
    ).rejects.toMatchObject({ digest: "NEXT_HTTP_ERROR_FALLBACK;404" });
    expect(renderOgImage).not.toHaveBeenCalled();
    expect(renderPageOgImage).not.toHaveBeenCalled();
  });
});
