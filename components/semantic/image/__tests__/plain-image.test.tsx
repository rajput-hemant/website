import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { PlainImage } from "../plain-image";

describe("PlainImage", () => {
  it("renders every prop on the <img>, in a <picture> that takes no box", () => {
    const html = renderToStaticMarkup(
      <PlainImage
        src="https://example.test/a.png"
        srcSet="https://example.test/a.png?w=640 640w"
        sizes="100vw"
        alt="A drawing"
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        width={640}
        height={360}
        className="block w-full"
      />
    );
    expect(html).toBe(
      '<picture style="display:contents"><img alt="A drawing" src="https://example.test/a.png" srcSet="https://example.test/a.png?w=640 640w" sizes="100vw" loading="lazy" decoding="async" referrerPolicy="no-referrer" width="640" height="360" class="block w-full"/></picture>'
    );
  });

  it("keeps an empty alt, so a decorative image stays out of the accessibility tree", () => {
    const html = renderToStaticMarkup(<PlainImage src="/x.png" alt="" />);
    expect(html).toContain('alt=""');
  });
});
