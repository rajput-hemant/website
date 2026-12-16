import * as React from "react";
import { OwnerSignIn as Calibre } from "@/flavors/calibre/components/ask/owner-sign-in";
import { OwnerSignIn as Darkroom } from "@/flavors/darkroom/components/ask/owner-sign-in";
import { OwnerSignIn as DrawingSet } from "@/flavors/drawing-set/components/ask/owner-sign-in";
import { OwnerSignIn as Jacquard } from "@/flavors/jacquard/components/ask/owner-sign-in";
import { OwnerSignIn as Maquette } from "@/flavors/maquette/components/ask/owner-sign-in";
import { OwnerSignIn as Mission } from "@/flavors/mission/components/ask/owner-sign-in";
import { OwnerSignIn as Press } from "@/flavors/press/components/ask/owner-sign-in";
import { OwnerSignIn as Surface } from "@/flavors/surface/components/ask/owner-sign-in";
import { OwnerSignIn as Survey } from "@/flavors/survey/components/ask/owner-sign-in";
import { OwnerSignIn as Timetable } from "@/flavors/timetable/components/ask/owner-sign-in";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: () => {} }),
}));

const FORMS: [string, () => React.ReactNode][] = [
  ["calibre", Calibre],
  ["darkroom", Darkroom],
  ["drawing-set", DrawingSet],
  ["jacquard", Jacquard],
  ["maquette", Maquette],
  ["mission", Mission],
  ["press", Press],
  ["surface", Surface],
  ["survey", Survey],
  ["timetable", Timetable],
];

describe.each(FORMS)("%s owner sign-in", (_, OwnerSignIn) => {
  // Submitted before hydration, the form falls back to a native GET on the
  // page; a named field would put the passphrase in the URL and history.
  it("gives the passphrase field no name", () => {
    const html = renderToStaticMarkup(<OwnerSignIn />);
    expect(html).toMatch(/type="password"/);
    expect(html).not.toMatch(/<input[^>]*\sname=/);
  });
});
