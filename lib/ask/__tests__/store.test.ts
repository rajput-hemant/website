import { describe, expect, it, vi, type Mock } from "vitest";

import {
  createSanityQuestionStore,
  type NewReply,
  type QuestionClient,
} from "../store";

function fakeClient(result: unknown) {
  const fetch = vi.fn().mockResolvedValue(result);
  const client: QuestionClient = { fetch, create: vi.fn(), patch: vi.fn() };
  return { fetch, client };
}

/** The store's one fetch ran a query containing each of `parts`, with `params` when given. */
function expectQuery(fetch: Mock, parts: string[], params?: object) {
  for (const part of parts) {
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining(part),
      params ?? expect.anything(),
      expect.anything()
    );
  }
}

function fakePatchClient() {
  const calls: [string, unknown][] = [];
  const builder = {
    setIfMissing: vi.fn((value: unknown) => {
      calls.push(["setIfMissing", value]);
      return builder;
    }),
    append: vi.fn((path: string, items: unknown) => {
      calls.push(["append", { path, items }]);
      return builder;
    }),
    set: vi.fn((value: unknown) => {
      calls.push(["set", value]);
      return builder;
    }),
    commit: vi.fn(() => Promise.resolve({})),
  };
  const patch = vi.fn().mockReturnValue(builder);
  const client: QuestionClient = { fetch: vi.fn(), create: vi.fn(), patch };
  return { calls, patch, builder, client };
}

const lookup = {
  anonId: "anon-123",
  ipHash: null,
  networkHash: "abcdef123456",
  pendingSince: "2026-09-18T12:00:00.000Z",
  dailySince: "2026-09-24T12:00:00.000Z",
};

describe("createSanityQuestionStore", () => {
  it("counts pending plus recent spam threads and replies for the breaker", async () => {
    const { fetch, client } = fakeClient({
      threads: 4,
      replies: [{ n: 2 }, { n: 1 }],
    });
    const store = createSanityQuestionStore(client);

    await expect(
      store.countAwaitingReview("2026-09-24T12:00:00.000Z")
    ).resolves.toBe(7);
    expectQuery(
      fetch,
      [
        'status == "pending"',
        'status == "spam" && submittedAt > $spamSince',
        'status == "spam" && createdAt > $spamSince',
      ],
      { spamSince: "2026-09-24T12:00:00.000Z" }
    );
  });

  it("sums identity activity across threads and replies", async () => {
    const { fetch, client } = fakeClient({
      pendingThreads: 1,
      pendingReplies: [{ n: 2 }],
      repliesToday: [{ n: 1 }, { n: 2 }],
      threadsFromNetwork: 2,
      repliesFromNetwork: [{ n: 4 }],
    });

    await expect(
      createSanityQuestionStore(client).countIdentityActivity(lookup)
    ).resolves.toEqual({
      pendingThreads: 1,
      pendingReplies: 2,
      repliesToday: 3,
      today: 6,
    });
    expectQuery(
      fetch,
      ["moderation.ipHash == $networkHash", "anonId == $anonId"],
      lookup
    );
  });

  it("treats a pending or spam reply body as a duplicate too", async () => {
    const { fetch, client } = fakeClient(1);
    await expect(
      createSanityQuestionStore(client).hasUnreviewedDuplicate("hello there")
    ).resolves.toBe(true);
    expectQuery(fetch, ['status in ["pending", "spam"]', "count(replies["]);
  });

  it("finds a thread by slug, defaulting a missing status to pending", async () => {
    const found = fakeClient({ id: "q1", status: null });
    await expect(
      createSanityQuestionStore(found.client).findThread("Slug1234")
    ).resolves.toEqual({ id: "q1", status: "pending" });

    const missing = fakeClient(null);
    await expect(
      createSanityQuestionStore(missing.client).findThread("Slug1234")
    ).resolves.toBeNull();
  });

  it("appends a reply atomically and sets lastActivityAt when published", async () => {
    const { calls, patch, builder, client } = fakePatchClient();
    const reply: NewReply = {
      _key: "k1",
      by: "owner",
      body: "Thanks!",
      createdAt: "2026-09-25T12:00:00.000Z",
      status: "published",
    };

    await createSanityQuestionStore(client).appendReply(
      "q1",
      reply,
      "2026-09-25T12:00:00.000Z"
    );

    expect(patch).toHaveBeenCalledWith("q1");
    expect(calls).toEqual([
      ["setIfMissing", { replies: [] }],
      ["append", { path: "replies", items: [{ _type: "reply", ...reply }] }],
      ["set", { lastActivityAt: "2026-09-25T12:00:00.000Z" }],
    ]);
    expect(builder.commit).toHaveBeenCalledOnce();
  });

  it("leaves lastActivityAt alone for a pending reply", async () => {
    const { calls, client } = fakePatchClient();
    await createSanityQuestionStore(client).appendReply("q1", {
      _key: "k2",
      by: "visitor",
      body: "Hi there",
      createdAt: "2026-09-25T12:00:00.000Z",
      status: "pending",
    });
    expect(calls.map(([op]) => op)).toEqual(["setIfMissing", "append"]);
  });

  it("marks owner threads with the owner author kind", async () => {
    const create = vi.fn().mockResolvedValue({});
    const client: QuestionClient = { fetch: vi.fn(), create, patch: vi.fn() };
    await createSanityQuestionStore(client).createQuestion({
      by: "owner",
      body: "A note from me",
      author: {},
      status: "published",
      slug: "Slug1234",
      submittedAt: "2026-09-25T12:00:00.000Z",
    });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        _type: "question",
        author: { kind: "owner" },
        status: "published",
        replies: [],
      })
    );
  });
});
