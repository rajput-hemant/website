// @vitest-environment jsdom

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ProofTools } from "../proof-tools";

afterEach(cleanup);

function proof() {
  return render(
    <section data-separations>
      {["p1", "p2", "both", "stamp"].map((value) => (
        <input
          key={value}
          type="radio"
          name="plate"
          value={value}
          aria-label={value}
          defaultChecked={value === "both"}
        />
      ))}
      <ProofTools />
    </section>
  );
}

const checked = (container: HTMLElement) =>
  container.querySelector<HTMLInputElement>('input[name="plate"]:checked')
    ?.value;

describe("ProofTools keys", () => {
  it("picks a plate with a number key, even straight after load", () => {
    const { container } = proof();
    fireEvent.keyDown(document.body, { key: "2" });
    expect(checked(container)).toBe("p2");
    fireEvent.keyDown(document.body, { key: "4" });
    expect(checked(container)).toBe("stamp");
  });

  it("leaves g then a number to the sheet jump", () => {
    const { container } = proof();
    fireEvent.keyDown(document.body, { key: "g" });
    fireEvent.keyDown(document.body, { key: "1" });
    expect(checked(container)).toBe("both");
  });
});
