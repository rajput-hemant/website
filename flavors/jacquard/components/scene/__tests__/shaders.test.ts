import { Color, ShaderChunk } from "three";
import { describe, expect, it } from "vitest";

import { fragmentShader } from "../shaders";

describe("cloth fragment shader", () => {
  it("encodes its output for the sRGB canvas after the last write", () => {
    const write = fragmentShader.lastIndexOf("gl_FragColor =");
    const encode = fragmentShader.lastIndexOf("#include <colorspace_fragment>");
    expect(write).toBeGreaterThan(-1);
    expect(encode).toBeGreaterThan(write);
    expect(ShaderChunk.colorspace_fragment).toContain("gl_FragColor");
  });

  it("gets linear dyes from three's Color, which the encode turns back into the poster's hex", () => {
    const weft = new Color("#cdccc4");
    // Under ColorManagement the uniform holds linear values, darker than the sRGB bytes.
    expect(weft.r).toBeCloseTo(0.6105, 3);
    expect(weft.getHexString()).toBe("cdccc4");
  });
});
