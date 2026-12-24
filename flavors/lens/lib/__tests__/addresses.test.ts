import { addressOf, formFor } from "@/flavors/lens/lib/optics";
import {
  ADDRESS_MIN,
  ADDRESS_SIZE,
  addressOptions,
  boxInsideAt,
  CLEAR,
  fitAddresses,
  fitTitle,
  GLASS_MAG,
  GLASS_RADIUS,
  LINE_BOX,
  restPoses,
  silhouette,
  titleBox,
} from "@/flavors/lens/lib/scene/aperture";
import { describe, expect, it } from "vitest";

import { projects } from "@/content/fallback";

describe("lens engraved addresses", () => {
  it("shortens an address from the whole to its host", () => {
    expect(addressOptions("github.com/rajput-hemant/infinitunes")).toEqual([
      "github.com/rajput-hemant/infinitunes",
      "github.com/…/infinitunes",
    ]);
    expect(addressOptions("lipi.example.dev")).toEqual(["lipi.example.dev"]);
    expect(addressOptions("example.dev/one")).toEqual(["example.dev/one"]);
  });

  it("checks an off-centre box against the outline", () => {
    const square: [number, number][] = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ];
    expect(boxInsideAt(square, 0, 0.5, 0.5, 0.2)).toBe(true);
    expect(boxInsideAt(square, 0, 0.9, 0.5, 0.2)).toBe(false);
  });

  it("sets every project's addresses whole inside the clear aperture, clear of the title", () => {
    for (const route of ["project", "index"]) {
      for (const project of projects) {
        const addresses = [addressOf(project.live), addressOf(project.github)]
          .filter((a) => a !== undefined)
          .map(String);
        const form = formFor(project.slug);
        const fit = fitTitle(project.name, form, route);
        const placed = fitAddresses(addresses, fit, form, route);
        expect(placed.length).toBeLessThanOrEqual(addresses.length);
        const block = titleBox(fit.lines, fit.size);
        const outlines = restPoses(route, form.twist).map((pose) =>
          silhouette(form, fit.stretch, pose, CLEAR)
        );
        placed.forEach((address) => {
          const i = address.of;
          // It is one of the address's own forms, never invented.
          expect(addressOptions(addresses[i] ?? "")).toContain(address.text);
          expect(address.size).toBeGreaterThanOrEqual(ADDRESS_MIN - 1e-9);
          expect(address.size).toBeLessThanOrEqual(ADDRESS_SIZE);
          // The site above the title, the source below (an only address either).
          if (addresses.length === 2) {
            expect(Math.sign(address.y)).toBe(i === 0 ? -1 : 1);
          }
          const scale = (GLASS_MAG * address.size) / GLASS_RADIUS / 2;
          const halfH = LINE_BOX * scale;
          const halfW = [...address.text].length * 0.64 * scale;
          const cy = (-address.y * GLASS_MAG) / GLASS_RADIUS;
          expect(Math.abs(cy) - halfH).toBeGreaterThan(block.halfH);
          for (const outline of outlines) {
            expect(boxInsideAt(outline, 0, cy, halfW, halfH * 0.99)).toBe(true);
          }
        });
      }
    }
  });

  it("keeps the whole address when it fits and shortens one that does not", () => {
    const form = formFor("lipi");
    const fit = fitTitle("Lipi", form, "project");
    const [top] = fitAddresses(["lipi.example.dev"], fit, form, "project");
    expect(top?.text).toBe("lipi.example.dev");
    const long = `example.dev/${"a".repeat(20)}/${"b".repeat(20)}/tail`;
    const [short] = fitAddresses([long], fit, form, "project");
    expect(short?.text).toBe("example.dev/…/tail");
    // Too long even shortened: left off rather than cut.
    expect(fitAddresses(["x".repeat(90)], fit, form, "project")).toEqual([]);
  });
});
