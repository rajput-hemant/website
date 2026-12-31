// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";

import { unitSound } from "../sound/unit";

const playVoice = vi.fn();
vi.mock("@/lib/sound", () => ({ playVoice }));

const activation = (hasBeenActive: boolean) =>
  vi.stubGlobal("navigator", { userActivation: { hasBeenActive } });

afterEach(() => {
  delete document.documentElement.dataset.sound;
  vi.unstubAllGlobals();
  playVoice.mockClear();
});

describe("unitSound", () => {
  it("plays nothing with sound off or before a gesture", async () => {
    activation(true);
    unitSound("key");
    document.documentElement.dataset.sound = "on";
    activation(false);
    unitSound("key");
    await vi.dynamicImportSettled();
    expect(playVoice).not.toHaveBeenCalled();
  });

  it("loads the voice and plays it with sound on", async () => {
    document.documentElement.dataset.sound = "on";
    activation(true);
    unitSound("beep");
    await vi.waitFor(() => expect(playVoice).toHaveBeenCalledOnce());
  });
});
