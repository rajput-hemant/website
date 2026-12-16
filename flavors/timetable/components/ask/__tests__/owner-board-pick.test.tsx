// @vitest-environment jsdom
import * as React from "react";
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  OwnerProvider,
  useOwner,
} from "@/components/semantic/ask/owner-provider";

import { OwnerBoardPick } from "../owner-board-pick";

const session = vi.hoisted(() => ({
  answer: (): Promise<{ ok: true; owner: boolean }> =>
    Promise.resolve({ ok: true, owner: false }),
}));

vi.mock("@/lib/ask/client", () => ({
  getOwnerSession: () => session.answer(),
}));

afterEach(cleanup);

/** Stands in for the sign-in form, which calls `setOwner(true)` on success. */
function SignIn() {
  const { setOwner } = useOwner();
  return (
    <button type="button" onClick={() => setOwner(true)}>
      Sign in
    </button>
  );
}

function Board() {
  return (
    <OwnerProvider>
      <SignIn />
      <OwnerBoardPick off={<p>Staff only</p>} on={<p>On duty</p>} />
    </OwnerProvider>
  );
}

describe("OwnerBoardPick", () => {
  it("shows the closed board while the session check is pending", () => {
    session.answer = () => new Promise(() => {});
    render(<Board />);
    expect(screen.getByText("Staff only")).toBeTruthy();
    expect(screen.queryByText("On duty")).toBeNull();
  });

  it("opens the board for a signed-in owner", async () => {
    session.answer = () => Promise.resolve({ ok: true, owner: true });
    render(<Board />);
    expect(await screen.findByText("On duty")).toBeTruthy();
  });

  it("swaps to the open board on sign-in", async () => {
    session.answer = () => Promise.resolve({ ok: true, owner: false });
    render(<Board />);
    await act(async () => {});
    expect(screen.getByText("Staff only")).toBeTruthy();
    act(() => screen.getByRole("button", { name: "Sign in" }).click());
    expect(screen.getByText("On duty")).toBeTruthy();
    expect(screen.queryByText("Staff only")).toBeNull();
  });
});
