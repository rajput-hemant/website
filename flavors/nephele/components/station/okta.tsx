import { oktaPath } from "@/flavors/nephele/lib/station";

/** The station model's cloud-cover symbol: a ring, filled by the oktas. */
export function Okta({ oktas }: { oktas: number }) {
  return (
    <svg
      viewBox="-12 -12 24 24"
      aria-hidden
      focusable="false"
      className="nf-okta"
    >
      <circle r="10" className="nf-okta-ring" />
      {oktas > 0 ? <path d={oktaPath(oktas)} className="nf-okta-fill" /> : null}
    </svg>
  );
}
