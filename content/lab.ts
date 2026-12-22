export type LabStatus = "live" | "in-progress" | "archived";

/** Every experiment's slug. Each needs a scene in `components/lab/experiments`. */
export type LabSlug = "signature-field";

export type LabExperiment = {
  slug: LabSlug;
  title: string;
  /** One line; used on the index and as the page's meta description. */
  description: string;
  year: number;
  tags: readonly string[];
  status: LabStatus;
  /** Accessible name for the stage: what the scene shows, for anyone who can't see it. */
  label: string;
  /** How to interact; shown under the stage while the scene runs. */
  hint: string;
};

/** Every experiment under /lab, newest first. Each slug needs a scene in `components/lab/experiments`. */
export const labExperiments: readonly LabExperiment[] = [
  {
    slug: "signature-field",
    title: "Signature field",
    description:
      "My name as a few thousand particles that settle into the letters and ripple away from your pointer, tinted with your accent colour.",
    year: 2026,
    tags: ["WebGL", "GLSL", "Typography"],
    status: "live",
    label:
      "The word “hemant” drawn as a field of particles that settle into the letters and ripple away from your pointer.",
    hint: "Move your pointer over the word. On a touch screen, tap it or drag sideways.",
  },
];

export function getLabExperiment(slug: string) {
  return labExperiments.find((experiment) => experiment.slug === slug);
}
