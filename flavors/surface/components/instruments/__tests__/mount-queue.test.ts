// @vitest-environment jsdom
import { describe, expect, it } from "vitest";

import { queueMount } from "../mount-queue";

const tick = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("queueMount", () => {
  it("runs one mount at a time, the knob first, and survives a failure", async () => {
    const log: string[] = [];
    let open = 0;
    let most = 0;
    const job =
      (name: string, fail = false) =>
      async () => {
        open++;
        most = Math.max(most, open);
        log.push(`start ${name}`);
        await tick(5);
        open--;
        log.push(`end ${name}`);
        if (fail) throw new Error(name);
      };
    queueMount(job("meter", true));
    queueMount(job("reels"));
    queueMount(job("knob"), 0);
    await tick(600);
    expect(most).toBe(1);
    expect(log).toEqual([
      "start knob",
      "end knob",
      "start meter",
      "end meter",
      "start reels",
      "end reels",
    ]);
  });
});
